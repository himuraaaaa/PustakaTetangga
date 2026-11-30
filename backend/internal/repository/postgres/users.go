package postgres

import (
	"context"
	"database/sql"
	"errors"
	"strings"

	"github.com/pustakatetangga/backend/internal/domain"
)

func (p *Postgres) FindUserByEmail(ctx context.Context, email string) (domain.User, string, error) {
	var user domain.User
	var hash sql.NullString
	err := p.db.QueryRowContext(ctx, `
		SELECT id::text, name, email, role, city, reputation_score, created_at, password_hash
		FROM users WHERE email = $1`, strings.ToLower(email)).
		Scan(&user.ID, &user.Name, &user.Email, &user.Role, &user.City, &user.ReputationScore, &user.CreatedAt, &hash)
	return user, hash.String, normalizeDBError(err)
}

func (p *Postgres) GetUser(ctx context.Context, id string) (domain.User, error) {
	var user domain.User
	err := p.db.QueryRowContext(ctx, `
		SELECT id::text, name, email, role, city, reputation_score, created_at
		FROM users WHERE id = $1`, id).
		Scan(&user.ID, &user.Name, &user.Email, &user.Role, &user.City, &user.ReputationScore, &user.CreatedAt)
	return user, normalizeDBError(err)
}

func (p *Postgres) UpdateUserCity(ctx context.Context, id, city string) (domain.User, error) {
	var user domain.User
	err := p.db.QueryRowContext(ctx, `
		UPDATE users SET city=$2
		WHERE id=$1
		RETURNING id::text, name, email, role, city, reputation_score, created_at`,
		id, city).
		Scan(&user.ID, &user.Name, &user.Email, &user.Role, &user.City, &user.ReputationScore, &user.CreatedAt)
	return user, normalizeDBError(err)
}

func (p *Postgres) CreateUser(ctx context.Context, name, email, hash, city, role string) (domain.User, error) {
	var user domain.User
	err := p.db.QueryRowContext(ctx, `
		INSERT INTO users(name, email, password_hash, city, role)
		VALUES ($1, $2, $3, $4, $5)
		RETURNING id::text, name, email, role, city, reputation_score, created_at`,
		name, strings.ToLower(email), hash, city, role).
		Scan(&user.ID, &user.Name, &user.Email, &user.Role, &user.City, &user.ReputationScore, &user.CreatedAt)
	return user, normalizeDBError(err)
}

func (p *Postgres) UpsertFirebaseUser(ctx context.Context, uid, email, name, city string) (domain.User, error) {
	var user domain.User
	err := p.db.QueryRowContext(ctx, `
		INSERT INTO users(name, email, password_hash, city, role, firebase_uid, email_verified_at)
		VALUES ($1, $2, NULL, $3, 'member', $4, now())
		ON CONFLICT (email) DO UPDATE
		SET firebase_uid = EXCLUDED.firebase_uid,
		    password_hash = NULL,
		    email_verified_at = COALESCE(users.email_verified_at, EXCLUDED.email_verified_at)
		WHERE users.firebase_uid IS NULL OR users.firebase_uid = EXCLUDED.firebase_uid
		RETURNING id::text, name, email, role, city, reputation_score, created_at`,
		name, email, city, uid).
		Scan(&user.ID, &user.Name, &user.Email, &user.Role, &user.City, &user.ReputationScore, &user.CreatedAt)
	if errors.Is(err, sql.ErrNoRows) {
		return domain.User{}, domain.ErrConflict
	}
	return user, normalizeDBError(err)
}
