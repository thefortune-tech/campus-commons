import { api } from "../../../lib/api";
import type {
  AuthMessageResponse,
  LoginPayload,
  LoginResponse,
  RegisterPayload,
  ResetPasswordPayload,
  VerifyEmailPayload,
} from "../types/auth.types";

export async function register(payload: RegisterPayload) {
  const response = await api.post<AuthMessageResponse>(
    "/auth/register",
    payload,
  );
  return response.data;
}

export async function verifyEmail(payload: VerifyEmailPayload) {
  const response = await api.post<AuthMessageResponse>(
    "/auth/verify-email",
    payload,
  );
  return response.data;
}

export async function resendVerificationCode(email: string) {
  const response = await api.post<AuthMessageResponse>(
    "/auth/resend-code",
    { email },
  );
  return response.data;
}

export async function login(payload: LoginPayload) {
  const response = await api.post<LoginResponse>(
    "/auth/login",
    payload,
  );
  return response.data;
}

export async function forgotPassword(email: string) {
  const response = await api.post<AuthMessageResponse>(
    "/auth/forgot-password",
    { email },
  );
  return response.data;
}

export async function resetPassword(payload: ResetPasswordPayload) {
  const response = await api.post<AuthMessageResponse>(
    "/auth/reset-password",
    payload,
  );
  return response.data;
}

export async function getCurrentUser() {
  const response = await api.get<{
    success: boolean;
    user: {
      userId: string;
      email: string;
      fullName: string;
      role: string;
    };
  }>("/auth/me");

  return {
    id: response.data.user.userId,
    email: response.data.user.email,
    fullName: response.data.user.fullName,
    role: response.data.user.role,
  };
}

export async function logoutRequest() {
  const response = await api.post<AuthMessageResponse>("/auth/logout");
  return response.data;
}

export async function createFirebaseSession(
  token: string,
  fullName?: string,
) {
  const response = await api.post<{
    success: boolean;
    user: import("../types/auth.types").AuthUser;
  }>(
    "/auth/firebase",
    { fullName },
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
  );

  return response.data;
}