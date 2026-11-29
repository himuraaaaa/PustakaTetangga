package catalog

import (
	"encoding/base64"

	"net/url"

	"strings"
)

func validCondition(value string) bool {
	return value == "Baru" || value == "Baik" || value == "Cukup"
}

func validCoverURL(value string) bool {
	if value == "" {
		return false
	}
	parsed, err := url.ParseRequestURI(value)
	if err == nil && (parsed.Scheme == "https" || parsed.Scheme == "http") && parsed.Host != "" {
		return true
	}
	header, encoded, found := strings.Cut(value, ",")
	if !found || (header != "data:image/jpeg;base64" && header != "data:image/png;base64" &&
		header != "data:image/webp;base64" && header != "data:image/gif;base64") {
		return false
	}
	image, err := base64.StdEncoding.Strict().DecodeString(encoded)
	return err == nil && len(image) > 0 && len(image) <= 4<<20
}
