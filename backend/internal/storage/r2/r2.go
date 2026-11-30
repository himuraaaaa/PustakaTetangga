package r2

import (
	"bytes"
	"context"
	"encoding/hex"
	"errors"
	"fmt"
	"io"
	"net/url"
	"strings"

	"github.com/aws/aws-sdk-go-v2/aws"
	awsconfig "github.com/aws/aws-sdk-go-v2/config"
	"github.com/aws/aws-sdk-go-v2/credentials"
	"github.com/aws/aws-sdk-go-v2/service/s3"
	"github.com/aws/smithy-go"
	"github.com/google/uuid"
	"github.com/pustakatetangga/backend/internal/domain"
)

type Config struct {
	AccountID       string
	AccessKeyID     string
	SecretAccessKey string
	Bucket          string
	PublicBaseURL   string
}

type s3Client interface {
	PutObject(context.Context, *s3.PutObjectInput, ...func(*s3.Options)) (*s3.PutObjectOutput, error)
	DeleteObject(context.Context, *s3.DeleteObjectInput, ...func(*s3.Options)) (*s3.DeleteObjectOutput, error)
	GetObject(context.Context, *s3.GetObjectInput, ...func(*s3.Options)) (*s3.GetObjectOutput, error)
}

type Storage struct {
	client        s3Client
	bucket        string
	publicBaseURL string
}

func New(cfg Config) (*Storage, error) {
	if cfg.AccountID == "" || cfg.AccessKeyID == "" || cfg.SecretAccessKey == "" ||
		cfg.Bucket == "" || cfg.PublicBaseURL == "" {
		return nil, fmt.Errorf("R2 configuration is incomplete")
	}
	accountID, err := hex.DecodeString(cfg.AccountID)
	if err != nil || len(accountID) != 16 {
		return nil, fmt.Errorf("R2 account ID must be 32 hexadecimal characters")
	}
	publicURL, err := url.Parse(cfg.PublicBaseURL)
	if err != nil || publicURL.Scheme != "https" || publicURL.Host == "" ||
		publicURL.User != nil || publicURL.RawQuery != "" || publicURL.Fragment != "" {
		return nil, fmt.Errorf("R2 public base URL must be an HTTPS URL without credentials, query, or fragment")
	}
	awsCfg, err := awsconfig.LoadDefaultConfig(context.Background(),
		awsconfig.WithRegion("auto"),
		awsconfig.WithCredentialsProvider(credentials.NewStaticCredentialsProvider(
			cfg.AccessKeyID, cfg.SecretAccessKey, "",
		)),
	)
	if err != nil {
		return nil, fmt.Errorf("configure R2 client: %w", err)
	}
	endpoint := "https://" + cfg.AccountID + ".r2.cloudflarestorage.com"
	client := s3.NewFromConfig(awsCfg, func(options *s3.Options) {
		options.BaseEndpoint = aws.String(endpoint)
		options.UsePathStyle = true
	})
	return &Storage{
		client: client, bucket: cfg.Bucket,
		publicBaseURL: strings.TrimRight(cfg.PublicBaseURL, "/"),
	}, nil
}

func (s *Storage) Upload(ctx context.Context, image []byte, contentType string) (string, string, error) {
	extension, ok := imageExtensions[contentType]
	if !ok || len(image) == 0 {
		return "", "", fmt.Errorf("unsupported or empty cover image")
	}
	objectKey := "covers/" + uuid.NewString() + extension
	_, err := s.client.PutObject(ctx, &s3.PutObjectInput{
		Bucket:        aws.String(s.bucket),
		Key:           aws.String(objectKey),
		Body:          bytes.NewReader(image),
		ContentLength: aws.Int64(int64(len(image))),
		ContentType:   aws.String(contentType),
		CacheControl:  aws.String("public, max-age=31536000, immutable"),
	})
	if err != nil {
		return "", "", fmt.Errorf("put R2 object: %w", err)
	}
	return s.publicBaseURL + "/" + objectKey, objectKey, nil
}

func (s *Storage) Delete(ctx context.Context, objectKey string) error {
	if !strings.HasPrefix(objectKey, "covers/") {
		return fmt.Errorf("refusing to delete object outside covers prefix")
	}
	if _, err := s.client.DeleteObject(ctx, &s3.DeleteObjectInput{
		Bucket: aws.String(s.bucket),
		Key:    aws.String(objectKey),
	}); err != nil {
		return fmt.Errorf("delete R2 object: %w", err)
	}
	return nil
}

func (s *Storage) Get(ctx context.Context, objectKey string) (io.ReadCloser, string, int64, error) {
	if !strings.HasPrefix(objectKey, "covers/") {
		return nil, "", 0, domain.ErrNotFound
	}
	output, err := s.client.GetObject(ctx, &s3.GetObjectInput{
		Bucket: aws.String(s.bucket),
		Key:    aws.String(objectKey),
	})
	if err != nil {
		var apiError smithy.APIError
		if errors.As(err, &apiError) && apiError.ErrorCode() == "NoSuchKey" {
			return nil, "", 0, domain.ErrNotFound
		}
		return nil, "", 0, fmt.Errorf("get R2 object: %w", err)
	}
	if output.Body == nil || output.ContentLength == nil || output.ContentType == nil {
		if output.Body != nil {
			_ = output.Body.Close()
		}
		return nil, "", 0, fmt.Errorf("R2 object response is missing metadata")
	}
	contentType := aws.ToString(output.ContentType)
	size := aws.ToInt64(output.ContentLength)
	if _, ok := imageExtensions[contentType]; !ok || size <= 0 || size > 4<<20 {
		_ = output.Body.Close()
		return nil, "", 0, fmt.Errorf("R2 object has unsupported content type or size")
	}
	return output.Body, contentType, size, nil
}

var imageExtensions = map[string]string{
	"image/jpeg": ".jpg",
	"image/png":  ".png",
	"image/webp": ".webp",
	"image/gif":  ".gif",
}
