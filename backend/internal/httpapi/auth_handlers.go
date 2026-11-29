package httpapi

import (
	"net/http"

	"github.com/gin-gonic/gin"

	"github.com/pustakatetangga/backend/internal/domain"
)

func (a *API) register(c *gin.Context) {
	var body struct {
		Name     string `json:"name" binding:"required"`
		Email    string `json:"email" binding:"required"`
		Password string `json:"password" binding:"required"`
		City     string `json:"city"`
	}
	if err := c.ShouldBindJSON(&body); err != nil {
		respondError(c, domain.ErrInvalid)
		return
	}
	result, err := a.auth.Register(c.Request.Context(), body.Name, body.Email, body.Password, body.City)
	if err != nil {
		respondError(c, err)
		return
	}
	respond(c, http.StatusCreated, result)
}

func (a *API) login(c *gin.Context) {
	var body struct {
		Email    string `json:"email" binding:"required"`
		Password string `json:"password" binding:"required"`
	}
	if err := c.ShouldBindJSON(&body); err != nil {
		respondError(c, domain.ErrInvalid)
		return
	}
	result, err := a.auth.Login(c.Request.Context(), body.Email, body.Password)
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

func (a *API) publicProfile(c *gin.Context) {
	profile, err := a.auth.PublicProfile(c.Request.Context(), c.Param("id"))
	if err != nil {
		respondError(c, err)
		return
	}
	respond(c, http.StatusOK, profile)
}
