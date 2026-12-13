export interface AuthUser {
  id: string;
  fullName: string;
  email: string;
  role: string;
}

export interface RegisterPayload {
  fullName: string;
  email: string;
  password: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface LoginResponse {
  success: boolean;
  accessToken: string;
  user: AuthUser;
}

export interface AuthMessageResponse {
  success: boolean;
  message: string;
}

export interface VerifyEmailPayload {
  email: string;
  code: string;
}

export interface ResetPasswordPayload {
  token: string;
  newPassword: string;
}
