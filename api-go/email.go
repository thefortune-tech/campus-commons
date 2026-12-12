package main

import (
	"crypto/tls"
	"errors"
	"fmt"
	"net"
	"net/mail"
	"net/smtp"
	"strconv"
	"time"
)

func (s *server) sendVerificationEmail(to, code string) error {
	if s.config.smtpHost == "" || s.config.smtpUser == "" || s.config.smtpPass == "" {
		return errors.New("SMTP_HOST, SMTP_USER, and SMTP_APP_PASSWORD are required to send verification emails")
	}

	from, err := mail.ParseAddress(s.config.emailFrom)
	if err != nil {
		return fmt.Errorf("invalid EMAIL_FROM address: %w", err)
	}
	recipient, err := mail.ParseAddress(to)
	if err != nil {
		return fmt.Errorf("invalid recipient address: %w", err)
	}
	port, err := strconv.Atoi(s.config.smtpPort)
	if err != nil || port < 1 || port > 65535 {
		return errors.New("SMTP_PORT must be a valid TCP port")
	}

	address := net.JoinHostPort(s.config.smtpHost, strconv.Itoa(port))
	tlsConfig := &tls.Config{
		ServerName: s.config.smtpHost,
		MinVersion: tls.VersionTLS12,
	}

	var client *smtp.Client
	if port == 465 {
		connection, err := tls.DialWithDialer(&net.Dialer{Timeout: 10 * time.Second}, "tcp", address, tlsConfig)
		if err != nil {
			return fmt.Errorf("connect to SMTP server: %w", err)
		}
		client, err = smtp.NewClient(connection, s.config.smtpHost)
		if err != nil {
			connection.Close()
			return fmt.Errorf("initialize SMTP client: %w", err)
		}
	} else {
		connection, err := net.DialTimeout("tcp", address, 10*time.Second)
		if err != nil {
			return fmt.Errorf("connect to SMTP server: %w", err)
		}
		client, err = smtp.NewClient(connection, s.config.smtpHost)
		if err != nil {
			connection.Close()
			return fmt.Errorf("initialize SMTP client: %w", err)
		}
		if ok, _ := client.Extension("STARTTLS"); !ok {
			client.Close()
			return errors.New("SMTP server does not support STARTTLS")
		}
		if err := client.StartTLS(tlsConfig); err != nil {
			client.Close()
			return fmt.Errorf("start SMTP TLS: %w", err)
		}
	}
	defer client.Close()

	auth := smtp.PlainAuth("", s.config.smtpUser, s.config.smtpPass, s.config.smtpHost)
	if err := client.Auth(auth); err != nil {
		return fmt.Errorf("authenticate with SMTP server: %w", err)
	}
	if err := client.Mail(from.Address); err != nil {
		return fmt.Errorf("set SMTP sender: %w", err)
	}
	if err := client.Rcpt(recipient.Address); err != nil {
		return fmt.Errorf("set SMTP recipient: %w", err)
	}
	writer, err := client.Data()
	if err != nil {
		return fmt.Errorf("open SMTP message: %w", err)
	}

	subject := "Your Campus Commons verification code"
	body := fmt.Sprintf("Hello,\r\n\r\nYour Campus Commons verification code is %s. It expires in 10 minutes.\r\n\r\nIf you did not create an account, you can ignore this message.\r\n", code)
	message := "From: " + from.String() + "\r\n" +
		"To: " + recipient.String() + "\r\n" +
		"Subject: " + subject + "\r\n" +
		"MIME-Version: 1.0\r\n" +
		"Content-Type: text/plain; charset=UTF-8\r\n\r\n" +
		body
	if _, err := writer.Write([]byte(message)); err != nil {
		writer.Close()
		return fmt.Errorf("write SMTP message: %w", err)
	}
	if err := writer.Close(); err != nil {
		return fmt.Errorf("send SMTP message: %w", err)
	}
	return client.Quit()
}
