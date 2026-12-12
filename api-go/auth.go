package main

import (
	"crypto/rand"
	"crypto/subtle"
	"database/sql"
	"encoding/hex"
	"errors"
	"fmt"
	"math/big"
	"net/http"
	"net/mail"
	"strings"
	"time"

	"golang.org/x/crypto/bcrypt"
)

type registerRequest struct {
	FullName string `json:"fullName"`
	Email    string `json:"email"`
	Password string `json:"password"`
}

type loginRequest struct {
	Email    string `json:"email"`
	Password string `json:"password"`
}

type verifyEmailRequest struct {
	Email string `json:"email"`
	Code  string `json:"code"`
}

type emailRequest struct {
	Email string `json:"email"`
}

func (s *server) register(w http.ResponseWriter, r *http.Request) {
	var body registerRequest
	if !decodeJSON(w, r, &body) {
		return
	}
	body.FullName = strings.TrimSpace(body.FullName)
	body.Email = strings.ToLower(strings.TrimSpace(body.Email))
	if len([]rune(body.FullName)) < 2 || len([]rune(body.FullName)) > 100 ||
		!validEmail(body.Email) || len(body.Password) < 8 || len(body.Password) > 72 {
		writeError(w, http.StatusBadRequest, "Provide a name (2-100 characters), valid email, and password (8-72 characters).")
		return
	}

	passwordHash, err := bcrypt.GenerateFromPassword([]byte(body.Password), 12)
	if err != nil {
		databaseError(w, err)
		return
	}
	userID, err := newID()
	if err != nil {
		databaseError(w, err)
		return
	}
	code, err := verificationCode()
	if err != nil {
		databaseError(w, err)
		return
	}
	codeID, err := newID()
	if err != nil {
		databaseError(w, err)
		return
	}

	tx, err := s.db.BeginTx(r.Context(), nil)
	if err != nil {
		databaseError(w, err)
		return
	}
	defer tx.Rollback()

	_, err = tx.ExecContext(r.Context(),
		`INSERT INTO "User" ("id", "fullName", "email", "passwordHash", "status", "updatedAt")
		 VALUES ($1, $2, $3, $4, 'PENDING_VERIFICATION', NOW())`,
		userID, body.FullName, body.Email, string(passwordHash),
	)
	if err != nil {
		if isUniqueViolation(err) {
			writeJSON(w, http.StatusCreated, map[string]any{
				"success": true,
				"message": "If this email is eligible, account verification instructions have been sent.",
			})
			return
		}
		databaseError(w, err)
		return
	}

	_, err = tx.ExecContext(r.Context(),
		`INSERT INTO "EmailVerificationCode" ("id", "codeHash", "expiresAt", "userId")
		 VALUES ($1, $2, $3, $4)`,
		codeID, s.hashVerificationCode(userID, code), time.Now().Add(10*time.Minute), userID,
	)
	if err != nil {
		databaseError(w, err)
		return
	}
	if err := tx.Commit(); err != nil {
		databaseError(w, err)
		return
	}

	if err := s.sendVerificationEmail(body.Email, code); err != nil {
		fmt.Printf("verification email delivery failed for %s: %v\n", body.Email, err)
		writeError(w, http.StatusServiceUnavailable, "Account created, but the verification email could not be sent. Please request a new code.")
		return
	}
	writeJSON(w, http.StatusCreated, map[string]any{
		"success": true,
		"message": "Account created. Check your email for the verification code.",
	})
}

