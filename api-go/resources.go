package main

import (
	"context"
	"database/sql"
	"errors"
	"math"
	"net/http"
	"strconv"
	"strings"
	"time"
	"unicode/utf8"
)

type resourceCategory struct {
	ID   string `json:"id"`
	Name string `json:"name"`
}

type resource struct {
	ID              string           `json:"id"`
	Title           string           `json:"title"`
	Description     string           `json:"description"`
	Location        string           `json:"location"`
	PricePerDayKobo int              `json:"pricePerDayKobo"`
	Status          string           `json:"status"`
	OwnerID         string           `json:"ownerId"`
	CategoryID      string           `json:"categoryId"`
	CreatedAt       time.Time        `json:"createdAt"`
	Category        resourceCategory `json:"category"`
	Owner           *resourceOwner   `json:"owner,omitempty"`
}

type resourceOwner struct {
	ID       string `json:"id"`
	FullName string `json:"fullName"`
}

type createResourceRequest struct {
	Title           string `json:"title"`
	Description     string `json:"description"`
	Location        string `json:"location"`
	PricePerDayKobo int    `json:"pricePerDayKobo"`
	CategoryID      string `json:"categoryId"`
}

type updateResourceStatusRequest struct {
	Status string `json:"status"`
}

func (s *server) seedCategories(ctx context.Context) error {
	categories := []string{
		"Electronics",
		"Photography",
		"Event Equipment",
		"Tools & Equipment",
		"Academic Materials",
		"Sports & Recreation",
		"Other",
	}
	for _, name := range categories {
		id, err := newID()
		if err != nil {
			return err
		}
		if _, err := s.db.ExecContext(ctx, `
			INSERT INTO "ResourceCategory" ("id", "name")
			VALUES ($1, $2)
			ON CONFLICT ("name") DO NOTHING`, id, name); err != nil {
			return err
		}
	}
	return nil
}

func (s *server) listCategories(w http.ResponseWriter, r *http.Request) {
	rows, err := s.db.QueryContext(r.Context(),
		`SELECT "id", "name" FROM "ResourceCategory" ORDER BY "name" ASC`)
	if err != nil {
		databaseError(w, err)
		return
	}
	defer rows.Close()

	categories := make([]resourceCategory, 0)
	for rows.Next() {
		var category resourceCategory
		if err := rows.Scan(&category.ID, &category.Name); err != nil {
			databaseError(w, err)
			return
		}
		categories = append(categories, category)
	}
	if err := rows.Err(); err != nil {
		databaseError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, categories)
}

func (s *server) listResources(w http.ResponseWriter, r *http.Request) {
	page, _ := strconv.Atoi(r.URL.Query().Get("page"))
	limit, _ := strconv.Atoi(r.URL.Query().Get("limit"))
	if page < 1 {
		page = 1
	}
	if limit < 1 {
		limit = 20
	}
	if limit > 100 {
		limit = 100
	}

	query := strings.TrimSpace(r.URL.Query().Get("search"))
	categoryID := strings.TrimSpace(r.URL.Query().Get("categoryId"))
	conditions := []string{`r."status" = 'ACTIVE'`}
	args := make([]any, 0, 4)
	if categoryID != "" {
		args = append(args, categoryID)
		conditions = append(conditions, `r."categoryId" = $`+strconv.Itoa(len(args)))
	}
	if query != "" {
		args = append(args, "%"+query+"%")
		index := strconv.Itoa(len(args))
		conditions = append(conditions, `(r."title" ILIKE $`+index+` OR r."description" ILIKE $`+index+` OR r."location" ILIKE $`+index+`)`)
	}
	where := strings.Join(conditions, " AND ")

	var total int
	if err := s.db.QueryRowContext(r.Context(),
		`SELECT COUNT(*) FROM "Resource" r WHERE `+where, args...,
	).Scan(&total); err != nil {
		databaseError(w, err)
		return
	}

	args = append(args, limit, (page-1)*limit)
	limitIndex := len(args) - 1
	offsetIndex := len(args)
	rows, err := s.db.QueryContext(r.Context(), `
		SELECT r."id", r."title", r."description", r."location", r."pricePerDayKobo",
		       r."status", r."ownerId", r."categoryId", r."createdAt",
		       c."id", c."name", u."id", u."fullName"
		FROM "Resource" r
		JOIN "ResourceCategory" c ON c."id" = r."categoryId"
		JOIN "User" u ON u."id" = r."ownerId"
		WHERE `+where+`
		ORDER BY r."createdAt" DESC
		LIMIT $`+strconv.Itoa(limitIndex)+` OFFSET $`+strconv.Itoa(offsetIndex),
		args...,
	)
	if err != nil {
		databaseError(w, err)
		return
	}
	defer rows.Close()

	resources := make([]resource, 0)
	for rows.Next() {
		item, scanErr := scanResource(rows, true)
		if scanErr != nil {
			databaseError(w, scanErr)
			return
		}
		resources = append(resources, item)
	}
	if err := rows.Err(); err != nil {
		databaseError(w, err)
		return
	}
	totalPages := 0
	if total > 0 {
		totalPages = (total + limit - 1) / limit
	}
	writeJSON(w, http.StatusOK, map[string]any{
		"resources": resources,
		"pagination": map[string]int{
			"page": page, "limit": limit, "total": total, "totalPages": totalPages,
		},
	})
}

func (s *server) getResource(w http.ResponseWriter, r *http.Request) {
	item, err := s.findResource(r.Context(), r.PathValue("id"))
	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			writeError(w, http.StatusNotFound, "Resource not found.")
			return
		}
		databaseError(w, err)
		return
	}
	if item.Status != "ACTIVE" {
		user, ok := r.Context().Value(userContextKey).(authenticatedUser)
		if !ok || user.ID != item.OwnerID {
			writeError(w, http.StatusNotFound, "Resource not found.")
			return
		}
	}
	writeJSON(w, http.StatusOK, item)
}

