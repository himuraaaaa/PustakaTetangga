package httpapi

import (
	"net/http"

	"strconv"

	"github.com/gin-gonic/gin"

	"github.com/pustakatetangga/backend/internal/domain"
)

func (a *API) joinWaitlist(c *gin.Context) {
	item, err := a.lending.JoinWaitlist(c.Request.Context(), actorID(c), c.Param("id"))
	if err != nil {
		respondError(c, err)
		return
	}
	respond(c, http.StatusCreated, item)
}

func (a *API) leaveWaitlist(c *gin.Context) {
	if err := a.lending.LeaveWaitlist(c.Request.Context(), actorID(c), c.Param("id")); err != nil {
		respondError(c, err)
		return
	}
	c.Status(http.StatusNoContent)
}

func (a *API) waitlist(c *gin.Context) {
	items, err := a.lending.Waitlist(c.Request.Context(), c.Param("id"))
	if err != nil {
		respondError(c, err)
		return
	}
	result := gin.H{"in_waitlist": false, "position": 0, "waiting_count": 0}
	position := 0
	for _, item := range items {
		if item.NotifiedAt != nil {
			continue
		}
		position++
		result["waiting_count"] = position
		if item.UserID == actorID(c) {
			result["in_waitlist"] = true
			result["position"] = position
		}
	}
	respond(c, http.StatusOK, result)
}

func (a *API) notifications(c *gin.Context) {
	unread := false
	if value, exists := c.GetQuery("unread"); exists {
		parsed, err := strconv.ParseBool(value)
		if err != nil {
			respondError(c, domain.ErrInvalid)
			return
		}
		unread = parsed
	}
	items, err := a.lending.Notifications(c.Request.Context(), actorID(c), unread)
	if err != nil {
		respondError(c, err)
		return
	}
	respond(c, http.StatusOK, items)
}

func (a *API) markNotificationRead(c *gin.Context) {
	if err := a.lending.MarkNotificationRead(c.Request.Context(), actorID(c), c.Param("id"), false); err != nil {
		respondError(c, err)
		return
	}
	c.Status(http.StatusNoContent)
}

func (a *API) markAllNotificationsRead(c *gin.Context) {
	if err := a.lending.MarkNotificationRead(c.Request.Context(), actorID(c), "", true); err != nil {
		respondError(c, err)
		return
	}
	c.Status(http.StatusNoContent)
}

func (a *API) reputationEvents(c *gin.Context) {
	items, err := a.lending.ReputationEvents(c.Request.Context(), actorID(c))
	if err != nil {
		respondError(c, err)
		return
	}
	respond(c, http.StatusOK, items)
}
