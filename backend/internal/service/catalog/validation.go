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
	_, _, ok := DecodeCoverDataURL(value)
	return ok
}

// DecodeCoverDataURL decodes supported base64 image data URLs.
func DecodeCoverDataURL(value string) (string, []byte, bool) {
	header, encoded, found := strings.Cut(value, ",")
	if !found || (header != "data:image/jpeg;base64" && header != "data:image/png;base64" &&
		header != "data:image/webp;base64" && header != "data:image/gif;base64") {
		return "", nil, false
	}
	image, err := base64.StdEncoding.Strict().DecodeString(encoded)
	if err != nil || len(image) == 0 || len(image) > 4<<20 {
		return "", nil, false
	}
	contentType := strings.TrimSuffix(strings.TrimPrefix(header, "data:"), ";base64")
	return contentType, image, true
}
