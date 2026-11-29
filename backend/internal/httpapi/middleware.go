package httpapi

import (
	"crypto/subtle"
	"net/http"
	"strings"

	"github.com/gin-gonic/gin"
	"github.com/golang-jwt/jwt/v5"
	"github.com/pustakatetangga/backend/internal/config"
	"github.com/pustakatetangga/backend/internal/domain"
)

const (
	contextUserID = "user_id"
	contextRole   = "user_role"
)

type tokenClaims struct {
	Role string `json:"role"`
	jwt.RegisteredClaims
}

func cors(cfg config.Config) gin.HandlerFunc {
	allowed := make(map[string]bool, len(cfg.CORSOrigins))
	for _, origin := range cfg.CORSOrigins {
		allowed[origin] = true
	}
	return func(c *gin.Context) {
		origin := c.GetHeader("Origin")
		if allowed[origin] {
			c.Header("Access-Control-Allow-Origin", origin)
			c.Header("Vary", "Origin")
			c.Header("Access-Control-Allow-Credentials", "true")
			c.Header("Access-Control-Allow-Headers", "Authorization, Content-Type")
			c.Header("Access-Control-Allow-Methods", "GET, POST, PATCH, DELETE, OPTIONS")
		}
		if c.Request.Method == http.MethodOptions {
			c.AbortWithStatus(http.StatusNoContent)
			return
		}
		c.Next()
	}
}

func limitRequestBody() gin.HandlerFunc {
	return func(c *gin.Context) {
		c.Request.Body = http.MaxBytesReader(c.Writer, c.Request.Body, 5<<20)
		c.Next()
	}
}

func authenticate(secret string) gin.HandlerFunc {
	return func(c *gin.Context) {
		header := strings.TrimSpace(c.GetHeader("Authorization"))
		parts := strings.SplitN(header, " ", 2)
		if len(parts) != 2 || !strings.EqualFold(parts[0], "Bearer") {
			respondError(c, domain.ErrUnauthorized)
			c.Abort()
			return
		}
		claims := &tokenClaims{}
		token, err := jwt.ParseWithClaims(parts[1], claims, func(token *jwt.Token) (any, error) {
			if token.Method != jwt.SigningMethodHS256 {
				return nil, domain.ErrUnauthorized
			}
			return []byte(secret), nil
		})
		if err != nil || token == nil || !token.Valid || claims.Subject == "" {
			respondError(c, domain.ErrUnauthorized)
			c.Abort()
			return
		}
		c.Set(contextUserID, claims.Subject)
		c.Set(contextRole, claims.Role)
		c.Next()
	}
}

func requireAdmin() gin.HandlerFunc {
	return func(c *gin.Context) {
		role, _ := c.Get(contextRole)
		if role != string(domain.RoleAdmin) {
			respondError(c, domain.ErrForbidden)
			c.Abort()
			return
		}
		c.Next()
	}
}

func requireCronSecret(secret string) gin.HandlerFunc {
	return func(c *gin.Context) {
		expected := "Bearer " + secret
		provided := c.GetHeader("Authorization")
		if secret == "" || subtle.ConstantTimeCompare([]byte(provided), []byte(expected)) != 1 {
			respondError(c, domain.ErrUnauthorized)
			c.Abort()
			return
		}
		c.Next()
	}
}

func actorID(c *gin.Context) string {
	value, _ := c.Get(contextUserID)
	id, _ := value.(string)
	return id
}
