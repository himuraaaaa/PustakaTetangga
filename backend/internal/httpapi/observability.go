package httpapi

import (
	"log/slog"
	"time"

	"github.com/gin-gonic/gin"
)

func requestLogger() gin.HandlerFunc {
	return func(c *gin.Context) {
		started := time.Now()
		c.Next()

		route := c.FullPath()
		if route == "" {
			route = "unmatched"
		}
		attributes := []any{
			"method", c.Request.Method,
			"route", route,
			"status", c.Writer.Status(),
			"duration", time.Since(started),
		}
		if c.Writer.Status() >= 500 {
			if requestErr := c.Errors.Last(); requestErr != nil {
				attributes = append(attributes, "error", requestErr.Err)
			}
			slog.Error("http request failed", attributes...)
		} else if c.Writer.Status() >= 400 {
			slog.Warn("http request rejected", attributes...)
		} else {
			slog.Info("http request completed", attributes...)
		}
	}
}
