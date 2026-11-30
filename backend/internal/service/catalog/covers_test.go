package catalog

import (
	"context"
	"errors"
	"io"
	"strings"
	"testing"

	"github.com/pustakatetangga/backend/internal/domain"
	"github.com/pustakatetangga/backend/internal/repository"
)

const (
	coverTestCategoryID = "11111111-1111-4111-8111-111111111111"
	coverTestOwnerID    = "22222222-2222-4222-8222-222222222222"
)

type coverStorageStub struct {
	publicURL   string
	objectKey   string
	uploadErr   error
	deleteErr   error
	uploadCount int
	deleteCount int
	image       []byte
	contentType string
	getCount    int
}

func (s *coverStorageStub) Upload(_ context.Context, image []byte, contentType string) (string, string, error) {
	s.uploadCount++
	s.image = append([]byte(nil), image...)
	s.contentType = contentType
	return s.publicURL, s.objectKey, s.uploadErr
}

func (s *coverStorageStub) Delete(_ context.Context, _ string) error {
	s.deleteCount++
	return s.deleteErr
}

func (s *coverStorageStub) Get(_ context.Context, _ string) (io.ReadCloser, string, int64, error) {
	s.getCount++
	return io.NopCloser(strings.NewReader("cover")), "image/webp", int64(len("cover")), nil
}

type coverCatalogStoreStub struct {
	catalogStore
	createdBook domain.Book
	createErr   error
	tx          repository.Tx
}

func (s *coverCatalogStoreStub) CreateBook(_ context.Context, book domain.Book) (domain.Book, error) {
	s.createdBook = book
	if s.createErr != nil {
		return domain.Book{}, s.createErr
	}
	return book, nil
}

func (s *coverCatalogStoreStub) WithTx(ctx context.Context, operation func(repository.Tx) error) error {
	return operation(s.tx)
}

type coverTxStub struct {
	repository.Tx
	createdBook domain.Book
}

func (tx *coverTxStub) CreateBook(book domain.Book) (domain.Book, error) {
	tx.createdBook = book
	book.ID = "33333333-3333-4333-8333-333333333333"
	return book, nil
}

func (tx *coverTxStub) CreateCopy(copy domain.BookCopy) (domain.BookCopy, error) {
	return copy, nil
}

func TestAddBookUploadsDataURLAndStoresPublicURL(t *testing.T) {
	storage := &coverStorageStub{
		publicURL: "https://pub.example.test/covers/test.webp",
		objectKey: "covers/test.webp",
	}
	store := &coverCatalogStoreStub{}
	service := NewCatalog(store, storage)
	cover := "data:image/webp;base64,aGVsbG8="

	book, err := service.AddBook(context.Background(), domain.Book{
		Title: "Buku", Author: "Penulis", CategoryID: coverTestCategoryID, CoverURL: &cover,
	})
	if err != nil {
		t.Fatalf("AddBook() error = %v", err)
	}
	if storage.uploadCount != 1 || storage.contentType != "image/webp" || string(storage.image) != "hello" {
		t.Fatalf("uploaded image = %q (%s), upload count = %d", storage.image, storage.contentType, storage.uploadCount)
	}
	if store.createdBook.CoverURL == nil || *store.createdBook.CoverURL != storage.publicURL {
		t.Fatalf("stored cover URL = %v, want %q", store.createdBook.CoverURL, storage.publicURL)
	}
	if book.CoverURL == nil || *book.CoverURL != storage.publicURL {
		t.Fatalf("returned cover URL = %v, want %q", book.CoverURL, storage.publicURL)
	}
}

func TestAddBookLeavesExternalCoverURLUnchanged(t *testing.T) {
	storage := &coverStorageStub{
		publicURL: "https://pub.example.test/covers/test.webp",
		objectKey: "covers/test.webp",
	}
	store := &coverCatalogStoreStub{}
	service := NewCatalog(store, storage)
	cover := "https://images.example.test/book.jpg"

	_, err := service.AddBook(context.Background(), domain.Book{
		Title: "Buku", Author: "Penulis", CategoryID: coverTestCategoryID, CoverURL: &cover,
	})
	if err != nil {
		t.Fatalf("AddBook() error = %v", err)
	}
	if storage.uploadCount != 0 || store.createdBook.CoverURL == nil || *store.createdBook.CoverURL != cover {
		t.Fatalf("external cover URL was changed or uploaded")
	}
}

func TestAddBookCleansUpCoverWhenDatabaseWriteFails(t *testing.T) {
	writeErr := errors.New("database write failed")
	storage := &coverStorageStub{
		publicURL: "https://pub.example.test/covers/test.webp",
		objectKey: "covers/test.webp",
	}
	store := &coverCatalogStoreStub{createErr: writeErr}
	service := NewCatalog(store, storage)
	cover := "data:image/webp;base64,aGVsbG8="

	_, err := service.AddBook(context.Background(), domain.Book{
		Title: "Buku", Author: "Penulis", CategoryID: coverTestCategoryID, CoverURL: &cover,
	})
	if !errors.Is(err, writeErr) {
		t.Fatalf("AddBook() error = %v, want database write error", err)
	}
	if storage.deleteCount != 1 {
		t.Fatalf("Delete() called %d times, want 1", storage.deleteCount)
	}
}

func TestAddCopyUploadsNewBookCover(t *testing.T) {
	storage := &coverStorageStub{
		publicURL: "https://pub.example.test/covers/test.webp",
		objectKey: "covers/test.webp",
	}
	tx := &coverTxStub{}
	store := &coverCatalogStoreStub{tx: tx}
	service := NewCatalog(store, storage)
	cover := "data:image/webp;base64,aGVsbG8="

	_, err := service.AddCopy(context.Background(), coverTestOwnerID, "", "Buku", "Penulis",
		coverTestCategoryID, "", "", &cover, "Baik", "")
	if err != nil {
		t.Fatalf("AddCopy() error = %v", err)
	}
	if tx.createdBook.CoverURL == nil || *tx.createdBook.CoverURL != storage.publicURL {
		t.Fatalf("transaction book cover URL = %v, want %q", tx.createdBook.CoverURL, storage.publicURL)
	}
	if storage.uploadCount != 1 {
		t.Fatalf("Upload() called %d times, want 1", storage.uploadCount)
	}
}

func TestCoverOnlyReadsValidCoverFilenames(t *testing.T) {
	storage := &coverStorageStub{}
	service := NewCatalog(nil, storage)

	body, contentType, size, err := service.Cover(context.Background(),
		"33333333-3333-4333-8333-333333333333.webp")
	if err != nil {
		t.Fatalf("Cover() error = %v", err)
	}
	defer body.Close()
	if contentType != "image/webp" || size != int64(len("cover")) || storage.getCount != 1 {
		t.Fatalf("cover response metadata = %s, %d; Get() called %d times", contentType, size, storage.getCount)
	}

	if _, _, _, err := service.Cover(context.Background(), "../secret.webp"); !errors.Is(err, domain.ErrNotFound) {
		t.Fatalf("Cover() invalid filename error = %v, want not found", err)
	}
	if storage.getCount != 1 {
		t.Fatalf("Get() called %d times for invalid filename, want 1", storage.getCount)
	}
}
