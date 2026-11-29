package database

import (
	"context"
	"database/sql"
	"net/url"
	"os"
	"strings"
	"testing"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
)

func TestOpenMigratesEmptyPostgreSQLDatabase(t *testing.T) {
	dsn := strings.TrimSpace(os.Getenv("POSTGRES_TEST_DATABASE_URL"))
	if dsn == "" {
		t.Skip("set POSTGRES_TEST_DATABASE_URL to run PostgreSQL migration tests")
	}

	parsedDSN, err := url.Parse(dsn)
	if err != nil || (parsedDSN.Scheme != "postgres" && parsedDSN.Scheme != "postgresql") {
		t.Fatal("POSTGRES_TEST_DATABASE_URL must be a PostgreSQL URL")
	}
	adminDB, err := sql.Open("pgx", dsn)
	if err != nil {
		t.Fatalf("open PostgreSQL maintenance connection: %v", err)
	}
	t.Cleanup(func() {
		if err := adminDB.Close(); err != nil {
			t.Errorf("close PostgreSQL maintenance connection: %v", err)
		}
	})
	ctx, cancel := context.WithTimeout(context.Background(), 60*time.Second)
	defer cancel()
	if err := adminDB.PingContext(ctx); err != nil {
		t.Fatalf("connect to PostgreSQL maintenance database: %v", err)
	}

	databaseName := "pt_migration_test_" + strings.ReplaceAll(uuid.NewString(), "-", "")
	identifier := pgx.Identifier{databaseName}.Sanitize()
	if _, err := adminDB.ExecContext(ctx, "CREATE DATABASE "+identifier); err != nil {
		t.Fatalf("create empty PostgreSQL test database: %v", err)
	}
	t.Cleanup(func() {
		cleanupCtx, cleanupCancel := context.WithTimeout(context.Background(), 20*time.Second)
		defer cleanupCancel()
		if _, err := adminDB.ExecContext(cleanupCtx, "DROP DATABASE IF EXISTS "+identifier+" WITH (FORCE)"); err != nil {
			t.Errorf("drop PostgreSQL test database %s: %v", databaseName, err)
		}
	})

	testURL := *parsedDSN
	testURL.Path = "/" + databaseName
	testDB, err := Open(ctx, testURL.String())
	if err != nil {
		t.Fatalf("open and migrate empty PostgreSQL database: %v", err)
	}
	t.Cleanup(func() {
		if testDB == nil {
			return
		}
		if err := testDB.Close(); err != nil {
			t.Errorf("close migrated PostgreSQL test database: %v", err)
		}
	})

	var tableCount, migrationCount, categoryCount int
	if err := testDB.QueryRowContext(ctx, `
		SELECT count(*) FROM information_schema.tables
		WHERE table_schema='public' AND table_name IN
			('users','categories','books','book_copies','loans','loan_events',
			 'waitlists','reputation_events','notifications','schema_migrations')`).Scan(&tableCount); err != nil {
		t.Fatalf("verify migrated tables: %v", err)
	}
	if err := testDB.QueryRowContext(ctx, `SELECT count(*) FROM schema_migrations`).Scan(&migrationCount); err != nil {
		t.Fatalf("verify migration tracking: %v", err)
	}
	if err := testDB.QueryRowContext(ctx, `SELECT count(*) FROM categories`).Scan(&categoryCount); err != nil {
		t.Fatalf("verify seeded categories: %v", err)
	}
	if tableCount != 10 || migrationCount != 1 || categoryCount != 6 {
		t.Fatalf("empty database migration: tables=%d migrations=%d categories=%d; want 10, 1, 6",
			tableCount, migrationCount, categoryCount)
	}

	if err := testDB.Close(); err != nil {
		t.Fatalf("close migrated PostgreSQL test database before reopen: %v", err)
	}
	testDB, err = Open(ctx, testURL.String())
	if err != nil {
		t.Fatalf("reopen migrated PostgreSQL database: %v", err)
	}
	if err := testDB.QueryRowContext(ctx, `SELECT count(*) FROM categories`).Scan(&categoryCount); err != nil {
		t.Fatalf("verify migration idempotency: %v", err)
	}
	if categoryCount != 6 {
		t.Fatalf("category count after reopening = %d, want 6", categoryCount)
	}
	if err := testDB.Close(); err != nil {
		t.Fatalf("close reopened PostgreSQL test database: %v", err)
	}
}
