package main

import (
	"context"
	"database/sql"
	"errors"
	"log"
	"net/http"
	"os"
	"strings"
	"time"

	_ "github.com/jackc/pgx/v5/stdlib"
)

type server struct {
	db     *sql.DB
	config config
}

type config struct {
	port        string
	jwtSecret   []byte
	frontendURL []string
	smtpHost    string
	smtpPort    string
	smtpUser    string
	smtpPass    string
	emailFrom   string
}

func main() {
	loadDotEnv(".env")

	cfg, err := loadConfig()
	if err != nil {
		log.Fatal(err)
	}

	databaseURL := strings.TrimSpace(os.Getenv("DATABASE_URL"))
	if databaseURL == "" {
		log.Fatal("DATABASE_URL is required")
	}

	db, err := sql.Open("pgx", databaseURL)
	if err != nil {
		log.Fatalf("open database: %v", err)
	}
	defer db.Close()

	db.SetMaxOpenConns(10)
	db.SetMaxIdleConns(5)
	db.SetConnMaxLifetime(30 * time.Minute)

	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()
	if err := db.PingContext(ctx); err != nil {
		log.Fatalf("connect to database: %v", err)
	}

	app := &server{db: db, config: cfg}
	if err := app.seedCategories(ctx); err != nil {
		log.Fatalf("seed resource categories: %v", err)
	}

	httpServer := &http.Server{
		Addr:              ":" + cfg.port,
		Handler:           app.routes(),
		ReadHeaderTimeout: 5 * time.Second,
	}

	log.Printf("Campus Commons Go API listening on :%s", cfg.port)
	if err := httpServer.ListenAndServe(); err != nil && !errors.Is(err, http.ErrServerClosed) {
		log.Fatal(err)
	}
}

func loadConfig() (config, error) {
	secret := strings.TrimSpace(os.Getenv("JWT_SECRET"))
	if len(secret) < 32 {
		return config{}, errors.New("JWT_SECRET must be at least 32 characters")
	}

	port := strings.TrimSpace(os.Getenv("PORT"))
	if port == "" {
		port = "5001"
	}

	frontendURLs := strings.Split(os.Getenv("FRONTEND_URL"), ",")
	if len(frontendURLs) == 1 && strings.TrimSpace(frontendURLs[0]) == "" {
		frontendURLs = []string{"http://localhost:5173"}
	}

	smtpPort := strings.TrimSpace(os.Getenv("SMTP_PORT"))
	if smtpPort == "" {
		smtpPort = "587"
	}

	emailFrom := strings.TrimSpace(os.Getenv("EMAIL_FROM"))
	if emailFrom == "" {
		emailFrom = os.Getenv("SMTP_USER")
	}

	return config{
		port:        port,
		jwtSecret:   []byte(secret),
		frontendURL: frontendURLs,
		smtpHost:    strings.TrimSpace(os.Getenv("SMTP_HOST")),
		smtpPort:    smtpPort,
		smtpUser:    strings.TrimSpace(os.Getenv("SMTP_USER")),
		smtpPass:    strings.TrimSpace(os.Getenv("SMTP_APP_PASSWORD")),
		emailFrom:   emailFrom,
	}, nil
}

func loadDotEnv(path string) {
	data, err := os.ReadFile(path)
	if err != nil {
		return
	}
	for _, line := range strings.Split(string(data), "\n") {
		line = strings.TrimSpace(line)
		if line == "" || strings.HasPrefix(line, "#") {
			continue
		}
		key, value, ok := strings.Cut(line, "=")
		if !ok {
			continue
		}
		key = strings.TrimSpace(key)
		value = strings.Trim(strings.TrimSpace(value), `"'`)
		if _, exists := os.LookupEnv(key); !exists {
			_ = os.Setenv(key, value)
		}
	}
}
