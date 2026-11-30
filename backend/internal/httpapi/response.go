package httpapi

import (
	"errors"
	"net/http"

	"github.com/gin-gonic/gin"
	"github.com/pustakatetangga/backend/internal/domain"
)

func respondError(c *gin.Context, err error) {
	status, code, message := http.StatusInternalServerError, "internal_error", "Terjadi kesalahan pada server."
	switch {
	case errors.Is(err, domain.ErrProfileIncomplete):
		status, code, message = http.StatusUnprocessableEntity, "profile_incomplete", "Lengkapi lokasi di pengaturan akun sebelum mengajukan peminjaman."
	case errors.Is(err, domain.ErrReputationTooLow):
		status, code, message = http.StatusForbidden, "reputation_too_low", "Skor kepercayaanmu belum cukup untuk mengajukan pinjaman. Selesaikan transaksi dengan baik untuk memulihkan skor."
	case errors.Is(err, domain.ErrLoanLimit):
		status, code, message = http.StatusConflict, "loan_limit_reached", "Batas pinjaman aktif berdasarkan tier reputasimu sudah tercapai."
	case errors.Is(err, domain.ErrInvalid):
		status, code, message = http.StatusBadRequest, "invalid_request", "Data permintaan tidak valid."
	case errors.Is(err, domain.ErrUnauthorized):
		status, code, message = http.StatusUnauthorized, "unauthorized", "Autentikasi gagal."
	case errors.Is(err, domain.ErrForbidden):
		status, code, message = http.StatusForbidden, "forbidden", "Anda tidak memiliki akses untuk tindakan ini."
	case errors.Is(err, domain.ErrNotFound):
		status, code, message = http.StatusNotFound, "not_found", "Data tidak ditemukan."
	case errors.Is(err, domain.ErrConflict):
		status, code, message = http.StatusConflict, "conflict", "Permintaan bertentangan dengan status data saat ini."
	case errors.Is(err, domain.ErrDuplicateEmail):
		status, code, message = http.StatusConflict, "email_registered", "Email sudah terdaftar."
	case errors.Is(err, domain.ErrUnavailable):
		status, code, message = http.StatusServiceUnavailable, "auth_unavailable", "Autentikasi belum dikonfigurasi pada server."
	}
	if err != nil {
		c.Error(err)
	}
	c.JSON(status, gin.H{"error": gin.H{"code": code, "message": message}})
}

func respond(c *gin.Context, status int, data any) {
	c.JSON(status, gin.H{"data": data})
}
