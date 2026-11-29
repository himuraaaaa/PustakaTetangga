package validation

import (
	"github.com/google/uuid"
)

func ValidID(value string) bool { _, err := uuid.Parse(value); return err == nil }
