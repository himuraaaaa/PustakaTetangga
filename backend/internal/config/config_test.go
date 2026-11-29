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
