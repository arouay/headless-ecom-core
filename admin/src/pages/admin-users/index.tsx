import { useState, useMemo } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod/v4';
import {
  useAdminUsers,
  useCreateAdminUser,
  useUpdateAdminUser,
  useDeleteAdminUser,
} from '@/hooks/use-admin-users';
import type { AdminUser, AdminRole } from '@/types/auth';
import { PageHeader } from '@/components/shared/page-header';
import { DataTable, type Column } from '@/components/shared/data-table';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Plus, MoreHorizontal, Pencil, Trash2 } from 'lucide-react';
import { format } from 'date-fns';

const ROLES: { value: AdminRole; label: string }[] = [
  { value: 'super_admin', label: 'Super Admin' },
  { value: 'admin', label: 'Admin' },
  { value: 'editor', label: 'Editor' },
  { value: 'viewer', label: 'Viewer' },
];

const roleBadgeVariant = (role: AdminRole) => {
  switch (role) {
    case 'super_admin': return 'destructive' as const;
    case 'admin': return 'default' as const;
    default: return 'secondary' as const;
  }
};

// ─── Schemas ──────────────────────────────────────────────

const createSchema = z.object({
  email: z.string().email('Invalid email'),
  password: z.string().min(6, 'Minimum 6 characters'),
  first_name: z.string().min(1, 'First name is required'),
  last_name: z.string().min(1, 'Last name is required'),
  role: z.string().min(1, 'Role is required'),
});
type CreateForm = z.infer<typeof createSchema>;

const editSchema = z.object({
  first_name: z.string().min(1, 'First name is required'),
  last_name: z.string().min(1, 'Last name is required'),
  role: z.string().min(1, 'Role is required'),
  is_active: z.boolean(),
});
type EditForm = z.infer<typeof editSchema>;

// ─── Main Page ────────────────────────────────────────────

