package catalog

import "testing"

func TestValidCoverURL(t *testing.T) {
	tests := []struct {
		value string
		valid bool
	}{
		{value: "https://cdn.example.test/book.jpg", valid: true},
		{value: "data:image/png;base64,aGVsbG8=", valid: true},
		{value: "javascript:alert(1)", valid: false},
		{value: "data:text/html;base64,aGVsbG8=", valid: false},
		{value: "", valid: false},
	}
	for _, test := range tests {
		if got := validCoverURL(test.value); got != test.valid {
			t.Errorf("validCoverURL(%q) = %t, want %t", test.value, got, test.valid)
		}
	}
}
