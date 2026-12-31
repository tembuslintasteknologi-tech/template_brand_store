import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/session';

export interface BranchAccount {
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
  status: string;
  branchId: string | null;
  branchName: string | null;
  branchCode: string | null;
  createdAt: string;
}

export interface BranchAccountList {
  accounts: BranchAccount[];
  total: number;
  limit: number;
  offset: number;
}

export interface StoreBranch {
  id: string;
  code: string;
  name: string;
  city?: string | null;
  type?: string | null;
  isActive?: boolean | null;
}

export interface CreateBranchAccountInput {
  email: string;
  fullName: string;
  password: string;
  branchId: string;
  phone?: string;
}

export interface UpdateBranchAccountInput {
  fullName?: string;
  branchId?: string;
  status?: 'active' | 'suspended';
  password?: string;
}

export function useBranchAccounts(enabled = true) {
  return useQuery({
    queryKey: ['admin', 'branch-accounts'],
    enabled,
    queryFn: async () =>
      (await api.get<BranchAccountList>('/admin/branch-accounts?limit=100')).data,
  });
}

export function useStoreBranches(enabled = true) {
  return useQuery({
    queryKey: ['admin', 'store-branches'],
    enabled,
    queryFn: async () => (await api.get<StoreBranch[]>('/admin/branches')).data,
  });
}

export function useCreateBranchAccount() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: CreateBranchAccountInput) =>
      (await api.post<BranchAccount>('/admin/branch-accounts', input)).data,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin', 'branch-accounts'] });
    },
  });
}

export function useUpdateBranchAccount() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, patch }: { id: string; patch: UpdateBranchAccountInput }) =>
      (await api.patch<BranchAccount>(`/admin/branch-accounts/${encodeURIComponent(id)}`, patch))
        .data,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin', 'branch-accounts'] });
    },
  });
}