func (s *server) verifyEmail(w http.ResponseWriter, r *http.Request) {
	var body verifyEmailRequest
	if !decodeJSON(w, r, &body) {
		return
	}
	body.Email = strings.ToLower(strings.TrimSpace(body.Email))
	body.Code = strings.TrimSpace(body.Code)
	if !validEmail(body.Email) || len(body.Code) != 6 {
		writeError(w, http.StatusBadRequest, "Provide a valid email address and six-digit verification code.")
		return
	}

	tx, err := s.db.BeginTx(r.Context(), nil)
	if err != nil {
		databaseError(w, err)
		return
	}
	defer tx.Rollback()

	var userID, status string
	if err := tx.QueryRowContext(r.Context(),
		`SELECT "id", "status" FROM "User" WHERE "email" = $1 FOR UPDATE`, body.Email,
	).Scan(&userID, &status); err != nil {
		if !errors.Is(err, sql.ErrNoRows) {
			databaseError(w, err)
			return
		}
		writeError(w, http.StatusUnauthorized, "Invalid or expired verification code.")
		return
	}
	if status == "ACTIVE" {
		writeJSON(w, http.StatusOK, map[string]any{"success": true, "message": "Email is already verified."})
		return
	}
	if status != "PENDING_VERIFICATION" {
		writeError(w, http.StatusForbidden, "This account cannot be verified.")
		return
	}

	var recordID, storedHash string
	var expiresAt time.Time
	var attempts int
	err = tx.QueryRowContext(r.Context(),
		`SELECT "id", "codeHash", "expiresAt", "attempts"
		 FROM "EmailVerificationCode"
		 WHERE "userId" = $1 AND "consumedAt" IS NULL
		 ORDER BY "createdAt" DESC LIMIT 1 FOR UPDATE`,
		userID,
	).Scan(&recordID, &storedHash, &expiresAt, &attempts)
	if err != nil && !errors.Is(err, sql.ErrNoRows) {
		databaseError(w, err)
		return
	}
	if errors.Is(err, sql.ErrNoRows) || attempts >= 5 || !expiresAt.After(time.Now()) {
		writeError(w, http.StatusUnauthorized, "Invalid or expired verification code.")
		return
	}

	providedHash := s.hashVerificationCode(userID, body.Code)
	if subtle.ConstantTimeCompare([]byte(storedHash), []byte(providedHash)) != 1 {
		attempts++
		_, updateErr := tx.ExecContext(r.Context(),
			`UPDATE "EmailVerificationCode"
			 SET "attempts" = $1, "consumedAt" = CASE WHEN $1 >= 5 THEN NOW() ELSE "consumedAt" END
			 WHERE "id" = $2`,
			attempts, recordID,
		)
		if updateErr != nil {
			databaseError(w, updateErr)
			return
		}
		if err := tx.Commit(); err != nil {
			databaseError(w, err)
			return
		}
		writeError(w, http.StatusUnauthorized, "Invalid or expired verification code.")
		return
	}

	if _, err := tx.ExecContext(r.Context(),
		`UPDATE "EmailVerificationCode" SET "consumedAt" = NOW() WHERE "id" = $1`, recordID,
	); err != nil {
		databaseError(w, err)
		return
	}
	if _, err := tx.ExecContext(r.Context(),
		`UPDATE "User" SET "status" = 'ACTIVE', "emailVerifiedAt" = NOW(), "updatedAt" = NOW() WHERE "id" = $1`, userID,
	); err != nil {
		databaseError(w, err)
		return
	}
	if err := tx.Commit(); err != nil {
		databaseError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"success": true, "message": "Email verified successfully. You can now log in."})
}

