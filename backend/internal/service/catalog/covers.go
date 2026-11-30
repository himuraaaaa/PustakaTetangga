package catalog

import (
	"context"
	"fmt"
	"io"
	"path"
	"strings"
	"time"

	"github.com/pustakatetangga/backend/internal/domain"
	"github.com/pustakatetangga/backend/internal/validation"
)

type CoverStorage interface {
	Upload(context.Context, []byte, string) (string, string, error)
	Delete(context.Context, string) error
	Get(context.Context, string) (io.ReadCloser, string, int64, error)
}

func (s *CatalogService) Cover(ctx context.Context, filename string) (io.ReadCloser, string, int64, error) {
	if !validCoverFilename(filename) || s.coverStorage == nil {
		return nil, "", 0, domain.ErrNotFound
	}
	return s.coverStorage.Get(ctx, "covers/"+filename)
}

func validCoverFilename(filename string) bool {
	if strings.ContainsAny(filename, `/\`) {
		return false
	}
	extension := path.Ext(filename)
	switch extension {
	case ".jpg", ".jpeg", ".png", ".webp", ".gif":
	default:
		return false
	}
	return validation.ValidID(strings.TrimSuffix(filename, extension))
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
