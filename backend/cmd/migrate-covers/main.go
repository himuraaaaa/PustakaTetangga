package main

import (
	"context"
	"database/sql"
	"fmt"
	"log/slog"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/pustakatetangga/backend/internal/config"
	"github.com/pustakatetangga/backend/internal/database"
	"github.com/pustakatetangga/backend/internal/service/catalog"
	"github.com/pustakatetangga/backend/internal/storage/r2"
)

func main() {
	if err := run(); err != nil {
		slog.Error("cover migration failed", "error", err)
		os.Exit(1)
	}
}

func run() error {
	cfg, err := config.Load()
	if err != nil {
		return fmt.Errorf("load configuration: %w", err)
	}
	if !cfg.R2Enabled() {
		return fmt.Errorf("R2 storage must be configured before migrating covers")
	}
	coverStorage, err := r2.New(r2.Config{
		AccountID: cfg.R2AccountID, AccessKeyID: cfg.R2AccessKeyID,
		SecretAccessKey: cfg.R2SecretAccessKey, Bucket: cfg.R2Bucket,
		PublicBaseURL: cfg.R2PublicBaseURL,
	})
	if err != nil {
		return fmt.Errorf("initialize R2 storage: %w", err)
	}

	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()
	db, err := database.Open(ctx, cfg.DatabaseURL)
	if err != nil {
		return fmt.Errorf("open database: %w", err)
	}
	defer db.Close()

	rows, err := db.QueryContext(ctx, `SELECT id::text, cover_url FROM books WHERE cover_url LIKE 'data:image/%' ORDER BY id`)
	if err != nil {
		return fmt.Errorf("find inline covers: %w", err)
	}
	defer rows.Close()

	migrated := 0
	for rows.Next() {
		var id, oldURL string
		if err := rows.Scan(&id, &oldURL); err != nil {
			return fmt.Errorf("read cover row: %w", err)
		}
		contentType, image, ok := catalog.DecodeCoverDataURL(oldURL)
		if !ok {
			return fmt.Errorf("book %s has an invalid cover data URL", id)
		}
		publicURL, objectKey, err := coverStorage.Upload(ctx, image, contentType)
		if err != nil {
			return fmt.Errorf("upload cover for book %s: %w", id, err)
		}
		if err := updateCover(ctx, db, coverStorage, id, oldURL, publicURL, objectKey); err != nil {
			return err
		}
		migrated++
	}
	if err := rows.Err(); err != nil {
		return fmt.Errorf("iterate cover rows: %w", err)
	}
	slog.Info("cover migration completed", "covers_migrated", migrated)
	return nil
}

func updateCover(ctx context.Context, db *sql.DB, coverStorage *r2.Storage, id, oldURL, publicURL, objectKey string) error {
	result, err := db.ExecContext(ctx,
		`UPDATE books SET cover_url=$1 WHERE id=$2 AND cover_url=$3`,
		publicURL, id, oldURL,
	)
	if err != nil {
		return cleanupUploadedCover(ctx, coverStorage, objectKey,
			fmt.Errorf("update cover for book %s: %w", id, err))
	}
	affected, err := result.RowsAffected()
	if err != nil {
		return fmt.Errorf("check cover update for book %s: %w", id, err)
	}
	if affected != 1 {
		return cleanupUploadedCover(ctx, coverStorage, objectKey,
			fmt.Errorf("cover for book %s changed during migration", id))
	}
	return nil
}

func cleanupUploadedCover(ctx context.Context, coverStorage *r2.Storage, objectKey string, cause error) error {
	cleanupCtx, cancel := context.WithTimeout(context.WithoutCancel(ctx), 5*time.Second)
	defer cancel()
	if err := coverStorage.Delete(cleanupCtx, objectKey); err != nil {
		return fmt.Errorf("%w; failed to clean up uploaded cover: %v", cause, err)
	}
	return cause
}
