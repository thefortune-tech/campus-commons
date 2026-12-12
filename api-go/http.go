package main

import (
	"context"
	"database/sql"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"strings"
	"sync"
	"time"
)

type contextKey string

const userContextKey contextKey = "authenticatedUser"

type authenticatedUser struct {
	ID           string `json:"id"`
	FullName     string `json:"fullName"`
	Email        string `json:"email"`
	Role         string `json:"role"`
	TokenVersion int    `json:"tokenVersion"`
}

func (s *server) routes() http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("GET /api/v1/health", s.health)

	mux.HandleFunc("POST /api/v1/auth/register", s.register)
	mux.HandleFunc("POST /api/v1/auth/verify-email", s.verifyEmail)
	mux.HandleFunc("POST /api/v1/auth/resend-code", s.resendCode)
	mux.HandleFunc("POST /api/v1/auth/login", s.login)
	mux.Handle("GET /api/v1/auth/me", s.requireAuth(http.HandlerFunc(s.me)))
	mux.Handle("POST /api/v1/auth/logout", s.requireAuth(http.HandlerFunc(s.logout)))
	mux.Handle("DELETE /api/v1/auth/account", s.requireAuth(http.HandlerFunc(s.deleteAccount)))

	mux.HandleFunc("GET /api/v1/resources", s.listResources)
	mux.HandleFunc("GET /api/v1/resources/categories", s.listCategories)
	mux.Handle("GET /api/v1/resources/my-listings", s.requireAuth(http.HandlerFunc(s.myListings)))
	mux.HandleFunc("GET /api/v1/resources/{id}", s.getResource)
	mux.Handle("POST /api/v1/resources", s.requireAuth(http.HandlerFunc(s.createResource)))
	mux.Handle("PATCH /api/v1/resources/{id}/status", s.requireAuth(http.HandlerFunc(s.updateResourceStatus)))

	mux.Handle("POST /api/v1/reservations/{resourceId}", s.requireAuth(http.HandlerFunc(s.createReservation)))
	mux.Handle("GET /api/v1/reservations/my-requests", s.requireAuth(http.HandlerFunc(s.myReservations)))
	mux.Handle("GET /api/v1/reservations/for-my-resources", s.requireAuth(http.HandlerFunc(s.ownerReservations)))
	mux.Handle("PATCH /api/v1/reservations/{id}/approve", s.requireAuth(http.HandlerFunc(s.approveReservation)))
	mux.Handle("PATCH /api/v1/reservations/{id}/reject", s.requireAuth(http.HandlerFunc(s.rejectReservation)))
	mux.Handle("PATCH /api/v1/reservations/{id}/cancel", s.requireAuth(http.HandlerFunc(s.cancelReservation)))

	return s.authRateLimit(s.cors(mux))
}

type authWindow struct {
	count   int
	resetAt time.Time
}

func (s *server) authRateLimit(next http.Handler) http.Handler {
	windows := make(map[string]authWindow)
	var mu sync.Mutex
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Method != http.MethodPost ||
			(!strings.HasPrefix(r.URL.Path, "/api/v1/auth/login") &&
				!strings.HasPrefix(r.URL.Path, "/api/v1/auth/forgot-password") &&
				!strings.HasPrefix(r.URL.Path, "/api/v1/auth/reset-password") &&
				!strings.HasPrefix(r.URL.Path, "/api/v1/auth/resend-code") &&
				!strings.HasPrefix(r.URL.Path, "/api/v1/auth/verify-email")) {
			next.ServeHTTP(w, r)
			return
		}
		key := r.RemoteAddr + ":" + r.URL.Path
		now := time.Now()
		mu.Lock()
		window, ok := windows[key]
		if !ok || !now.Before(window.resetAt) {
			window = authWindow{count: 1, resetAt: now.Add(time.Minute)}
		} else {
			window.count++
		}
		windows[key] = window
		blocked := window.count > 20
		mu.Unlock()
		if blocked {
			w.Header().Set("Retry-After", "60")
			writeError(w, http.StatusTooManyRequests, "Too many authentication attempts.")
			return
		}
		next.ServeHTTP(w, r)
	})
}

