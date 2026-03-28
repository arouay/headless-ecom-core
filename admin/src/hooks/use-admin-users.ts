import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { adminUsersService } from '@/services/admin-users.service';
import type { CreateAdminUserInput, UpdateAdminUserInput } from '@/services/admin-users.service';

export function useAdminUsers() {
  return useQuery({ queryKey: ['admin-users'], queryFn: adminUsersService.list });
}

export function useAdminUser(id: string) {
  return useQuery({ queryKey: ['admin-users', id], queryFn: () => adminUsersService.get(id), enabled: !!id });
}

export function useCreateAdminUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateAdminUserInput) => adminUsersService.create(data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-users'] }),
  });
}

export function useUpdateAdminUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateAdminUserInput }) => adminUsersService.update(id, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-users'] }),
  });
}

export function useDeleteAdminUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => adminUsersService.delete(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-users'] }),
  });
}
