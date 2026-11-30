package catalog

import (
	"context"

	"strings"

	"github.com/pustakatetangga/backend/internal/domain"
	"github.com/pustakatetangga/backend/internal/repository"
	"github.com/pustakatetangga/backend/internal/validation"
)

func (s *CatalogService) Copies(ctx context.Context, bookID, ownerID, status string) ([]domain.BookCopy, error) {
	if bookID != "" && !validation.ValidID(bookID) || ownerID != "" && !validation.ValidID(ownerID) {
		return nil, domain.ErrInvalid
	}
	if status != "" && status != "available" && status != "borrowed" && status != "unavailable" {
		return nil, domain.ErrInvalid
	}
	return s.store.ListCopies(ctx, bookID, ownerID, status)
}

func (s *CatalogService) AddCopy(ctx context.Context, ownerID, bookID, title, author, categoryID, isbn, synopsis string, coverURL *string, condition, notes string) (CopyRegistration, error) {
	if !validation.ValidID(ownerID) || !validCondition(condition) {
		return CopyRegistration{}, domain.ErrInvalid
	}
	if bookID != "" {
		if !validation.ValidID(bookID) {
			return CopyRegistration{}, domain.ErrInvalid
		}
		book, err := s.store.GetBook(ctx, bookID)
		if err != nil {
			return CopyRegistration{}, err
		}
		copy, err := s.store.CreateCopy(ctx, domain.BookCopy{
			BookID: bookID, OwnerID: ownerID, Condition: condition, Notes: strings.TrimSpace(notes),
		})
		if err != nil {
			return CopyRegistration{}, err
		}
		return CopyRegistration{Book: book, Copy: copy}, nil
	}
	title, author, isbn, synopsis = strings.TrimSpace(title), strings.TrimSpace(author), strings.TrimSpace(isbn), strings.TrimSpace(synopsis)
	if title == "" || len(title) > 240 || author == "" || len(author) > 180 || !validation.ValidID(categoryID) || coverURL == nil {
		return CopyRegistration{}, domain.ErrInvalid
	}
	cover := strings.TrimSpace(*coverURL)
	if !validCoverURL(cover) {
		return CopyRegistration{}, domain.ErrInvalid
	}
	coverURL = &cover
	if synopsis == "" {
		synopsis = "Judul buku yang dibagikan oleh anggota komunitas PustakaTetangga."
	}
	book := domain.Book{
		ISBN: isbn, Title: title, Author: author, CoverURL: coverURL,
		AccentHex: "#2563EB", Synopsis: synopsis, CategoryID: categoryID,
	}
	storedCoverURL, uploadedKey, err := s.storeCover(ctx, book.CoverURL)
	if err != nil {
		return CopyRegistration{}, err
	}
	book.CoverURL = storedCoverURL
	var result CopyRegistration
	err = s.store.WithTx(ctx, func(tx repository.Tx) error {
		createdBook, err := tx.CreateBook(book)
		if err != nil {
			return err
		}
		createdCopy, err := tx.CreateCopy(domain.BookCopy{
			BookID: createdBook.ID, OwnerID: ownerID, Condition: condition, Notes: strings.TrimSpace(notes),
		})
		if err != nil {
			return err
		}
		result = CopyRegistration{Book: createdBook, Copy: createdCopy}
		return nil
	})
	if err != nil {
		return CopyRegistration{}, s.cleanupUploadedCover(ctx, uploadedKey, err)
	}
	return result, nil
}

func (s *CatalogService) UpdateCopy(ctx context.Context, actorID, copyID, condition, status, notes string, hasNotes bool) (domain.BookCopy, error) {
	if !validation.ValidID(copyID) {
		return domain.BookCopy{}, domain.ErrInvalid
	}
	if condition != "" && !validCondition(condition) || status != "" && status != "available" && status != "unavailable" {
		return domain.BookCopy{}, domain.ErrInvalid
	}
	var result domain.BookCopy
	err := s.store.WithTx(ctx, func(tx repository.Tx) error {
		copy, _, err := tx.LockCopy(copyID)
		if err != nil {
			return err
		}
		if copy.OwnerID != actorID {
			return domain.ErrForbidden
		}
		if condition != "" {
			copy.Condition = condition
		}
		if status != "" {
			active, err := tx.CountActiveCopyLoans(copyID)
			if err != nil {
				return err
			}
			if active > 0 && status != copy.Status {
				return domain.ErrConflict
			}
			copy.Status = status
		}
		if hasNotes {
			copy.Notes = strings.TrimSpace(notes)
		}
		if err := tx.SaveCopyDetails(copy); err != nil {
			return err
		}
		result = copy
		return nil
	})
	return result, err
}

func (s *CatalogService) RemoveCopy(ctx context.Context, actorID, copyID string) error {
	if !validation.ValidID(copyID) {
		return domain.ErrInvalid
	}
	return s.store.WithTx(ctx, func(tx repository.Tx) error {
		copy, _, err := tx.LockCopy(copyID)
		if err != nil {
			return err
		}
		if copy.OwnerID != actorID {
			return domain.ErrForbidden
		}
		active, err := tx.CountActiveCopyLoans(copyID)
		if err != nil {
			return err
		}
		history, err := tx.HasLoanHistory(copyID)
		if err != nil {
			return err
		}
		if copy.Status == "borrowed" || active > 0 || history {
			return domain.ErrConflict
		}
		return tx.DeleteCopy(copyID)
	})
}
