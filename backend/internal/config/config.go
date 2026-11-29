package config

import (
	"errors"
	"fmt"
	"io/fs"
	"os"
	"strings"
	"time"

	"github.com/joho/godotenv"
)

type Config struct {
	Environment      string
	HTTPAddr         string
	DatabaseURL      string
	JWTSecret        string
	CronSecret       string
	JWTTTL           time.Duration
	CORSOrigins      []string
	OverdueInterval  time.Duration
	OverdueScheduler string
}

func Load() (Config, error) {
	if err := godotenv.Load(); err != nil && !errors.Is(err, fs.ErrNotExist) {
		return Config{}, fmt.Errorf("load .env: %w", err)
	}
	cfg := Config{
		Environment:      env("APP_ENV", "development"),
		HTTPAddr:         httpAddr(),
		DatabaseURL:      os.Getenv("DATABASE_URL"),
		JWTSecret:        os.Getenv("JWT_SECRET"),
		CronSecret:       env("CRON_SECRET", ""),
		CORSOrigins:      split(env("CORS_ORIGINS", "http://localhost:3000")),
		OverdueScheduler: env("OVERDUE_SCHEDULER", "process"),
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
	return cfg, nil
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
