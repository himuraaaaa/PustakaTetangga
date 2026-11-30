package catalog

import (
	"context"
	"strings"

	"github.com/pustakatetangga/backend/internal/domain"
	"github.com/pustakatetangga/backend/internal/repository"
	"github.com/pustakatetangga/backend/internal/validation"
)

type catalogStore interface {
	WithTx(context.Context, func(repository.Tx) error) error
	ListCategories(context.Context) ([]domain.Category, error)
	CreateCategory(context.Context, string) (domain.Category, error)
	ListBooks(context.Context, string, string, string, int, int) ([]domain.Book, int, error)
	GetBook(context.Context, string) (domain.Book, error)
	CreateBook(context.Context, domain.Book) (domain.Book, error)
	ListCopies(context.Context, string, string, string) ([]domain.BookCopy, error)
	CreateCopy(context.Context, domain.BookCopy) (domain.BookCopy, error)
	AdminSummary(context.Context) (map[string]any, error)
}

type CatalogService struct {
	store        catalogStore
	coverStorage CoverStorage
}

type CopyRegistration struct {
	Book domain.Book     `json:"book"`
	Copy domain.BookCopy `json:"copy"`
}

func NewCatalog(store catalogStore, coverStorage CoverStorage) *CatalogService {
	return &CatalogService{store: store, coverStorage: coverStorage}
}

func (s *CatalogService) Categories(ctx context.Context) ([]domain.Category, error) {
	return s.store.ListCategories(ctx)
}

func (s *CatalogService) AddCategory(ctx context.Context, name string) (domain.Category, error) {
	name = strings.TrimSpace(name)
	if name == "" || len(name) > 100 {
		return domain.Category{}, domain.ErrInvalid
	}
	return s.store.CreateCategory(ctx, name)
}

func (s *CatalogService) Books(ctx context.Context, search, categoryID, availability string, page, pageSize int) (domain.Page, error) {
	if page < 1 || pageSize < 1 || pageSize > 100 ||
		categoryID != "" && !validation.ValidID(categoryID) ||
		availability != "" && availability != "available" && availability != "borrowed" && availability != "unavailable" {
		return domain.Page{}, domain.ErrInvalid
	}
	items, total, err := s.store.ListBooks(ctx, strings.TrimSpace(search), categoryID, availability, page, pageSize)
	if err != nil {
		return domain.Page{}, err
	}
	totalPages := 0
	if total > 0 {
		totalPages = (total + pageSize - 1) / pageSize
	}
	return domain.Page{
		Items: items, Page: page, PageSize: pageSize, TotalItems: total, TotalPages: totalPages,
	}, nil
}

func (s *CatalogService) Book(ctx context.Context, id string) (domain.Book, error) {
	if !validation.ValidID(id) {
		return domain.Book{}, domain.ErrInvalid
	}
	return s.store.GetBook(ctx, id)
}

func (s *CatalogService) AddBook(ctx context.Context, item domain.Book) (domain.Book, error) {
	item.Title = strings.TrimSpace(item.Title)
	item.Author = strings.TrimSpace(item.Author)
	item.ISBN = strings.TrimSpace(item.ISBN)
	item.Synopsis = strings.TrimSpace(item.Synopsis)
	if item.Title == "" || len(item.Title) > 240 || item.Author == "" || len(item.Author) > 180 ||
		len(item.ISBN) > 32 || !validation.ValidID(item.CategoryID) {
		return domain.Book{}, domain.ErrInvalid
	}
	if item.CoverURL != nil {
		cover := strings.TrimSpace(*item.CoverURL)
		if cover != "" && !validCoverURL(cover) {
			return domain.Book{}, domain.ErrInvalid
		}
		item.CoverURL = &cover
	}
	if item.AccentHex == "" {
		item.AccentHex = "#2563EB"
	}
	if len(item.AccentHex) > 7 {
		return domain.Book{}, domain.ErrInvalid
	}
	storedCoverURL, uploadedKey, err := s.storeCover(ctx, item.CoverURL)
	if err != nil {
		return domain.Book{}, err
	}
	item.CoverURL = storedCoverURL
	created, err := s.store.CreateBook(ctx, item)
	if err != nil {
		return domain.Book{}, s.cleanupUploadedCover(ctx, uploadedKey, err)
	}
	return created, nil
}

func (s *CatalogService) AdminSummary(ctx context.Context) (map[string]any, error) {
	return s.store.AdminSummary(ctx)
}