func (s *server) createResource(w http.ResponseWriter, r *http.Request) {
	var body createResourceRequest
	if !decodeJSON(w, r, &body) {
		return
	}
	body.Title = strings.TrimSpace(body.Title)
	body.Description = strings.TrimSpace(body.Description)
	body.Location = strings.TrimSpace(body.Location)
	if utf8.RuneCountInString(body.Title) < 3 || utf8.RuneCountInString(body.Title) > 120 ||
		utf8.RuneCountInString(body.Description) < 10 || utf8.RuneCountInString(body.Description) > 2000 ||
		utf8.RuneCountInString(body.Location) < 2 || utf8.RuneCountInString(body.Location) > 150 ||
		body.PricePerDayKobo < 0 || body.PricePerDayKobo > math.MaxInt32 ||
		strings.TrimSpace(body.CategoryID) == "" {
		writeError(w, http.StatusBadRequest, "Provide a title, description, location, non-negative daily price, and category.")
		return
	}

	var categoryName string
	if err := s.db.QueryRowContext(r.Context(),
		`SELECT "name" FROM "ResourceCategory" WHERE "id" = $1`, body.CategoryID,
	).Scan(&categoryName); err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			writeError(w, http.StatusBadRequest, "The selected category does not exist.")
			return
		}
		databaseError(w, err)
		return
	}

	user := userFromRequest(r)
	id, err := newID()
	if err != nil {
		databaseError(w, err)
		return
	}
	_, err = s.db.ExecContext(r.Context(), `
		INSERT INTO "Resource" ("id", "title", "description", "location", "pricePerDayKobo", "ownerId", "categoryId", "updatedAt")
		VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())`,
		id, body.Title, body.Description, body.Location, body.PricePerDayKobo, user.ID, body.CategoryID,
	)
	if err != nil {
		databaseError(w, err)
		return
	}
	created, err := s.findResource(r.Context(), id)
	if err != nil {
		databaseError(w, err)
		return
	}
	writeJSON(w, http.StatusCreated, created)
}

func (s *server) myListings(w http.ResponseWriter, r *http.Request) {
	user := userFromRequest(r)
	rows, err := s.db.QueryContext(r.Context(), `
		SELECT r."id", r."title", r."description", r."location", r."pricePerDayKobo",
		       r."status", r."ownerId", r."categoryId", r."createdAt",
		       c."id", c."name", NULL::TEXT, NULL::TEXT
		FROM "Resource" r
		JOIN "ResourceCategory" c ON c."id" = r."categoryId"
		WHERE r."ownerId" = $1
		ORDER BY r."createdAt" DESC`, user.ID)
	if err != nil {
		databaseError(w, err)
		return
	}
	defer rows.Close()

	resources := make([]resource, 0)
	for rows.Next() {
		item, scanErr := scanResource(rows, false)
		if scanErr != nil {
			databaseError(w, scanErr)
			return
		}
		resources = append(resources, item)
	}
	if err := rows.Err(); err != nil {
		databaseError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, resources)
}

func (s *server) updateResourceStatus(w http.ResponseWriter, r *http.Request) {
	var body updateResourceStatusRequest
	if !decodeJSON(w, r, &body) {
		return
	}
	if body.Status != "ACTIVE" && body.Status != "INACTIVE" && body.Status != "UNAVAILABLE" {
		writeError(w, http.StatusBadRequest, "Status must be ACTIVE, INACTIVE, or UNAVAILABLE.")
		return
	}
	user := userFromRequest(r)
	result, err := s.db.ExecContext(r.Context(),
		`UPDATE "Resource" SET "status" = $1, "updatedAt" = NOW() WHERE "id" = $2 AND "ownerId" = $3`,
		body.Status, r.PathValue("id"), user.ID,
	)
	if err != nil {
		databaseError(w, err)
		return
	}
	affected, err := result.RowsAffected()
	if err != nil {
		databaseError(w, err)
		return
	}
	if affected == 0 {
		writeError(w, http.StatusNotFound, "Resource not found or you are not its owner.")
		return
	}
	updated, err := s.findResource(r.Context(), r.PathValue("id"))
	if err != nil {
		databaseError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, updated)
}

func (s *server) findResource(ctx context.Context, id string) (resource, error) {
	row := s.db.QueryRowContext(ctx, `
		SELECT r."id", r."title", r."description", r."location", r."pricePerDayKobo",
		       r."status", r."ownerId", r."categoryId", r."createdAt",
		       c."id", c."name", u."id", u."fullName"
		FROM "Resource" r
		JOIN "ResourceCategory" c ON c."id" = r."categoryId"
		JOIN "User" u ON u."id" = r."ownerId"
		WHERE r."id" = $1`, id)
	return scanResource(row, true)
}

type rowScanner interface {
	Scan(dest ...any) error
}

func scanResource(row rowScanner, withOwner bool) (resource, error) {
	var item resource
	var ownerID, ownerFullName sql.NullString
	err := row.Scan(
		&item.ID, &item.Title, &item.Description, &item.Location,
		&item.PricePerDayKobo, &item.Status, &item.OwnerID, &item.CategoryID,
		&item.CreatedAt, &item.Category.ID, &item.Category.Name,
		&ownerID, &ownerFullName,
	)
	if err != nil {
		return item, err
	}
	if withOwner && ownerID.Valid {
		item.Owner = &resourceOwner{ID: ownerID.String, FullName: ownerFullName.String}
	}
	return item, nil
}
