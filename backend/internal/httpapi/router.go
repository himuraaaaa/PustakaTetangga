package httpapi

import (
	"time"

	"github.com/gin-gonic/gin"
	"github.com/pustakatetangga/backend/internal/config"
	"github.com/pustakatetangga/backend/internal/service/auth"
	"github.com/pustakatetangga/backend/internal/service/catalog"
	"github.com/pustakatetangga/backend/internal/service/lending"
)

type API struct {
	auth    *auth.AuthService
	catalog *catalog.CatalogService
	lending *lending.LendingService
	cfg     config.Config
}

func NewRouter(cfg config.Config, authService *auth.AuthService, catalogService *catalog.CatalogService, lendingService *lending.LendingService) *gin.Engine {
	api := &API{auth: authService, catalog: catalogService, lending: lendingService, cfg: cfg}
	if cfg.Environment == "production" {
		gin.SetMode(gin.ReleaseMode)
	}
	router := gin.New()
	router.Use(requestLogger(), gin.Recovery(), cors(cfg), limitRequestBody())
	router.GET("/health", func(c *gin.Context) {
		c.JSON(200, gin.H{"status": "ok"})
	})
	v1 := router.Group("/api/v1")
	api.registerPublicRoutes(v1)
	v1.GET("/internal/cron/overdue", requireCronSecret(cfg.CronSecret), api.runOverdue)
	protected := v1.Group("")
	protected.Use(authenticate(cfg.JWTSecret))
	api.registerProtectedRoutes(protected)
	return router
}

func (a *API) registerPublicRoutes(v1 *gin.RouterGroup) {
	auth := v1.Group("/auth")
	auth.POST("/register", a.legacyAuth)
	auth.POST("/login", a.legacyAuth)
	auth.POST("/firebase", newIPRateLimiter(10, time.Minute).middleware(), a.firebaseLogin)
	v1.GET("/categories", a.categories)
	v1.GET("/covers/:filename", a.cover)
	v1.GET("/books", a.books)
	v1.GET("/books/:id", a.book)
	v1.GET("/copies", a.copies)
	v1.GET("/users/:id", a.publicProfile)
}

func (a *API) registerProtectedRoutes(v1 *gin.RouterGroup) {
	v1.GET("/auth/me", a.me)
	v1.PATCH("/auth/me", a.updateMe)
	v1.POST("/copies", a.addCopy)
	v1.PATCH("/copies/:id", a.updateCopy)
	v1.DELETE("/copies/:id", a.removeCopy)
	v1.GET("/copies/:id/waitlist", a.waitlist)
	v1.POST("/copies/:id/waitlist", a.joinWaitlist)
	v1.DELETE("/copies/:id/waitlist", a.leaveWaitlist)
	v1.GET("/loans", a.loans)
	v1.POST("/loans", a.requestLoan)
	v1.GET("/loans/:id", a.loan)
	v1.POST("/loans/:id/approve", a.approveLoan)
	v1.POST("/loans/:id/reject", a.rejectLoan)
	v1.POST("/loans/:id/cancel", a.cancelLoan)
	v1.POST("/loans/:id/handover/confirm", a.confirmHandover)
	v1.POST("/loans/:id/extension", a.requestExtension)
	v1.POST("/loans/:id/extension/resolve", a.resolveExtension)
	v1.POST("/loans/:id/return", a.returnLoan)
	v1.POST("/loans/:id/rating", a.rateLoan)
	v1.GET("/notifications", a.notifications)
	v1.PATCH("/notifications/:id/read", a.markNotificationRead)
	v1.POST("/notifications/read-all", a.markAllNotificationsRead)
	v1.GET("/me/reputation/events", a.reputationEvents)
	admin := v1.Group("/admin")
	admin.Use(requireAdmin())
	admin.POST("/categories", a.addCategory)
	admin.POST("/books", a.addBook)
	admin.GET("/loans", a.adminLoans)
	admin.GET("/summary", a.adminSummary)
	admin.POST("/jobs/overdue", a.runOverdue)
}
