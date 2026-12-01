import { useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../lib/api/client';
import {
  deleteBuyer,
  fetchBuyers,
  updateBuyer,
  type BuyerItem,
} from '../lib/api/buyers';
import { fetchDeals, type DealItem } from '../lib/api/deals';
import {
  deleteProperty,
  fetchProperties,
  updatePropertyStatus,
  type PropertyItem,
} from '../lib/api/properties';
import { queryKeys } from './queryKeys';

/**
 * Bridges global legacy `'leadnivash_data_changed'` custom events into React Query cache invalidation.
 */
export function useWorkspaceSyncBridge() {
  const queryClient = useQueryClient();

  useEffect(() => {
    const invalidateAll = () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.properties.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.buyers.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.deals.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.inquiries.all });
    };

    window.addEventListener('leadnivash_data_changed', invalidateAll);
    return () => window.removeEventListener('leadnivash_data_changed', invalidateAll);
  }, [queryClient]);
}

export function usePropertiesQuery() {
  return useQuery<PropertyItem[]>({
    queryKey: queryKeys.properties.all,
    queryFn: async () => {
      const data = await fetchProperties();
      return Array.isArray(data) ? data : [];
    },
    staleTime: 60_000,
    refetchInterval: 60_000,
    refetchOnWindowFocus: false,
  });
}

export function useBuyersQuery() {
  return useQuery<BuyerItem[]>({
    queryKey: queryKeys.buyers.all,
    queryFn: async () => {
      const data = await fetchBuyers();
      return Array.isArray(data) ? data : [];
    },
    staleTime: 60_000,
    refetchInterval: 60_000,
    refetchOnWindowFocus: false,
  });
}

export function useDealsQuery() {
  return useQuery<DealItem[]>({
    queryKey: queryKeys.deals.all,
    queryFn: async () => {
      const data = await fetchDeals();
      return Array.isArray(data) ? data : [];
    },
    staleTime: 30_000,
  });
}

export function useInquiriesQuery() {
  return useQuery<any[]>({
    queryKey: queryKeys.inquiries.all,
    queryFn: async () => {
      const res = await apiClient.get<any, any>('/inquiries').catch(() => ({ items: [] }));
      const raw = res?.items || (Array.isArray(res) ? res : []);
      return Array.isArray(raw) ? raw : [];
    },
    staleTime: 60_000,
    refetchInterval: 60_000,
    refetchOnWindowFocus: false,
  });
}

export function useDeleteBuyerMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteBuyer(id),
    onSuccess: (_data, deletedId) => {
      queryClient.setQueryData<BuyerItem[]>(queryKeys.buyers.all, (prev) =>
        (prev || []).filter((b) => b._id !== deletedId)
      );
      queryClient.invalidateQueries({ queryKey: queryKeys.buyers.all });
    },
  });
}

export function useUpdateBuyerStatusMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: 'active' | 'paused' | 'closed' }) =>
      updateBuyer(id, { status }),
    onSuccess: (_data, vars) => {
      queryClient.setQueryData<BuyerItem[]>(queryKeys.buyers.all, (prev) =>
        (prev || []).map((b) => (b._id === vars.id ? { ...b, status: vars.status } : b))
      );
      queryClient.invalidateQueries({ queryKey: queryKeys.buyers.all });
    },
  });
}

export function useDeletePropertyMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteProperty(id),
    onSuccess: (_data, deletedId) => {
      queryClient.setQueryData<PropertyItem[]>(queryKeys.properties.all, (prev) =>
        (prev || []).filter((p) => p._id !== deletedId)
      );
      queryClient.invalidateQueries({ queryKey: queryKeys.properties.all });
    },
  });
}

export function useUpdatePropertyStatusMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: PropertyItem['status'] }) =>
      updatePropertyStatus(id, status),
    onSuccess: (_data, vars) => {
      queryClient.setQueryData<PropertyItem[]>(queryKeys.properties.all, (prev) =>
        (prev || []).map((p) => (p._id === vars.id ? { ...p, status: vars.status } : p))
      );
      queryClient.invalidateQueries({ queryKey: queryKeys.properties.all });
    },
  });
}
