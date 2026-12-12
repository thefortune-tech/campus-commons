package main

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"net/http"
	"strconv"
	"time"
)

type reservation struct {
	ID          string                `json:"id"`
	StartAt     time.Time             `json:"startAt"`
	EndAt       time.Time             `json:"endAt"`
	Status      string                `json:"status"`
	RequesterID string                `json:"requesterId"`
	ResourceID  string                `json:"resourceId"`
	CreatedAt   time.Time             `json:"createdAt"`
	Resource    reservationResource   `json:"resource"`
	Requester   *reservationRequester `json:"requester,omitempty"`
}

type reservationResource struct {
	ID              string `json:"id"`
	Title           string `json:"title"`
	Location        string `json:"location"`
	PricePerDayKobo int    `json:"pricePerDayKobo,omitempty"`
}

type reservationRequester struct {
	ID       string `json:"id"`
	FullName string `json:"fullName"`
	Email    string `json:"email,omitempty"`
}

type createReservationRequest struct {
	StartAt string `json:"startAt"`
	EndAt   string `json:"endAt"`
}

func (s *server) createReservation(w http.ResponseWriter, r *http.Request) {
	var body createReservationRequest
	if !decodeJSON(w, r, &body) {
		return
	}
	startAt, startErr := time.Parse(time.RFC3339, body.StartAt)
	endAt, endErr := time.Parse(time.RFC3339, body.EndAt)
	if startErr != nil || endErr != nil || !startAt.After(time.Now()) || !endAt.After(startAt) {
		writeError(w, http.StatusBadRequest, "Please provide a valid future reservation period.")
		return
	}

	user := userFromRequest(r)
	resourceID := r.PathValue("resourceId")
	tx, err := s.db.BeginTx(r.Context(), nil)
	if err != nil {
		databaseError(w, err)
		return
	}
	defer tx.Rollback()

	var ownerID, resourceStatus string
	if err := tx.QueryRowContext(r.Context(),
		`SELECT "ownerId", "status" FROM "Resource" WHERE "id" = $1 FOR UPDATE`, resourceID,
	).Scan(&ownerID, &resourceStatus); err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			writeError(w, http.StatusNotFound, "Resource not found or unavailable.")
			return
		}
		databaseError(w, err)
		return
	}
	if resourceStatus != "ACTIVE" {
		writeError(w, http.StatusNotFound, "Resource not found or unavailable.")
		return
	}
	if ownerID == user.ID {
		writeError(w, http.StatusBadRequest, "You cannot reserve your own resource.")
		return
	}

	var conflict bool
	if err := tx.QueryRowContext(r.Context(), `
		SELECT EXISTS (
			SELECT 1 FROM "Reservation"
			WHERE "resourceId" = $1
			  AND "status" IN ('PENDING', 'APPROVED')
			  AND "startAt" < $2 AND "endAt" > $3
		)`, resourceID, endAt, startAt,
	).Scan(&conflict); err != nil {
		databaseError(w, err)
		return
	}
	if conflict {
		writeError(w, http.StatusBadRequest, "This resource already has a reservation during the selected period.")
		return
	}

	id, err := newID()
	if err != nil {
		databaseError(w, err)
		return
	}
	if _, err := tx.ExecContext(r.Context(), `
		INSERT INTO "Reservation" ("id", "startAt", "endAt", "requesterId", "resourceId", "updatedAt")
		VALUES ($1, $2, $3, $4, $5, NOW())`,
		id, startAt, endAt, user.ID, resourceID,
	); err != nil {
		databaseError(w, err)
		return
	}
	if err := tx.Commit(); err != nil {
		databaseError(w, err)
		return
	}

	created, err := s.findReservation(r.Context(), id, false, false)
	if err != nil {
		databaseError(w, err)
		return
	}
	s.notifyReservation(r.Context(), ownerID, "RESERVATION_REQUEST", "New reservation request",
		fmt.Sprintf("Someone requested to reserve %s.", created.Resource.Title), created.ID)
	writeJSON(w, http.StatusCreated, created)
}

