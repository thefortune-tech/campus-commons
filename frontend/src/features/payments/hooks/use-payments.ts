import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import {
  createPaymentCheckout,
  getMyPayments,
  verifyPayment,
} from "../api/payment.api";

export function useMyPayments() {
  return useQuery({
    queryKey: ["my-payments"],
    queryFn: getMyPayments,
  });
}

export function useCreatePaymentCheckout() {
  return useMutation({
    mutationFn: createPaymentCheckout,
  });
}

export function useVerifyPayment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: verifyPayment,
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["my-payments"] }),
        queryClient.invalidateQueries({ queryKey: ["my-reservations"] }),
        queryClient.invalidateQueries({ queryKey: ["incoming-reservations"] }),
      ]);
    },
  });
}
