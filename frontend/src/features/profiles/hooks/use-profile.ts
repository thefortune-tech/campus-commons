import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import {
  getMyProfile,
  updateMyProfile,
} from "../api/profile.api";

export const profileQueryKey = ["my-profile"];

export function useMyProfile() {
  return useQuery({
    queryKey: profileQueryKey,
    queryFn: getMyProfile,
  });
}

export function useUpdateMyProfile() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: updateMyProfile,
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: profileQueryKey,
      });
    },
  });
}
