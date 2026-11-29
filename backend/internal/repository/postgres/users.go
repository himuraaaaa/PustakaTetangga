package postgres

import (
	"context"

	"strings"

	"github.com/pustakatetangga/backend/internal/domain"
)

func (p *Postgres) FindUserByEmail(ctx context.Context, email string) (domain.User, string, error) {
	var user domain.User
	var hash string
	err := p.db.QueryRowContext(ctx, `
		SELECT id::text, name, email, role, city, reputation_score, created_at, password_hash
		FROM users WHERE email = $1`, strings.ToLower(email)).
		Scan(&user.ID, &user.Name, &user.Email, &user.Role, &user.City, &user.ReputationScore, &user.CreatedAt, &hash)
	return user, hash, normalizeDBError(err)
}

func (p *Postgres) GetUser(ctx context.Context, id string) (domain.User, error) {
	var user domain.User
	err := p.db.QueryRowContext(ctx, `
		SELECT id::text, name, email, role, city, reputation_score, created_at
		FROM users WHERE id = $1`, id).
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
