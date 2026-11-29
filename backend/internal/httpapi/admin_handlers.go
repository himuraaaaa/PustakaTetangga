package httpapi

import (
	"net/http"

	"github.com/gin-gonic/gin"
)

func (a *API) adminSummary(c *gin.Context) {
	result, err := a.catalog.AdminSummary(c.Request.Context())
	if err != nil {
		respondError(c, err)
		return
	}
	respond(c, http.StatusOK, result)
}

func (a *API) adminLoans(c *gin.Context) {
	items, err := a.lending.AdminLoans(c.Request.Context())
	if err != nil {
		respondError(c, err)
		return
	}
	respond(c, http.StatusOK, items)
}

func (a *API) runOverdue(c *gin.Context) {
	result, err := a.lending.RunOverdue(c.Request.Context())
	if err != nil {
		respondError(c, err)
		return
	}
	respond(c, http.StatusOK, result)
}
