export type ResourceStatus = "ACTIVE" | "INACTIVE" | "UNAVAILABLE";

export interface ResourceCategory {
  id: string;
  name: string;
  createdAt: string;
}

export interface ResourceOwner {
  id: string;
  fullName: string;
}

export interface Resource {
  id: string;
  title: string;
  description: string;
  location: string;
  pricePerDayKobo: number;
  status: ResourceStatus;
  ownerId: string;
  categoryId: string;
  createdAt: string;
  updatedAt: string;
  verifiedAt: string | null;
  category: ResourceCategory;
  owner: ResourceOwner;
}

export type MyResourceListing = Omit<Resource, "owner">;

export interface ResourcePagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ResourceListResponse {
  resources: Resource[];
  pagination: ResourcePagination;
}

export interface ResourceListParams {
  page?: number;
  limit?: number;
  search?: string;
  categoryId?: string;
}

export interface ResourcePayload {
  title: string;
  description: string;
  location: string;
  pricePerDayKobo: number;
  categoryId: string;
}