function AdminUsersPage() {
  const { data, isLoading } = useAdminUsers();
  const createUser = useCreateAdminUser();
  const updateUser = useUpdateAdminUser();
  const deleteUser = useDeleteAdminUser();

  const users = (data ?? []) as AdminUser[];

  const [createOpen, setCreateOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<AdminUser | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminUser | null>(null);

  const createForm = useForm<CreateForm>({
    resolver: zodResolver(createSchema),
    defaultValues: { email: '', password: '', first_name: '', last_name: '', role: 'viewer' },
  });

  const editForm = useForm<EditForm>({
    resolver: zodResolver(editSchema),
    defaultValues: { first_name: '', last_name: '', role: 'viewer', is_active: true },
  });

  const openCreate = () => {
    createForm.reset({ email: '', password: '', first_name: '', last_name: '', role: 'viewer' });
    setCreateOpen(true);
  };

  const openEdit = (user: AdminUser) => {
    setEditTarget(user);
    editForm.reset({
      first_name: user.first_name,
      last_name: user.last_name,
      role: user.role,
      is_active: user.is_active,
    });
  };

  const onCreateSubmit = (values: CreateForm) => {
    createUser.mutate(values, { onSuccess: () => setCreateOpen(false) });
  };

  const onEditSubmit = (values: EditForm) => {
    if (!editTarget) return;
    updateUser.mutate(
      { id: editTarget.id, data: values },
      { onSuccess: () => setEditTarget(null) },
    );
  };

  const handleDelete = () => {
    if (!deleteTarget) return;
    deleteUser.mutate(deleteTarget.id, { onSuccess: () => setDeleteTarget(null) });
  };

  const columns: Column<AdminUser>[] = useMemo(
    () => [
      { key: 'name', header: 'Name', render: (item) => `${item.first_name} ${item.last_name}` },
      { key: 'email', header: 'Email' },
      {
        key: 'role', header: 'Role',
        render: (item) => (
          <Badge variant={roleBadgeVariant(item.role)} className="capitalize">
            {item.role.replace(/_/g, ' ')}
          </Badge>
        ),
      },
      {
        key: 'is_active', header: 'Active',
        render: (item) => <Badge variant={item.is_active ? 'default' : 'secondary'}>{item.is_active ? 'Active' : 'Inactive'}</Badge>,
      },
      { key: 'created_at', header: 'Created', render: (item) => format(new Date(item.created_at), 'MMM d, yyyy') },
      {
        key: 'actions', header: '', className: 'w-[60px]',
        render: (item) => (
          <DropdownMenu>
            <DropdownMenuTrigger render={<Button variant="ghost" size="icon" />}>
              <MoreHorizontal className="h-4 w-4" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => openEdit(item)}>
                <Pencil className="mr-2 h-4 w-4" /> Edit
              </DropdownMenuItem>
              <DropdownMenuItem className="text-destructive" onClick={() => setDeleteTarget(item)}>
                <Trash2 className="mr-2 h-4 w-4" /> Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ),
      },
    ],
    [],
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Admin Users"
        description="Manage admin user accounts and roles"
        actions={
          <Button onClick={openCreate}><Plus className="mr-2 h-4 w-4" />New User</Button>
        }
      />

      <DataTable<AdminUser & Record<string, unknown>>
        columns={columns as Column<AdminUser & Record<string, unknown>>[]}
        data={users as (AdminUser & Record<string, unknown>)[]}
        loading={isLoading}
        emptyMessage="No admin users found"
      />

      {/* Create Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>New Admin User</DialogTitle></DialogHeader>
          <form onSubmit={createForm.handleSubmit(onCreateSubmit)} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>First Name</Label>
                <Input {...createForm.register('first_name')} />
                {createForm.formState.errors.first_name && <p className="text-sm text-destructive">{createForm.formState.errors.first_name.message}</p>}
              </div>
              <div className="space-y-2">
                <Label>Last Name</Label>
                <Input {...createForm.register('last_name')} />
                {createForm.formState.errors.last_name && <p className="text-sm text-destructive">{createForm.formState.errors.last_name.message}</p>}
              </div>
            </div>
            <div className="space-y-2">
              <Label>Email</Label>
              <Input type="email" {...createForm.register('email')} />
              {createForm.formState.errors.email && <p className="text-sm text-destructive">{createForm.formState.errors.email.message}</p>}
            </div>
            <div className="space-y-2">
              <Label>Password</Label>
              <Input type="password" {...createForm.register('password')} />
              {createForm.formState.errors.password && <p className="text-sm text-destructive">{createForm.formState.errors.password.message}</p>}
            </div>
            <div className="space-y-2">
              <Label>Role</Label>
              <Controller
                control={createForm.control}
                name="role"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger><SelectValue placeholder="Select role" /></SelectTrigger>
                    <SelectContent>
                      {ROLES.map((r) => (
                        <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={createUser.isPending}>
                {createUser.isPending ? 'Creating...' : 'Create'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={!!editTarget} onOpenChange={(open) => !open && setEditTarget(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Edit Admin User</DialogTitle></DialogHeader>
          <form onSubmit={editForm.handleSubmit(onEditSubmit)} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>First Name</Label>
                <Input {...editForm.register('first_name')} />
                {editForm.formState.errors.first_name && <p className="text-sm text-destructive">{editForm.formState.errors.first_name.message}</p>}
              </div>
              <div className="space-y-2">
                <Label>Last Name</Label>
                <Input {...editForm.register('last_name')} />
                {editForm.formState.errors.last_name && <p className="text-sm text-destructive">{editForm.formState.errors.last_name.message}</p>}
              </div>
            </div>
            <div className="space-y-2">
              <Label>Role</Label>
              <Controller
                control={editForm.control}
                name="role"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {ROLES.map((r) => (
                        <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>
            <div className="flex items-center justify-between">
              <Label>Active</Label>
              <Controller
                control={editForm.control}
                name="is_active"
                render={({ field }) => <Switch checked={field.value} onCheckedChange={field.onChange} />}
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setEditTarget(null)}>Cancel</Button>
              <Button type="submit" disabled={updateUser.isPending}>
                {updateUser.isPending ? 'Saving...' : 'Update'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete confirm */}
      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete Admin User"
        description={`Are you sure you want to delete "${deleteTarget?.first_name} ${deleteTarget?.last_name}"? This action cannot be undone.`}
        onConfirm={handleDelete}
        loading={deleteUser.isPending}
      />
    </div>
  );
}

export default AdminUsersPage;
