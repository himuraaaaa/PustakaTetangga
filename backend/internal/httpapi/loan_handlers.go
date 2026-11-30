package httpapi

import (
	"context"

	"net/http"

	"github.com/gin-gonic/gin"

	"github.com/pustakatetangga/backend/internal/domain"
)

func (a *API) loans(c *gin.Context) {
	items, err := a.lending.Loans(c.Request.Context(), actorID(c), c.Query("status"))
	if err != nil {
		respondError(c, err)
		return
	}
	respond(c, http.StatusOK, items)
}

func (a *API) requestLoan(c *gin.Context) {
	var body struct {
		CopyID       string `json:"copy_id" binding:"required"`
		DurationDays int    `json:"duration_days"`
	}
	if err := c.ShouldBindJSON(&body); err != nil {
		respondError(c, domain.ErrInvalid)
		return
	}
	item, err := a.lending.RequestLoan(c.Request.Context(), actorID(c), body.CopyID, body.DurationDays)
	if err != nil {
		respondError(c, err)
		return
	}
	respond(c, http.StatusCreated, item)
}

func (a *API) loan(c *gin.Context) {
	item, events, err := a.lending.Loan(c.Request.Context(), actorID(c), c.Param("id"))
	if err != nil {
		respondError(c, err)
		return
	}
	respond(c, http.StatusOK, gin.H{"loan": item, "events": events})
}

func (a *API) approveLoan(c *gin.Context) {
	a.loanAction(c, a.lending.ApproveLoan)
}

func (a *API) cancelLoan(c *gin.Context) {
	a.loanAction(c, a.lending.CancelLoan)
}

func (a *API) confirmHandover(c *gin.Context) {
	a.loanAction(c, a.lending.ConfirmHandover)
}

func (a *API) requestExtension(c *gin.Context) {
	a.loanAction(c, a.lending.RequestExtension)
}

func (a *API) returnLoan(c *gin.Context) {
	a.loanAction(c, a.lending.ReturnLoan)
}

func (a *API) rateLoan(c *gin.Context) {
	var body struct {
		Score int `json:"score" binding:"required"`
	}
	if err := c.ShouldBindJSON(&body); err != nil {
		respondError(c, domain.ErrInvalid)
		return
	}
	item, err := a.lending.RateLoan(c.Request.Context(), actorID(c), c.Param("id"), body.Score)
	if err != nil {
		respondError(c, err)
		return
	}
	respond(c, http.StatusOK, item)
}

type loanActionFunc func(ctx context.Context, actorID, loanID string) (domain.Loan, error)

func (a *API) rejectLoan(c *gin.Context) {
	var body struct {
		Reason string `json:"reason" binding:"required"`
	}
	if err := c.ShouldBindJSON(&body); err != nil {
		respondError(c, domain.ErrInvalid)
		return
	}
	item, err := a.lending.RejectLoan(c.Request.Context(), actorID(c), c.Param("id"), body.Reason)
	if err != nil {
		respondError(c, err)
		return
	}
	respond(c, http.StatusOK, item)
}

func (a *API) resolveExtension(c *gin.Context) {
	var body struct {
		Approve *bool `json:"approve"`
	}
	if err := c.ShouldBindJSON(&body); err != nil || body.Approve == nil {
		respondError(c, domain.ErrInvalid)
		return
	}
	item, err := a.lending.ResolveExtension(c.Request.Context(), actorID(c), c.Param("id"), *body.Approve)
	if err != nil {
		respondError(c, err)
		return
	}
	respond(c, http.StatusOK, item)
}

func (a *API) loanAction(c *gin.Context, action loanActionFunc) {
	item, err := action(c.Request.Context(), actorID(c), c.Param("id"))
	if err != nil {
		respondError(c, err)
		return
	}
	respond(c, http.StatusOK, item)
}
