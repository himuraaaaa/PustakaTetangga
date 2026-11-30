package httpapi

import (
	"context"
	"io"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/pustakatetangga/backend/internal/config"
	"github.com/pustakatetangga/backend/internal/domain"
	"github.com/pustakatetangga/backend/internal/service/catalog"
)

type coverProxyStorageStub struct{}

func (coverProxyStorageStub) Upload(context.Context, []byte, string) (string, string, error) {
	return "", "", nil
}

func (coverProxyStorageStub) Delete(context.Context, string) error {
	return nil
}

func (coverProxyStorageStub) Get(_ context.Context, key string) (io.ReadCloser, string, int64, error) {
	if key != "covers/33333333-3333-4333-8333-333333333333.webp" {
		return nil, "", 0, domain.ErrNotFound
	}
	body := "webp cover"
	return io.NopCloser(strings.NewReader(body)), "image/webp", int64(len(body)), nil
}

func TestCoverEndpointStreamsImageFromStorage(t *testing.T) {
	catalogService := catalog.NewCatalog(nil, coverProxyStorageStub{})
	router := NewRouter(config.Config{JWTSecret: "test-secret-with-at-least-32-characters"}, nil, catalogService, nil)
	request := httptest.NewRequest(http.MethodGet,
		"/api/v1/covers/33333333-3333-4333-8333-333333333333.webp", nil)
	response := httptest.NewRecorder()

	router.ServeHTTP(response, request)

	if response.Code != http.StatusOK {
		t.Fatalf("cover status = %d, want %d", response.Code, http.StatusOK)
	}
	if response.Header().Get("Content-Type") != "image/webp" || response.Body.String() != "webp cover" {
		t.Fatalf("cover response = %q with content-type %q", response.Body.String(), response.Header().Get("Content-Type"))
	}
	if response.Header().Get("Cache-Control") == "" {
		t.Fatal("cover response has no cache policy")
	}
}
