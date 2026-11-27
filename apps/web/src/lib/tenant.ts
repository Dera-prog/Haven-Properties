import { useQuery } from "@tanstack/react-query";
import { api } from "./api";
import type { TenantLease } from "./types";

export function useTenantLease() {
  return useQuery({
    queryKey: ["my-lease"],
    queryFn: () => api<TenantLease>("/me/lease"),
    retry: false,
    staleTime: 20_000,
  });
}
