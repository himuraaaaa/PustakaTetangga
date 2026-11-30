package httpapi

import (
	"net/http"

	"strconv"

	"github.com/gin-gonic/gin"

	"github.com/pustakatetangga/backend/internal/domain"
)

func (a *API) cover(c *gin.Context) {
	body, contentType, size, err := a.catalog.Cover(c.Request.Context(), c.Param("filename"))
	if err != nil {
		respondError(c, err)
		return
	}
	defer body.Close()
	c.Header("Cache-Control", "public, max-age=31536000, s-maxage=31536000, immutable")
	c.Header("X-Content-Type-Options", "nosniff")
	c.DataFromReader(http.StatusOK, size, contentType, body, nil)
}

func (a *API) categories(c *gin.Context) {
	items, err := a.catalog.Categories(c.Request.Context())
	if err != nil {
		respondError(c, err)
		return
	}
	respond(c, http.StatusOK, items)
}

func (a *API) addCategory(c *gin.Context) {
	var body struct {
		Name string `json:"name" binding:"required"`
	}
	if err := c.ShouldBindJSON(&body); err != nil {
		respondError(c, domain.ErrInvalid)
		return
	}
	item, err := a.catalog.AddCategory(c.Request.Context(), body.Name)
	if err != nil {
		respondError(c, err)
		return
	}
	respond(c, http.StatusCreated, item)
}

func (a *API) books(c *gin.Context) {
	page, err := parseQueryInt(c, "page", 1)
	if err != nil {
		respondError(c, domain.ErrInvalid)
		return
	}
	pageSize, err := parseQueryInt(c, "page_size", 20)
	if err != nil {
		respondError(c, domain.ErrInvalid)
		return
	}
	result, err := a.catalog.Books(c.Request.Context(), c.Query("q"), c.Query("category_id"),
		c.Query("availability"), page, pageSize)
	if err != nil {
		respondError(c, err)
		return
	}
	respond(c, http.StatusOK, result)
}

func (a *API) book(c *gin.Context) {
	item, err := a.catalog.Book(c.Request.Context(), c.Param("id"))
	if err != nil {
		respondError(c, err)
		return
	}
	respond(c, http.StatusOK, item)
}

func (a *API) addBook(c *gin.Context) {
	var body domain.Book
	if err := c.ShouldBindJSON(&body); err != nil {
		respondError(c, domain.ErrInvalid)
		return
	}
	item, err := a.catalog.AddBook(c.Request.Context(), body)
	if err != nil {
		respondError(c, err)
		return
	}
	respond(c, http.StatusCreated, item)
}

func (a *API) copies(c *gin.Context) {
	items, err := a.catalog.Copies(c.Request.Context(), c.Query("book_id"), c.Query("owner_id"), c.Query("status"))
	if err != nil {
		respondError(c, err)
		return
	}
	respond(c, http.StatusOK, items)
}

func (a *API) addCopy(c *gin.Context) {
	var body struct {
		BookID     string  `json:"book_id"`
		Title      string  `json:"title"`
		Author     string  `json:"author"`
		CategoryID string  `json:"category_id"`
		ISBN       string  `json:"isbn"`
		Synopsis   string  `json:"synopsis"`
		CoverURL   *string `json:"cover_url"`
		Condition  string  `json:"condition" binding:"required"`
		Notes      string  `json:"notes"`
	}
	if err := c.ShouldBindJSON(&body); err != nil {
		respondError(c, domain.ErrInvalid)
		return
	}
	item, err := a.catalog.AddCopy(c.Request.Context(), actorID(c), body.BookID, body.Title, body.Author,
		body.CategoryID, body.ISBN, body.Synopsis, body.CoverURL, body.Condition, body.Notes)
	if err != nil {
		respondError(c, err)
		return
	}
	respond(c, http.StatusCreated, item)
}

func (a *API) updateCopy(c *gin.Context) {
	var body struct {
		Condition string  `json:"condition"`
		Status    string  `json:"status"`
		Notes     *string `json:"notes"`
	}
	if err := c.ShouldBindJSON(&body); err != nil {
		respondError(c, domain.ErrInvalid)
		return
	}
	notes, hasNotes := "", body.Notes != nil
	if body.Notes != nil {
		notes = *body.Notes
	}
	item, err := a.catalog.UpdateCopy(c.Request.Context(), actorID(c), c.Param("id"),
		body.Condition, body.Status, notes, hasNotes)
	if err != nil {
		respondError(c, err)
		return
	}
	respond(c, http.StatusOK, item)
}

func (a *API) removeCopy(c *gin.Context) {
	if err := a.catalog.RemoveCopy(c.Request.Context(), actorID(c), c.Param("id")); err != nil {
		respondError(c, err)
		return
	}
	c.Status(http.StatusNoContent)
}

func parseQueryInt(c *gin.Context, key string, fallback int) (int, error) {
	value, exists := c.GetQuery(key)
	if !exists {
		return fallback, nil
	}
	parsed, err := strconv.Atoi(value)
	if err != nil {
		return 0, err
	}
	return parsed, nil
}
