package catalog

import (
	"context"
	"fmt"
	"strings"
	"time"
)

type CoverStorage interface {
	Upload(context.Context, []byte, string) (string, string, error)
	Delete(context.Context, string) error
}

func (s *CatalogService) storeCover(ctx context.Context, coverURL *string) (*string, string, error) {
	if coverURL == nil || s.coverStorage == nil || !strings.HasPrefix(*coverURL, "data:") {
		return coverURL, "", nil
	}
	contentType, image, ok := DecodeCoverDataURL(*coverURL)
	if !ok {
		return nil, "", fmt.Errorf("decode cover data URL: invalid image data")
	}
	publicURL, objectKey, err := s.coverStorage.Upload(ctx, image, contentType)
	if err != nil {
		return nil, "", fmt.Errorf("upload cover: %w", err)
	}
	if publicURL == "" || objectKey == "" {
		return nil, "", fmt.Errorf("upload cover: storage returned an empty URL or object key")
	}
	return &publicURL, objectKey, nil
}

func (s *CatalogService) cleanupUploadedCover(ctx context.Context, objectKey string, cause error) error {
	if objectKey == "" {
		return cause
	}
	cleanupCtx, cancel := context.WithTimeout(context.WithoutCancel(ctx), 5*time.Second)
	defer cancel()
	if err := s.coverStorage.Delete(cleanupCtx, objectKey); err != nil {
		return fmt.Errorf("%w; failed to clean up uploaded cover: %v", cause, err)
	}
	return cause
}
