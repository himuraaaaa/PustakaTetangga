package postgres

import (
	"database/sql"

	"errors"

	"github.com/jackc/pgx/v5/pgconn"

	"github.com/pustakatetangga/backend/internal/domain"
)

func scanBook(row scanner) (domain.Book, error) {
	var item domain.Book
	err := row.Scan(&item.ID, &item.ISBN, &item.Title, &item.Author, &item.CoverURL, &item.AccentHex, &item.Synopsis, &item.CategoryID, &item.CreatedAt)
	return item, normalizeDBError(err)
}

type scanner interface{ Scan(...any) error }

func scanLoan(row scanner) (domain.Loan, error) {
	var item domain.Loan
	err := row.Scan(&item.ID, &item.CopyID, &item.BorrowerID, &item.Status, &item.DurationDays, &item.RequestedAt,
		&item.ApprovedAt, &item.OwnerConfirmedAt, &item.BorrowerConfirmedAt, &item.HandedOverAt,
		&item.DueDate, &item.ReturnedAt, &item.ExtendedCount, &item.ExtensionRequested, &item.RejectReason,
		&item.OwnerRating)
	return item, normalizeDBError(err)
}

func normalizeDBError(err error) error {
	if err == nil {
		return nil
	}
	if errors.Is(err, sql.ErrNoRows) {
		return domain.ErrNotFound
	}
	var pgErr *pgconn.PgError
	if errors.As(err, &pgErr) {
		switch pgErr.Code {
		case "23505":
			return domain.ErrConflict
		case "23503", "23514", "22P02":
			return domain.ErrInvalid
		}
	}
	return err
}
