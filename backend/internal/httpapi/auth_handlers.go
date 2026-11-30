package httpapi

import (
	"net/http"

	"github.com/gin-gonic/gin"

	"github.com/pustakatetangga/backend/internal/domain"
)

func (a *API) legacyAuth(c *gin.Context) {
	c.JSON(http.StatusGone, gin.H{"error": gin.H{
		"code":    "auth_provider_changed",
		"message": "Gunakan Firebase Authentication untuk masuk atau membuat akun.",
	}})
}

func (a *API) firebaseLogin(c *gin.Context) {
	var body struct {
		IDToken string `json:"id_token" binding:"required"`
		Name    string `json:"name"`
		City    string `json:"city"`
	}
	if err := c.ShouldBindJSON(&body); err != nil {
		respondError(c, domain.ErrInvalid)
		return
	}
	result, err := a.auth.LoginWithFirebase(c.Request.Context(), body.IDToken, body.Name, body.City)
	if err != nil {
		respondError(c, err)
		return
	}
	respond(c, http.StatusOK, result)
}

func (a *API) me(c *gin.Context) {
	user, err := a.auth.Me(c.Request.Context(), actorID(c))
	if err != nil {
		respondError(c, err)
		return
	}
	respond(c, http.StatusOK, user)
}

func (a *API) updateMe(c *gin.Context) {
	var body struct {
		City string `json:"city" binding:"required"`
	}
	if err := c.ShouldBindJSON(&body); err != nil {
		respondError(c, domain.ErrInvalid)
		return
	}
	user, err := a.auth.UpdateCity(c.Request.Context(), actorID(c), body.City)
	if err != nil {
		respondError(c, err)
		return
	}
	respond(c, http.StatusOK, user)
}

func (a *API) publicProfile(c *gin.Context) {
	profile, err := a.auth.PublicProfile(c.Request.Context(), c.Param("id"))
	if err != nil {
		respondError(c, err)
		return
	}
	respond(c, http.StatusOK, profile)
}
