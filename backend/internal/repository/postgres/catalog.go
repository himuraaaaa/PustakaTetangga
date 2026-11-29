package postgres

import (
	"context"

	"github.com/pustakatetangga/backend/internal/domain"
)

func (p *Postgres) ListCategories(ctx context.Context) ([]domain.Category, error) {
	rows, err := p.db.QueryContext(ctx, `SELECT id::text, name, created_at FROM categories ORDER BY name`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	items := make([]domain.Category, 0)
	for rows.Next() {
		var item domain.Category
		if err := rows.Scan(&item.ID, &item.Name, &item.CreatedAt); err != nil {
			return nil, err
		}
		items = append(items, item)
	}
	return items, rows.Err()
}

func (p *Postgres) CreateCategory(ctx context.Context, name string) (domain.Category, error) {
	var item domain.Category
	err := p.db.QueryRowContext(ctx, `
		INSERT INTO categories(name) VALUES($1) RETURNING id::text, name, created_at`, name).
		Scan(&item.ID, &item.Name, &item.CreatedAt)
	return item, normalizeDBError(err)
}

func (p *Postgres) ListBooks(ctx context.Context, search, categoryID, availability string, page, pageSize int) ([]domain.Book, int, error) {
	var category any
	if categoryID != "" {
		category = categoryID
	}
	var status any
	if availability != "" {
		status = availability
	}
	filter := `WHERE ($1 = '' OR to_tsvector('simple', coalesce(b.title, '') || ' ' || coalesce(b.author, '') || ' ' || coalesce(b.isbn, '')) @@ websearch_to_tsquery('simple', $1) OR b.isbn = $1)
		AND ($2::uuid IS NULL OR b.category_id = $2::uuid)
		AND ($3::text IS NULL OR EXISTS (SELECT 1 FROM book_copies c WHERE c.book_id=b.id AND c.status=$3))`
	var total int
	if err := p.db.QueryRowContext(ctx, `SELECT count(*) FROM books b `+filter, search, category, status).Scan(&total); err != nil {
		return nil, 0, normalizeDBError(err)
	}
	offset := (page - 1) * pageSize
	rows, err := p.db.QueryContext(ctx, `
		SELECT b.id::text, b.isbn, b.title, b.author, b.cover_url, b.accent_hex, b.synopsis, b.category_id::text, b.created_at
		FROM books b `+filter+` ORDER BY b.created_at DESC, b.title LIMIT $4 OFFSET $5`,
		search, category, status, pageSize, offset)
	if err != nil {
		return nil, 0, normalizeDBError(err)
	}
	defer rows.Close()
	items := make([]domain.Book, 0)
	for rows.Next() {
		var item domain.Book
		if err := rows.Scan(&item.ID, &item.ISBN, &item.Title, &item.Author, &item.CoverURL, &item.AccentHex, &item.Synopsis, &item.CategoryID, &item.CreatedAt); err != nil {
			return nil, 0, err
		}
		items = append(items, item)
	}
	return items, total, rows.Err()
}

func (p *Postgres) GetBook(ctx context.Context, id string) (domain.Book, error) {
	return scanBook(p.db.QueryRowContext(ctx, `
		SELECT id::text, isbn, title, author, cover_url, accent_hex, synopsis, category_id::text, created_at
		FROM books WHERE id = $1`, id))
}

func (p *Postgres) CreateBook(ctx context.Context, book domain.Book) (domain.Book, error) {
	return scanBook(p.db.QueryRowContext(ctx, `
		INSERT INTO books(isbn, title, author, cover_url, accent_hex, synopsis, category_id)
		VALUES($1,$2,$3,$4,$5,$6,$7)
		RETURNING id::text, isbn, title, author, cover_url, accent_hex, synopsis, category_id::text, created_at`,
		book.ISBN, book.Title, book.Author, book.CoverURL, book.AccentHex, book.Synopsis, book.CategoryID))
}

func (p *Postgres) ListCopies(ctx context.Context, bookID, ownerID, status string) ([]domain.BookCopy, error) {
	var book, owner, copyStatus any
	if bookID != "" {
		book = bookID
	}
	if ownerID != "" {
		owner = ownerID
	}
	if status != "" {
		copyStatus = status
	}
	rows, err := p.db.QueryContext(ctx, `
		SELECT id::text, book_id::text, owner_id::text, holder_id::text, condition, status, notes, created_at
		FROM book_copies
		WHERE ($1::uuid IS NULL OR book_id = $1::uuid) AND ($2::uuid IS NULL OR owner_id = $2::uuid) AND ($3::text IS NULL OR status = $3)
		ORDER BY created_at DESC`, book, owner, copyStatus)
	if err != nil {
		return nil, normalizeDBError(err)
	}
	defer rows.Close()
	items := make([]domain.BookCopy, 0)
	for rows.Next() {
		var item domain.BookCopy
		if err := rows.Scan(&item.ID, &item.BookID, &item.OwnerID, &item.HolderID, &item.Condition, &item.Status, &item.Notes, &item.CreatedAt); err != nil {
			return nil, err
		}
		items = append(items, item)
	}
	return items, rows.Err()
}

func (p *Postgres) GetCopy(ctx context.Context, id string) (domain.BookCopy, error) {
	var item domain.BookCopy
	err := p.db.QueryRowContext(ctx, `
		SELECT id::text, book_id::text, owner_id::text, holder_id::text, condition, status, notes, created_at
		FROM book_copies WHERE id = $1`, id).
		Scan(&item.ID, &item.BookID, &item.OwnerID, &item.HolderID, &item.Condition, &item.Status, &item.Notes, &item.CreatedAt)
	return item, normalizeDBError(err)
}

func (p *Postgres) CreateCopy(ctx context.Context, copy domain.BookCopy) (domain.BookCopy, error) {
	var item domain.BookCopy
	err := p.db.QueryRowContext(ctx, `
		INSERT INTO book_copies(book_id, owner_id, holder_id, condition, status, notes)
		VALUES($1,$2,$3,$4,'available',$5)
		RETURNING id::text, book_id::text, owner_id::text, holder_id::text, condition, status, notes, created_at`,
		copy.BookID, copy.OwnerID, copy.OwnerID, copy.Condition, copy.Notes).
		Scan(&item.ID, &item.BookID, &item.OwnerID, &item.HolderID, &item.Condition, &item.Status, &item.Notes, &item.CreatedAt)
	return item, normalizeDBError(err)
}
