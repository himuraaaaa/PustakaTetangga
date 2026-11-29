package httpapi

import (
	"container/list"
	"net/http"
	"strconv"
	"sync"
	"time"

	"github.com/gin-gonic/gin"
)

const maxTrackedRateLimitIPs = 4096

type rateLimitWindow struct {
	hits     int
	resetAt  time.Time
	lruEntry *list.Element
}

type ipRateLimiter struct {
	mu      sync.Mutex
	limit   int
	window  time.Duration
	now     func() time.Time
	clients map[string]*rateLimitWindow
	lru     list.List
	maxIPs  int
}

func newIPRateLimiter(limit int, window time.Duration) *ipRateLimiter {
	return &ipRateLimiter{
		limit: limit, window: window, now: time.Now,
		clients: make(map[string]*rateLimitWindow), maxIPs: maxTrackedRateLimitIPs,
	}
}

func (limiter *ipRateLimiter) middleware() gin.HandlerFunc {
	return func(c *gin.Context) {
		allowed, retryAfter := limiter.allow(c.RemoteIP())
		if !allowed {
			seconds := int64((retryAfter + time.Second - 1) / time.Second)
			if seconds < 1 {
				seconds = 1
			}
			c.Header("Retry-After", strconv.FormatInt(seconds, 10))
			c.AbortWithStatusJSON(http.StatusTooManyRequests, gin.H{
				"error": gin.H{
					"code":    "rate_limited",
					"message": "Terlalu banyak percobaan. Coba lagi nanti.",
				},
			})
			return
		}
		c.Next()
	}
}

func (limiter *ipRateLimiter) allow(ip string) (bool, time.Duration) {
	now := limiter.now()
	limiter.mu.Lock()
	defer limiter.mu.Unlock()

	window := limiter.clients[ip]
	if window == nil {
		if len(limiter.clients) >= limiter.maxIPs {
			limiter.evictLeastRecentlyUsed()
		}
		window = &rateLimitWindow{
			resetAt:  now.Add(limiter.window),
			lruEntry: limiter.lru.PushFront(ip),
		}
		limiter.clients[ip] = window
	} else {
		limiter.lru.MoveToFront(window.lruEntry)
		if !now.Before(window.resetAt) {
			window.hits = 0
			window.resetAt = now.Add(limiter.window)
		}
	}

	if window.hits >= limiter.limit {
		return false, window.resetAt.Sub(now)
	}
	window.hits++
	return true, 0
}

func (limiter *ipRateLimiter) evictLeastRecentlyUsed() {
	oldest := limiter.lru.Back()
	if oldest == nil {
		return
	}
	delete(limiter.clients, oldest.Value.(string))
	limiter.lru.Remove(oldest)
}
