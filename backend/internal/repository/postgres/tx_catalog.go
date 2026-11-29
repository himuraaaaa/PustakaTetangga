package postgres

import (
	"github.com/pustakatetangga/backend/internal/domain"
)

func (t *postgresTx) CreateBook(book domain.Book) (domain.Book, error) {
	var item domain.Book
	err := t.tx.QueryRowContext(t.ctx, `
		INSERT INTO books(isbn,title,author,cover_url,accent_hex,synopsis,category_id)
		VALUES($1,$2,$3,$4,$5,$6,$7)
		RETURNING id::text,isbn,title,author,cover_url,accent_hex,synopsis,category_id::text,created_at`,
		book.ISBN, book.Title, book.Author, book.CoverURL, book.AccentHex, book.Synopsis, book.CategoryID).
		Scan(&item.ID, &item.ISBN, &item.Title, &item.Author, &item.CoverURL, &item.AccentHex,
			&item.Synopsis, &item.CategoryID, &item.CreatedAt)
	return item, normalizeDBError(err)
}

func (t *postgresTx) CreateCopy(copy domain.BookCopy) (domain.BookCopy, error) {
	var item domain.BookCopy
	err := t.tx.QueryRowContext(t.ctx, `
		INSERT INTO book_copies(book_id,owner_id,holder_id,condition,status,notes)
		VALUES($1,$2,$2,$3,'available',$4)
		RETURNING id::text,book_id::text,owner_id::text,holder_id::text,condition,status,notes,created_at`,
		copy.BookID, copy.OwnerID, copy.Condition, copy.Notes).
		Scan(&item.ID, &item.BookID, &item.OwnerID, &item.HolderID, &item.Condition, &item.Status, &item.Notes, &item.CreatedAt)
	return item, normalizeDBError(err)
}

func (t *postgresTx) SaveCopy(item domain.BookCopy) error {
	_, err := t.tx.ExecContext(t.ctx, `UPDATE book_copies SET status=$2,holder_id=$3 WHERE id=$1`, item.ID, item.Status, item.HolderID)
	return normalizeDBError(err)
}

func (t *postgresTx) SaveCopyDetails(item domain.BookCopy) error {
	_, err := t.tx.ExecContext(t.ctx, `
		UPDATE book_copies SET condition=$2,status=$3,notes=$4 WHERE id=$1`,
		item.ID, item.Condition, item.Status, item.Notes)
	return normalizeDBError(err)
}

func (t *postgresTx) DeleteCopy(id string) error {
	_, err := t.tx.ExecContext(t.ctx, `DELETE FROM book_copies WHERE id=$1`, id)
	return normalizeDBError(err)
}
