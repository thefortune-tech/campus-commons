import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import {
  getIncomingReservations,
  getMyReservations,
  performReservationAction,
} from "../api/reservation.api";

export function useMyReservations() {
  return useQuery({
    queryKey: ["my-reservations"],
    queryFn: getMyReservations,
  });
}

export function useIncomingReservations() {
  return useQuery({
    queryKey: ["incoming-reservations"],
    queryFn: getIncomingReservations,
  });
}

export function useReservationAction() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: performReservationAction,
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["my-reservations"],
        }),
        queryClient.invalidateQueries({
          queryKey: ["incoming-reservations"],
        }),
      ]);
    },
  });
}
