import { api } from "../../../lib/api";

export interface MyProfile {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
  bio: string | null;
  profileImageUrl: string | null;
  role: string;
  status: string;
  emailVerifiedAt: string | null;
  createdAt: string;
  _count: {
    resources: number;
    reservations: number;
  };
}

export interface UpdateProfilePayload {
  fullName?: string;
  phone?: string | null;
  bio?: string | null;
  profileImageUrl?: string | null;
}

export interface UpdatedProfile {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
  bio: string | null;
  profileImageUrl: string | null;
  role: string;
  updatedAt: string;
}

export async function getMyProfile(): Promise<MyProfile> {
  const response = await api.get<MyProfile>("/profiles/me");
  return response.data;
}

export async function updateMyProfile(
  payload: UpdateProfilePayload,
): Promise<UpdatedProfile> {
  const response = await api.patch<UpdatedProfile>("/profiles/me", payload);
  return response.data;
}
