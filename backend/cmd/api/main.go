package main

import (
	"context"
	"errors"
	"log/slog"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/pustakatetangga/backend/internal/config"
	"github.com/pustakatetangga/backend/internal/database"
	"github.com/pustakatetangga/backend/internal/httpapi"
	"github.com/pustakatetangga/backend/internal/repository/postgres"
	"github.com/pustakatetangga/backend/internal/service/auth"
	"github.com/pustakatetangga/backend/internal/service/catalog"
	"github.com/pustakatetangga/backend/internal/service/lending"
	"github.com/pustakatetangga/backend/internal/storage/r2"
)

func main() {
	cfg, err := config.Load()
	if err != nil {
		slog.Error("invalid configuration", "error", err)
		os.Exit(1)
	}
	if cfg.Environment == "development" {
		slog.SetLogLoggerLevel(slog.LevelDebug)
	}

	var coverStorage catalog.CoverStorage
	if cfg.R2Enabled() {
		coverStorage, err = r2.New(r2.Config{
			AccountID: cfg.R2AccountID, AccessKeyID: cfg.R2AccessKeyID,
			SecretAccessKey: cfg.R2SecretAccessKey, Bucket: cfg.R2Bucket,
			PublicBaseURL: cfg.R2PublicBaseURL,
		})
		if err != nil {
			slog.Error("R2 storage startup failed", "error", err)
			os.Exit(1)
		}
	}

	rootCtx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()
	db, err := database.Open(rootCtx, cfg.DatabaseURL)
	if err != nil {
		slog.Error("database startup failed", "error", err)
		os.Exit(1)
	}
	defer db.Close()

	store := postgres.NewPostgres(db)
	var firebaseTokens auth.FirebaseTokenVerifier
	if cfg.FirebaseProjectID != "" {
		firebaseTokens, err = auth.NewFirebaseTokenVerifier(cfg.FirebaseProjectID)
		if err != nil {
			slog.Error("Firebase token verifier configuration failed", "error", err)
			os.Exit(1)
		}
	}
	authService := auth.NewAuth(store, cfg.JWTSecret, cfg.JWTTTL, firebaseTokens)
	catalogService := catalog.NewCatalog(store, coverStorage)
	lendingService := lending.NewLending(store)
	router := httpapi.NewRouter(cfg, authService, catalogService, lendingService)
	server := &http.Server{
		Addr:              cfg.HTTPAddr,
		Handler:           router,
		ReadHeaderTimeout: 5 * time.Second,
		ReadTimeout:       15 * time.Second,
		WriteTimeout:      30 * time.Second,
		IdleTimeout:       60 * time.Second,
	}

	if cfg.OverdueScheduler == "process" {
		go runScheduler(rootCtx, cfg.OverdueInterval, lendingService)
	} else {
		slog.Info("overdue scheduler is managed externally")
	}
	go func() {
		slog.Info("HTTP server listening", "address", cfg.HTTPAddr)
		if err := server.ListenAndServe(); err != nil && !errors.Is(err, http.ErrServerClosed) {
			slog.Error("HTTP server stopped unexpectedly", "error", err)
			stop()
		}
	}()
	<-rootCtx.Done()
	shutdownCtx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()
	if err := server.Shutdown(shutdownCtx); err != nil {
		slog.Error("HTTP server shutdown failed", "error", err)
	}
}

func runScheduler(ctx context.Context, interval time.Duration, lendingService *lending.LendingService) {
	ticker := time.NewTicker(interval)
	defer ticker.Stop()
	slog.Info("overdue scheduler started", "interval", interval)
	for {
		select {
		case <-ctx.Done():
			return
		case <-ticker.C:
			started := time.Now()
			result, err := lendingService.RunOverdue(ctx)
			if err != nil {
				slog.Error("overdue scheduler run failed", "duration", time.Since(started), "error", err)
				continue
			}
			slog.Info("overdue scheduler run completed",
				"duration", time.Since(started),
				"overdue_transitioned", result["overdue_transitioned"],
				"reminders_sent", result["reminders_sent"])
		}
	}
}
