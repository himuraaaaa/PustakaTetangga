package config

import (
	"strings"
	"testing"
)

func TestHTTPAddrUsesPortWhenHTTPAddrIsUnset(t *testing.T) {
	t.Setenv("HTTP_ADDR", "")
	t.Setenv("PORT", "3000")

	if got := httpAddr(); got != ":3000" {
		t.Fatalf("httpAddr() = %q, want %q", got, ":3000")
	}
}

func TestHTTPAddrPrefersHTTPAddr(t *testing.T) {
	t.Setenv("HTTP_ADDR", "127.0.0.1:8081")
	t.Setenv("PORT", "3000")

	if got := httpAddr(); got != "127.0.0.1:8081" {
		t.Fatalf("httpAddr() = %q, want %q", got, "127.0.0.1:8081")
	}
}

func TestHTTPAddrDefaultsTo8080(t *testing.T) {
	t.Setenv("HTTP_ADDR", "")
	t.Setenv("PORT", "")

	if got := httpAddr(); got != ":8080" {
		t.Fatalf("httpAddr() = %q, want %q", got, ":8080")
	}
}

func TestLoadRequiresCronSecretForExternalScheduler(t *testing.T) {
	t.Setenv("DATABASE_URL", "postgres://localhost/test")
	t.Setenv("JWT_SECRET", strings.Repeat("j", 32))
	t.Setenv("OVERDUE_SCHEDULER", "external")
	t.Setenv("CRON_SECRET", "")

	_, err := Load()
	if err == nil || !strings.Contains(err.Error(), "CRON_SECRET") {
		t.Fatalf("Load() error = %v, want CRON_SECRET validation error", err)
	}
}

func TestLoadAcceptsExternalSchedulerWithStrongCronSecret(t *testing.T) {
	t.Setenv("DATABASE_URL", "postgres://localhost/test")
	t.Setenv("JWT_SECRET", strings.Repeat("j", 32))
	t.Setenv("OVERDUE_SCHEDULER", "external")
	t.Setenv("CRON_SECRET", strings.Repeat("c", 32))

	cfg, err := Load()
	if err != nil {
		t.Fatalf("Load() error = %v", err)
	}
	if cfg.OverdueScheduler != "external" {
		t.Fatalf("OverdueScheduler = %q, want %q", cfg.OverdueScheduler, "external")
	}
}

func TestLoadRequiresR2InProduction(t *testing.T) {
	setR2TestEnvironment(t)
	t.Setenv("APP_ENV", "production")

	_, err := Load()
	if err == nil || !strings.Contains(err.Error(), "R2 storage configuration is required") {
		t.Fatalf("Load() error = %v, want R2 production configuration error", err)
	}
}

func TestLoadRequiresFirebaseProjectIDInProduction(t *testing.T) {
	setR2TestEnvironment(t)
	t.Setenv("APP_ENV", "production")
	t.Setenv("FIREBASE_PROJECT_ID", "")
	t.Setenv("R2_ACCOUNT_ID", strings.Repeat("a", 32))
	t.Setenv("R2_ACCESS_KEY_ID", "access")
	t.Setenv("R2_SECRET_ACCESS_KEY", "secret")
	t.Setenv("R2_BUCKET", "covers")
	t.Setenv("R2_PUBLIC_BASE_URL", "https://pub.example.test")

	_, err := Load()
	if err == nil || !strings.Contains(err.Error(), "FIREBASE_PROJECT_ID") {
		t.Fatalf("Load() error = %v, want Firebase project ID validation error", err)
	}
}

func TestLoadRejectsPartialR2Configuration(t *testing.T) {
	setR2TestEnvironment(t)
	t.Setenv("R2_ACCOUNT_ID", "account")

	_, err := Load()
	if err == nil || !strings.Contains(err.Error(), "must be set together") {
		t.Fatalf("Load() error = %v, want incomplete R2 configuration error", err)
	}
}

func TestLoadAcceptsCompleteR2Configuration(t *testing.T) {
	setR2TestEnvironment(t)
	t.Setenv("R2_ACCOUNT_ID", strings.Repeat("a", 32))
	t.Setenv("R2_ACCESS_KEY_ID", "access")
	t.Setenv("R2_SECRET_ACCESS_KEY", "secret")
	t.Setenv("R2_BUCKET", "covers")
	t.Setenv("R2_PUBLIC_BASE_URL", "https://pub.example.test/")

	cfg, err := Load()
	if err != nil {
		t.Fatalf("Load() error = %v", err)
	}
	if !cfg.R2Enabled() || cfg.R2PublicBaseURL != "https://pub.example.test" {
		t.Fatalf("R2 config = %+v, want enabled with normalized public URL", cfg)
	}
}

func setR2TestEnvironment(t *testing.T) {
	t.Helper()
	t.Setenv("APP_ENV", "development")
	t.Setenv("DATABASE_URL", "postgres://localhost/test")
	t.Setenv("JWT_SECRET", strings.Repeat("j", 32))
	t.Setenv("OVERDUE_SCHEDULER", "process")
	t.Setenv("FIREBASE_PROJECT_ID", "")
	t.Setenv("R2_ACCOUNT_ID", "")
	t.Setenv("R2_ACCESS_KEY_ID", "")
	t.Setenv("R2_SECRET_ACCESS_KEY", "")
	t.Setenv("R2_BUCKET", "")
	t.Setenv("R2_PUBLIC_BASE_URL", "")
}