func (s *server) myReservations(w http.ResponseWriter, r *http.Request) {
	user := userFromRequest(r)
	s.listReservations(w, r, `
		SELECT b."id", b."startAt", b."endAt", b."status", b."requesterId", b."resourceId", b."createdAt",
		       r."id", r."title", r."location", r."pricePerDayKobo",
		       NULL::TEXT, NULL::TEXT, NULL::TEXT
		FROM "Reservation" b
		JOIN "Resource" r ON r."id" = b."resourceId"
		WHERE b."requesterId" = $1
		ORDER BY b."createdAt" DESC
		LIMIT $2 OFFSET $3`, user.ID, false, false)
}

func (s *server) ownerReservations(w http.ResponseWriter, r *http.Request) {
	user := userFromRequest(r)
	s.listReservations(w, r, `
		SELECT b."id", b."startAt", b."endAt", b."status", b."requesterId", b."resourceId", b."createdAt",
		       r."id", r."title", r."location", r."pricePerDayKobo",
		       u."id", u."fullName", u."email"
		FROM "Reservation" b
		JOIN "Resource" r ON r."id" = b."resourceId"
		JOIN "User" u ON u."id" = b."requesterId"
		WHERE r."ownerId" = $1
		ORDER BY b."createdAt" DESC
		LIMIT $2 OFFSET $3`, user.ID, true, true)
}

func (s *server) listReservations(
	w http.ResponseWriter,
	r *http.Request,
	query string,
	userID string,
	includeRequester bool,
	includeEmail bool,
) {
	page, _ := strconv.Atoi(r.URL.Query().Get("page"))
	limit, _ := strconv.Atoi(r.URL.Query().Get("limit"))
	if page < 1 {
		page = 1
	}
	if limit < 1 {
		limit = 20
	}
	if limit > 50 {
		limit = 50
	}
	offset := (page - 1) * limit
	rows, err := s.db.QueryContext(r.Context(), query, userID, limit, offset)
	if err != nil {
		databaseError(w, err)
		return
	}
	defer rows.Close()

	items := make([]reservation, 0)
	for rows.Next() {
		item, scanErr := scanReservation(rows, includeRequester, includeEmail)
		if scanErr != nil {
			databaseError(w, scanErr)
			return
		}
		items = append(items, item)
	}
	if err := rows.Err(); err != nil {
		databaseError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, items)
}

func (s *server) approveReservation(w http.ResponseWriter, r *http.Request) {
	s.updateReservationStatus(w, r, "APPROVED", true)
}

func (s *server) rejectReservation(w http.ResponseWriter, r *http.Request) {
	s.updateReservationStatus(w, r, "REJECTED", true)
}

func (s *server) cancelReservation(w http.ResponseWriter, r *http.Request) {
	s.updateReservationStatus(w, r, "CANCELLED", false)
}

