package config

import (
	"errors"
	"fmt"
	"io/fs"
	"net/url"
	"os"
	"strings"
	"time"

	"github.com/joho/godotenv"
)

type Config struct {
	Environment       string
	HTTPAddr          string
	DatabaseURL       string
	JWTSecret         string
	FirebaseProjectID string
	CronSecret        string
	JWTTTL            time.Duration
	CORSOrigins       []string
	OverdueInterval   time.Duration
	OverdueScheduler  string
	R2AccountID       string
	R2AccessKeyID     string
	R2SecretAccessKey string
	R2Bucket          string
	R2PublicBaseURL   string
}

func Load() (Config, error) {
	if err := godotenv.Load(); err != nil && !errors.Is(err, fs.ErrNotExist) {
		return Config{}, fmt.Errorf("load .env: %w", err)
	}
	cfg := Config{
		Environment:       env("APP_ENV", "development"),
		HTTPAddr:          httpAddr(),
		DatabaseURL:       os.Getenv("DATABASE_URL"),
		JWTSecret:         os.Getenv("JWT_SECRET"),
		FirebaseProjectID: strings.TrimSpace(os.Getenv("FIREBASE_PROJECT_ID")),
		CronSecret:        env("CRON_SECRET", ""),
		CORSOrigins:       split(env("CORS_ORIGINS", "http://localhost:3000")),
		OverdueScheduler:  env("OVERDUE_SCHEDULER", "process"),
		R2AccountID:       strings.TrimSpace(os.Getenv("R2_ACCOUNT_ID")),
		R2AccessKeyID:     strings.TrimSpace(os.Getenv("R2_ACCESS_KEY_ID")),
		R2SecretAccessKey: strings.TrimSpace(os.Getenv("R2_SECRET_ACCESS_KEY")),
		R2Bucket:          strings.TrimSpace(os.Getenv("R2_BUCKET")),
		R2PublicBaseURL:   strings.TrimRight(strings.TrimSpace(os.Getenv("R2_PUBLIC_BASE_URL")), "/"),
	}
	if cfg.DatabaseURL == "" {
		return Config{}, fmt.Errorf("DATABASE_URL is required")
	}
	if len(cfg.JWTSecret) < 32 {
		return Config{}, fmt.Errorf("JWT_SECRET must be at least 32 characters")
	}
	var err error
	cfg.JWTTTL, err = time.ParseDuration(env("JWT_TTL", "24h"))
	if err != nil || cfg.JWTTTL <= 0 {
		return Config{}, fmt.Errorf("JWT_TTL must be a positive duration")
	}
	cfg.OverdueInterval, err = time.ParseDuration(env("OVERDUE_INTERVAL", "1h"))
	if err != nil || cfg.OverdueInterval <= 0 {
		return Config{}, fmt.Errorf("OVERDUE_INTERVAL must be a positive duration")
	}
	if cfg.OverdueScheduler != "process" && cfg.OverdueScheduler != "external" {
		return Config{}, fmt.Errorf("OVERDUE_SCHEDULER must be process or external")
	}
	if cfg.OverdueScheduler == "external" && len(cfg.CronSecret) < 32 {
		return Config{}, fmt.Errorf("CRON_SECRET must be at least 32 characters when OVERDUE_SCHEDULER is external")
	}
	if err := cfg.validateR2(); err != nil {
		return Config{}, err
	}
	if cfg.Environment == "production" && cfg.FirebaseProjectID == "" {
		return Config{}, fmt.Errorf("FIREBASE_PROJECT_ID is required when APP_ENV is production")
	}
	return cfg, nil
}

func (c Config) R2Enabled() bool {
	return c.R2AccountID != "" && c.R2AccessKeyID != "" && c.R2SecretAccessKey != "" &&
		c.R2Bucket != "" && c.R2PublicBaseURL != ""
}

func (c Config) validateR2() error {
	values := []string{c.R2AccountID, c.R2AccessKeyID, c.R2SecretAccessKey, c.R2Bucket, c.R2PublicBaseURL}
	set := 0
	for _, value := range values {
		if value != "" {
			set++
		}
	}
	if set != 0 && set != len(values) {
		return fmt.Errorf("R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET, and R2_PUBLIC_BASE_URL must be set together")
	}
	if set == 0 {
		if c.Environment == "production" {
			return fmt.Errorf("R2 storage configuration is required when APP_ENV is production")
		}
		return nil
	}
	publicURL, err := url.Parse(c.R2PublicBaseURL)
	if err != nil || publicURL.Scheme != "https" || publicURL.Host == "" ||
		publicURL.User != nil || publicURL.RawQuery != "" || publicURL.Fragment != "" {
		return fmt.Errorf("R2_PUBLIC_BASE_URL must be an HTTPS URL without credentials, query, or fragment")
	}
	return nil
}

func httpAddr() string {
	if address := strings.TrimSpace(os.Getenv("HTTP_ADDR")); address != "" {
		return address
	}
	if port := strings.TrimSpace(os.Getenv("PORT")); port != "" {
		if strings.HasPrefix(port, ":") {
			return port
		}
		return ":" + port
	}
	return ":8080"
}

func env(key, fallback string) string {
	if value := strings.TrimSpace(os.Getenv(key)); value != "" {
		return value
	}
	return fallback
}

func split(value string) []string {
	items := strings.Split(value, ",")
	result := make([]string, 0, len(items))
	for _, item := range items {
		if item = strings.TrimSpace(item); item != "" {
			result = append(result, item)
		}
	}
	return result
}
