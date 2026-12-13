import { api } from "../../../lib/api";
import type {
  ResourceCategory,
  ResourceListParams,
  ResourceListResponse,
  Resource,
  MyResourceListing,
  ResourcePayload,
  ResourceStatus,
} from "../types/resource.types";

export async function getResources(
  params: ResourceListParams = {},
): Promise<ResourceListResponse> {
  const response = await api.get<ResourceListResponse>("/resources", {
    params,
  });
  return response.data;
}

export async function getResourceCategories(): Promise<ResourceCategory[]> {
  const response = await api.get<ResourceCategory[]>("/resources/categories");
  return response.data;
}

export async function getResource(id: string): Promise<Resource> {
  const response = await api.get<Resource>(`/resources/${id}`);
  return response.data;
}

export async function getMyListings(): Promise<MyResourceListing[]> {
  const response = await api.get<MyResourceListing[]>("/resources/my-listings");
  return response.data;
}

export async function createResource(
  payload: ResourcePayload,
): Promise<MyResourceListing> {
  const response = await api.post<MyResourceListing>("/resources", payload);
  return response.data;
}

export async function updateResource(
  id: string,
  payload: ResourcePayload,
): Promise<MyResourceListing> {
  const response = await api.patch<MyResourceListing>(
    `/resources/${id}`,
    payload,
  );
  return response.data;
}

export async function updateResourceStatus(
  id: string,
  status: ResourceStatus,
): Promise<MyResourceListing> {
  const response = await api.patch<MyResourceListing>(
    `/resources/${id}/status`,
    { status },
  );
  return response.data;
}