func (s *server) resendCode(w http.ResponseWriter, r *http.Request) {
	var body emailRequest
	if !decodeJSON(w, r, &body) {
		return
	}
	body.Email = strings.ToLower(strings.TrimSpace(body.Email))
	if !validEmail(body.Email) {
		writeError(w, http.StatusBadRequest, "Provide a valid email address.")
		return
	}

	var userID, status string
	err := s.db.QueryRowContext(r.Context(),
		`SELECT "id", "status" FROM "User" WHERE "email" = $1`, body.Email,
	).Scan(&userID, &status)
	if err != nil && !errors.Is(err, sql.ErrNoRows) {
		databaseError(w, err)
		return
	}
	if err == nil && status == "PENDING_VERIFICATION" {
		code, codeErr := verificationCode()
		if codeErr != nil {
			databaseError(w, codeErr)
			return
		}
		tx, txErr := s.db.BeginTx(r.Context(), nil)
		if txErr != nil {
			databaseError(w, txErr)
			return
		}
		_, txErr = tx.ExecContext(r.Context(),
			`UPDATE "EmailVerificationCode" SET "consumedAt" = NOW()
			 WHERE "userId" = $1 AND "consumedAt" IS NULL`, userID)
		if txErr == nil {
			var codeID string
			codeID, txErr = newID()
			if txErr != nil {
				tx.Rollback()
				databaseError(w, txErr)
				return
			}
			_, txErr = tx.ExecContext(r.Context(),
				`INSERT INTO "EmailVerificationCode" ("id", "codeHash", "expiresAt", "userId")
				 VALUES ($1, $2, $3, $4)`,
				codeID, s.hashVerificationCode(userID, code), time.Now().Add(10*time.Minute), userID)
		}
		if txErr != nil {
			tx.Rollback()
			databaseError(w, txErr)
			return
		}
		if txErr = tx.Commit(); txErr != nil {
			databaseError(w, txErr)
			return
		}
		if err := s.sendVerificationEmail(body.Email, code); err != nil {
			fmt.Printf("verification email delivery failed for %s: %v\n", body.Email, err)
			writeError(w, http.StatusServiceUnavailable, "The verification email could not be sent. Please try again later.")
			return
		}
	}
	writeJSON(w, http.StatusOK, map[string]any{
		"success": true,
		"message": "If the account needs verification, a new code has been sent.",
	})
}

func (s *server) login(w http.ResponseWriter, r *http.Request) {
	var body loginRequest
	if !decodeJSON(w, r, &body) {
		return
	}
	body.Email = strings.ToLower(strings.TrimSpace(body.Email))
	if !validEmail(body.Email) || len(body.Password) < 8 || len(body.Password) > 72 {
		writeError(w, http.StatusBadRequest, "Provide a valid email and password.")
		return
	}

	var user authenticatedUser
	var passwordHash, status string
	err := s.db.QueryRowContext(r.Context(),
		`SELECT "id", "fullName", "email", "role", "tokenVersion", "passwordHash", "status"
		 FROM "User" WHERE "email" = $1`, body.Email,
	).Scan(&user.ID, &user.FullName, &user.Email, &user.Role, &user.TokenVersion, &passwordHash, &status)
	if err != nil && !errors.Is(err, sql.ErrNoRows) {
		databaseError(w, err)
		return
	}
	if errors.Is(err, sql.ErrNoRows) || bcrypt.CompareHashAndPassword([]byte(passwordHash), []byte(body.Password)) != nil {
		writeError(w, http.StatusUnauthorized, "Invalid email or password.")
		return
	}
	if status != "ACTIVE" {
		writeError(w, http.StatusForbidden, "Please verify your email before logging in.")
		return
	}

	token, err := s.issueToken(user)
	if err != nil {
		databaseError(w, err)
		return
	}
	http.SetCookie(w, &http.Cookie{
		Name:     "campus_access",
		Value:    token,
		Path:     "/",
		MaxAge:   3600,
		HttpOnly: true,
		Secure:   r.TLS != nil,
		SameSite: http.SameSiteLaxMode,
	})
	writeJSON(w, http.StatusOK, map[string]any{
		"success":     true,
		"accessToken": token,
		"user": map[string]any{
			"id":       user.ID,
			"fullName": user.FullName,
			"email":    user.Email,
			"role":     user.Role,
		},
	})
}

func (s *server) me(w http.ResponseWriter, r *http.Request) {
	user := userFromRequest(r)
	writeJSON(w, http.StatusOK, map[string]any{
		"success": true,
		"user": map[string]any{
			"userId":   user.ID,
			"fullName": user.FullName,
			"email":    user.Email,
			"role":     user.Role,
		},
	})
}

