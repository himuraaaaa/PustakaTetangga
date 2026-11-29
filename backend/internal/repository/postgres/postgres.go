package postgres

import (
	"context"
	"database/sql"

	"github.com/pustakatetangga/backend/internal/repository"
)

type Postgres struct {
	db *sql.DB
}

type postgresTx struct {
	ctx context.Context
	tx  *sql.Tx
}

func NewPostgres(db *sql.DB) *Postgres {
	return &Postgres{db: db}
}

func (p *Postgres) WithTx(ctx context.Context, operation func(repository.Tx) error) error {
	tx, err := p.db.BeginTx(ctx, nil)
	if err != nil {
		return err
	}
	defer tx.Rollback()

	if err := operation(&postgresTx{ctx: ctx, tx: tx}); err != nil {
		return err
	}
	return tx.Commit()
}

var _ repository.Store = (*Postgres)(nil)
var _ repository.Tx = (*postgresTx)(nil)
