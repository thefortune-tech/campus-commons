package main

import (
	"crypto/hmac"
	"crypto/sha256"
	"encoding/base64"
	"encoding/hex"
	"net/http/httptest"
	"strings"
	"testing"
)

func TestTokenRoundTripAndTamperRejection(t *testing.T) {
	app := &server{config: config{jwtSecret: []byte(strings.Repeat("s", 40))}}
	user := authenticatedUser{
		ID:           "user-123",
		Email:        "student@example.edu",
		Role:         "USER",
		TokenVersion: 4,
	}

	token, err := app.issueToken(user)
	if err != nil {
		t.Fatalf("issue token: %v", err)
	}
	claims, err := app.parseToken(token)
	if err != nil {
		t.Fatalf("parse token: %v", err)
	}
	if claims.Subject != user.ID || claims.Email != user.Email || claims.Role != user.Role || claims.TokenVersion != user.TokenVersion {
		t.Fatalf("unexpected claims: %+v", claims)
	}
	parts := strings.Split(token, ".")
	mac := hmac.New(sha256.New, app.config.jwtSecret)
	_, _ = mac.Write([]byte(parts[0] + "." + parts[1]))
	if want := base64.RawURLEncoding.EncodeToString(mac.Sum(nil)); parts[2] != want {
		t.Fatal("token signature is not compatible with HS256 JWT format")
	}

	altered := "a" + token[1:]
	if token[0] == 'a' {
		altered = "e" + token[1:]
	}
	if _, err := app.parseToken(altered); err == nil {
		t.Fatal("expected altered token to be rejected")
	}
}

func TestVerificationCodeFormat(t *testing.T) {
	for range 20 {
		code, err := verificationCode()
		if err != nil {
			t.Fatalf("create verification code: %v", err)
		}
		if len(code) != 6 {
			t.Fatalf("expected six digits, got %q", code)
		}
		for _, character := range code {
			if character < '0' || character > '9' {
				t.Fatalf("expected numeric code, got %q", code)
			}
		}
	}
}

func TestVerificationCodeHashMatchesExistingAPI(t *testing.T) {
	secret := strings.Repeat("shared-secret-", 3)
	app := &server{config: config{jwtSecret: []byte(secret)}}
	mac := hmac.New(sha256.New, []byte(secret))
	_, _ = mac.Write([]byte("user-123:123456"))
	want := hex.EncodeToString(mac.Sum(nil))

	if got := app.hashVerificationCode("user-123", "123456"); got != want {
		t.Fatalf("hashVerificationCode() = %q, want %q", got, want)
	}
}

func TestValidEmail(t *testing.T) {
	for _, test := range []struct {
		email string
		valid bool
	}{
		{"student@example.edu", true},
		{"student+club@campus.example", true},
		{"not-an-email", false},
		{"Student Name <student@example.edu>", false},
		{"student@localhost", false},
	} {
		if got := validEmail(test.email); got != test.valid {
			t.Errorf("validEmail(%q) = %v, want %v", test.email, got, test.valid)
		}
	}
}

func TestDecodeJSONRejectsUnknownAndTrailingFields(t *testing.T) {
	for _, body := range []string{
		`{"email":"student@example.edu","extra":true}`,
		`{"email":"student@example.edu"} {}`,
	} {
		request := httptest.NewRequest("POST", "/", strings.NewReader(body))
		response := httptest.NewRecorder()
		var payload struct {
			Email string `json:"email"`
		}
		if decodeJSON(response, request, &payload) {
			t.Errorf("decodeJSON accepted invalid request body %q", body)
		}
		if response.Code != 400 {
			t.Errorf("decodeJSON status = %d, want 400", response.Code)
		}
	}
}
