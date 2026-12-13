import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import {
  getResourceCategories,
  getResources,
  getResource,
  getMyListings,
  createResource,
  updateResource,
  updateResourceStatus,
} from "../api/resource.api";

import type {
  ResourceListParams,
  ResourcePayload,
  ResourceStatus,
} from "../types/resource.types";

export function useResources(params: ResourceListParams) {
  return useQuery({
    queryKey: ["resources", params],
    queryFn: () => getResources(params),
  });
}

export function useResourceCategories() {
  return useQuery({
    queryKey: ["resource-categories"],
    queryFn: getResourceCategories,
    staleTime: 5 * 60 * 1000,
  });
}

export function useResource(id: string) {
  return useQuery({
    queryKey: ["resource", id],
    queryFn: () => getResource(id),
    enabled: Boolean(id),
  });
}

export function useMyListings() {
  return useQuery({
    queryKey: ["my-listings"],
    queryFn: getMyListings,
  });
}

export function useCreateResource() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createResource,
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["my-listings"] }),
        queryClient.invalidateQueries({ queryKey: ["resources"] }),
      ]);
    },
  });
}

export function useUpdateResource() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: ResourcePayload;
    }) => updateResource(id, payload),
    onSuccess: async (resource) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["my-listings"] }),
        queryClient.invalidateQueries({ queryKey: ["resources"] }),
        queryClient.invalidateQueries({
          queryKey: ["resource", resource.id],
        }),
      ]);
    },
  });
}

export function useUpdateResourceStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      status,
    }: {
      id: string;
      status: ResourceStatus;
    }) => updateResourceStatus(id, status),
    onSuccess: async (resource) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["my-listings"] }),
        queryClient.invalidateQueries({ queryKey: ["resources"] }),
        queryClient.invalidateQueries({
          queryKey: ["resource", resource.id],
        }),
      ]);
    },
  });
}
