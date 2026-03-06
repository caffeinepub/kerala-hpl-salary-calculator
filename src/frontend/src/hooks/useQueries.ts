import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useActor } from "./useActor";

/* ─── getConfig ─── */
export function useGetConfig() {
  const { actor, isFetching } = useActor();
  return useQuery({
    queryKey: ["config"],
    queryFn: async () => {
      if (!actor) return { daPercentage: 35 };
      return actor.getConfig();
    },
    enabled: !!actor && !isFetching,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
}

/* ─── isCallerAdmin ─── */
export function useIsCallerAdmin() {
  const { actor, isFetching } = useActor();
  return useQuery({
    queryKey: ["isCallerAdmin"],
    queryFn: async () => {
      if (!actor) return false;
      return actor.isCallerAdmin();
    },
    enabled: !!actor && !isFetching,
    staleTime: 1000 * 60 * 2,
  });
}

/* ─── updateDA mutation ─── */
export function useUpdateDA() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (daPercentage: number) => {
      if (!actor) throw new Error("Not connected");
      return actor.updateDA(daPercentage);
    },
    onSuccess: () => {
      // Invalidate config so the calculator picks up the new value
      queryClient.invalidateQueries({ queryKey: ["config"] });
    },
  });
}