func (s *server) updateReservationStatus(w http.ResponseWriter, r *http.Request, target string, ownerAction bool) {
	user := userFromRequest(r)
	reservationID := r.PathValue("id")
	tx, err := s.db.BeginTx(r.Context(), nil)
	if err != nil {
		databaseError(w, err)
		return
	}
	defer tx.Rollback()

	var currentStatus, requesterID, ownerID, resourceID string
	err = tx.QueryRowContext(r.Context(), `
		SELECT b."status", b."requesterId", r."ownerId", b."resourceId"
		FROM "Reservation" b JOIN "Resource" r ON r."id" = b."resourceId"
		WHERE b."id" = $1 FOR UPDATE OF b`, reservationID,
	).Scan(&currentStatus, &requesterID, &ownerID, &resourceID)
	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			writeError(w, http.StatusNotFound, "Reservation not found.")
			return
		}
		databaseError(w, err)
		return
	}

	if ownerAction && ownerID != user.ID {
		writeError(w, http.StatusForbidden, "Only the resource owner can change this request.")
		return
	}
	if !ownerAction && requesterID != user.ID {
		writeError(w, http.StatusForbidden, "Only the requester can cancel this reservation.")
		return
	}
	if ownerAction && currentStatus != "PENDING" {
		writeError(w, http.StatusBadRequest, "Only pending reservations can be changed.")
		return
	}
	if !ownerAction && currentStatus != "PENDING" && currentStatus != "APPROVED" {
		writeError(w, http.StatusBadRequest, "This reservation cannot be cancelled.")
		return
	}

	if target == "APPROVED" {
		var lockedResourceID string
		if err := tx.QueryRowContext(r.Context(),
			`SELECT "id" FROM "Resource" WHERE "id" = $1 FOR UPDATE`, resourceID,
		).Scan(&lockedResourceID); err != nil {
			databaseError(w, err)
			return
		}
		var conflict bool
		if err := tx.QueryRowContext(r.Context(), `
			SELECT EXISTS (
				SELECT 1 FROM "Reservation"
				WHERE "resourceId" = $1 AND "id" <> $2
				  AND "status" IN ('PENDING', 'APPROVED')
				  AND "startAt" < (SELECT "endAt" FROM "Reservation" WHERE "id" = $2)
				  AND "endAt" > (SELECT "startAt" FROM "Reservation" WHERE "id" = $2)
			)`, resourceID, reservationID,
		).Scan(&conflict); err != nil {
			databaseError(w, err)
			return
		}
		if conflict {
			writeError(w, http.StatusBadRequest, "Another reservation already occupies this period.")
			return
		}
	}

	if _, err := tx.ExecContext(r.Context(),
		`UPDATE "Reservation" SET "status" = $1, "updatedAt" = NOW() WHERE "id" = $2`,
		target, reservationID,
	); err != nil {
		databaseError(w, err)
		return
	}
	if err := tx.Commit(); err != nil {
		databaseError(w, err)
		return
	}
	updated, err := s.findReservation(r.Context(), reservationID, false, false)
	if err != nil {
		databaseError(w, err)
		return
	}
	if target == "APPROVED" || target == "REJECTED" {
		title := "Reservation approved"
		message := fmt.Sprintf("Your request for %s has been approved.", updated.Resource.Title)
		if target == "REJECTED" {
			title = "Reservation rejected"
			message = fmt.Sprintf("Your request for %s was rejected.", updated.Resource.Title)
		}
		s.notifyReservation(r.Context(), requesterID, "RESERVATION_"+target, title, message, updated.ID)
	}
	writeJSON(w, http.StatusOK, updated)
}

func (s *server) notifyReservation(ctx context.Context, userID, notificationType, title, message, reservationID string) {
	id, err := newID()
	if err != nil {
		fmt.Printf("create reservation notification ID: %v\n", err)
		return
	}
	if _, err := s.db.ExecContext(ctx, `
		INSERT INTO "Notification" ("id", "userId", "type", "title", "message", "reservationId")
		VALUES ($1, $2, $3::"NotificationType", $4, $5, $6)`,
		id, userID, notificationType, title, message, reservationID,
	); err != nil {
		fmt.Printf("create reservation notification: %v\n", err)
	}
}

func (s *server) findReservation(ctx context.Context, id string, includeRequester, includeEmail bool) (reservation, error) {
	requesterFields := `NULL::TEXT, NULL::TEXT, NULL::TEXT`
	if includeRequester {
		requesterFields = `u."id", u."fullName", NULL::TEXT`
		if includeEmail {
			requesterFields = `u."id", u."fullName", u."email"`
		}
	}
	query := `
		SELECT b."id", b."startAt", b."endAt", b."status", b."requesterId", b."resourceId", b."createdAt",
		       r."id", r."title", r."location", r."pricePerDayKobo",
		       ` + requesterFields + `
		FROM "Reservation" b
		JOIN "Resource" r ON r."id" = b."resourceId"
	`
	if includeRequester {
		query += `JOIN "User" u ON u."id" = b."requesterId" `
	}
	query += `WHERE b."id" = $1`
	return scanReservation(s.db.QueryRowContext(ctx, query, id), includeRequester, includeEmail)
}

func scanReservation(row rowScanner, includeRequester, includeEmail bool) (reservation, error) {
	var item reservation
	var requesterID, requesterName, requesterEmail sql.NullString
	err := row.Scan(
		&item.ID, &item.StartAt, &item.EndAt, &item.Status, &item.RequesterID,
		&item.ResourceID, &item.CreatedAt, &item.Resource.ID, &item.Resource.Title,
		&item.Resource.Location, &item.Resource.PricePerDayKobo,
		&requesterID, &requesterName, &requesterEmail,
	)
	if err != nil {
		return item, err
	}
	if includeRequester && requesterID.Valid {
		item.Requester = &reservationRequester{
			ID:       requesterID.String,
			FullName: requesterName.String,
		}
		if includeEmail && requesterEmail.Valid {
			item.Requester.Email = requesterEmail.String
		}
	}
	return item, nil
}