func (s *server) cors(next http.Handler) http.Handler {
	allowed := make(map[string]struct{}, len(s.config.frontendURL))
	for _, origin := range s.config.frontendURL {
		if origin = strings.TrimSpace(origin); origin != "" {
			allowed[origin] = struct{}{}
		}
	}

	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		origin := r.Header.Get("Origin")
		if _, ok := allowed[origin]; ok {
			w.Header().Set("Access-Control-Allow-Origin", origin)
			w.Header().Set("Vary", "Origin")
			w.Header().Set("Access-Control-Allow-Headers", "Authorization, Content-Type")
			w.Header().Set("Access-Control-Allow-Methods", "GET, POST, PATCH, OPTIONS")
			w.Header().Set("Access-Control-Allow-Credentials", "true")
		}
		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}
		next.ServeHTTP(w, r)
	})
}

func (s *server) health(w http.ResponseWriter, r *http.Request) {
	ctx, cancel := context.WithTimeout(r.Context(), 3*time.Second)
	defer cancel()
	if err := s.db.PingContext(ctx); err != nil {
		writeError(w, http.StatusServiceUnavailable, "Database unavailable.")
		return
	}
	writeJSON(w, http.StatusOK, map[string]string{"status": "ok"})
}

func (s *server) requireAuth(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		token := ""
		header := strings.Fields(r.Header.Get("Authorization"))
		if len(header) == 2 && strings.EqualFold(header[0], "Bearer") {
			token = header[1]
		} else if cookie, err := r.Cookie("campus_access"); err == nil {
			token = cookie.Value
		}
		if token == "" {
			writeError(w, http.StatusUnauthorized, "Authentication required.")
			return
		}

		claims, err := s.parseToken(token)
		if err != nil {
			writeError(w, http.StatusUnauthorized, "Invalid or expired access token.")
			return
		}

		var user authenticatedUser
		var status string
		err = s.db.QueryRowContext(r.Context(),
			`SELECT "id", "fullName", "email", "role", "tokenVersion", "status"
			 FROM "User" WHERE "id" = $1`, claims.Subject,
		).Scan(&user.ID, &user.FullName, &user.Email, &user.Role, &user.TokenVersion, &status)
		if err != nil && !errors.Is(err, sql.ErrNoRows) {
			databaseError(w, err)
			return
		}
		if errors.Is(err, sql.ErrNoRows) || status != "ACTIVE" || user.TokenVersion != claims.TokenVersion {
			writeError(w, http.StatusUnauthorized, "Your session is no longer valid.")
			return
		}

		next.ServeHTTP(w, r.WithContext(context.WithValue(r.Context(), userContextKey, user)))
	})
}

func userFromRequest(r *http.Request) authenticatedUser {
	return r.Context().Value(userContextKey).(authenticatedUser)
}

func decodeJSON(w http.ResponseWriter, r *http.Request, destination any) bool {
	r.Body = http.MaxBytesReader(w, r.Body, 1<<20)
	decoder := json.NewDecoder(r.Body)
	decoder.DisallowUnknownFields()
	if err := decoder.Decode(destination); err != nil {
		writeError(w, http.StatusBadRequest, "Request body must be valid JSON.")
		return false
	}
	if err := decoder.Decode(&struct{}{}); !errors.Is(err, io.EOF) {
		writeError(w, http.StatusBadRequest, "Request body must contain a single JSON value.")
		return false
	}
	return true
}

func writeJSON(w http.ResponseWriter, status int, value any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(status)
	if err := json.NewEncoder(w).Encode(value); err != nil {
		fmt.Printf("encode JSON response: %v\n", err)
	}
}

func writeError(w http.ResponseWriter, status int, message string) {
	writeJSON(w, status, map[string]any{
		"statusCode": status,
		"message":    message,
		"error":      http.StatusText(status),
	})
}

func databaseError(w http.ResponseWriter, err error) {
	if errors.Is(err, context.Canceled) {
		return
	}
	fmt.Printf("database request failed: %v\n", err)
	writeError(w, http.StatusInternalServerError, "The request could not be completed.")
}