func (s *server) logout(w http.ResponseWriter, r *http.Request) {
	user := userFromRequest(r)
	if _, err := s.db.ExecContext(r.Context(),
		`UPDATE "User" SET "tokenVersion" = "tokenVersion" + 1, "updatedAt" = NOW() WHERE "id" = $1`,
		user.ID,
	); err != nil {
		databaseError(w, err)
		return
	}
	http.SetCookie(w, &http.Cookie{
		Name:     "campus_access",
		Value:    "",
		Path:     "/",
		MaxAge:   -1,
		HttpOnly: true,
		Secure:   r.TLS != nil,
		SameSite: http.SameSiteLaxMode,
	})
	writeJSON(w, http.StatusOK, map[string]any{"success": true, "message": "You have been logged out successfully."})
}

func (s *server) deleteAccount(w http.ResponseWriter, r *http.Request) {
	var body struct {
		CurrentPassword string `json:"currentPassword"`
	}
	if !decodeJSON(w, r, &body) {
		return
	}
	if len(body.CurrentPassword) < 8 || len(body.CurrentPassword) > 72 {
		writeError(w, http.StatusBadRequest, "Provide the current password.")
		return
	}

	user := userFromRequest(r)
	var passwordHash string
	if err := s.db.QueryRowContext(r.Context(),
		`SELECT "passwordHash" FROM "User" WHERE "id" = $1`, user.ID,
	).Scan(&passwordHash); err != nil {
		databaseError(w, err)
		return
	}
	if bcrypt.CompareHashAndPassword([]byte(passwordHash), []byte(body.CurrentPassword)) != nil {
		writeError(w, http.StatusUnauthorized, "Current password is incorrect.")
		return
	}

	randomPasswordBytes := make([]byte, 32)
	_, err := rand.Read(randomPasswordBytes)
	if err != nil {
		databaseError(w, err)
		return
	}
	randomPassword := hex.EncodeToString(randomPasswordBytes)
	anonymizedHash, err := bcrypt.GenerateFromPassword([]byte(randomPassword), 12)
	if err != nil {
		databaseError(w, err)
		return
	}
	if _, err := s.db.ExecContext(r.Context(), `
		UPDATE "User"
		SET "fullName" = 'Deleted User',
		    "email" = $1,
		    "phone" = NULL,
		    "bio" = NULL,
		    "profileImageUrl" = NULL,
		    "status" = 'SUSPENDED',
		    "passwordHash" = $2,
		    "tokenVersion" = "tokenVersion" + 1,
		    "updatedAt" = NOW()
		WHERE "id" = $3`,
		"deleted-"+user.ID+"@deleted.invalid",
		string(anonymizedHash),
		user.ID,
	); err != nil {
		databaseError(w, err)
		return
	}
	http.SetCookie(w, &http.Cookie{Name: "campus_access", Value: "", Path: "/", MaxAge: -1, HttpOnly: true, Secure: r.TLS != nil, SameSite: http.SameSiteLaxMode})
	writeJSON(w, http.StatusOK, map[string]any{"success": true, "message": "Your personal profile data has been removed."})
}

func validEmail(value string) bool {
	address, err := mail.ParseAddress(value)
	return err == nil && address.Address == value && strings.Contains(value, ".")
}

func verificationCode() (string, error) {
	value, err := rand.Int(rand.Reader, big.NewInt(900000))
	if err != nil {
		return "", err
	}
	return fmt.Sprintf("%06d", value.Int64()+100000), nil
}

func newID() (string, error) {
	bytes := make([]byte, 16)
	if _, err := rand.Read(bytes); err != nil {
		return "", err
	}
	return hex.EncodeToString(bytes), nil
}

func isUniqueViolation(err error) bool {
	return strings.Contains(err.Error(), "23505") || strings.Contains(err.Error(), "duplicate key")
}
