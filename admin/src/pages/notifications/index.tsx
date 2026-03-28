import { useState, useMemo } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod/v4';
import {
  useNotificationTemplates,
  useCreateTemplate,
  useUpdateTemplate,
  useNotifications,
} from '@/hooks/use-notifications';
import type { NotificationTemplate, Notification } from '@/types/notification';
import { PageHeader } from '@/components/shared/page-header';
import { DataTable, type Column } from '@/components/shared/data-table';
import { StatusBadge } from '@/components/shared/status-badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Plus, MoreHorizontal, Pencil } from 'lucide-react';
import { format } from 'date-fns';

// ─── Schema ───────────────────────────────────────────────

const templateSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  channel: z.string().min(1, 'Channel is required'),
  subject: z.string().optional(),
  body: z.string().min(1, 'Body is required'),
  is_active: z.boolean(),
});
type TemplateForm = z.infer<typeof templateSchema>;

// ─── Templates Tab ────────────────────────────────────────

function TemplatesTab() {
  const { data, isLoading } = useNotificationTemplates();
  const createTemplate = useCreateTemplate();
  const updateTemplate = useUpdateTemplate();

  const templates = (data ?? []) as NotificationTemplate[];

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<NotificationTemplate | null>(null);

  const form = useForm<TemplateForm>({
    resolver: zodResolver(templateSchema),
    defaultValues: { name: '', channel: 'email', subject: '', body: '', is_active: true },
  });

  const openCreate = () => {
    setEditTarget(null);
    form.reset({ name: '', channel: 'email', subject: '', body: '', is_active: true });
    setDialogOpen(true);
  };

  const openEdit = (tpl: NotificationTemplate) => {
    setEditTarget(tpl);
    form.reset({
      name: tpl.name,
      channel: tpl.channel,
      subject: tpl.subject ?? '',
      body: tpl.body,
      is_active: tpl.is_active,
    });
    setDialogOpen(true);
  };

  const onSubmit = (values: TemplateForm) => {
    const payload = { ...values, subject: values.subject || undefined };
    if (editTarget) {
      updateTemplate.mutate({ id: editTarget.id, data: payload }, { onSuccess: () => setDialogOpen(false) });
    } else {
      createTemplate.mutate(payload, { onSuccess: () => setDialogOpen(false) });
    }
  };

  const columns: Column<NotificationTemplate>[] = useMemo(
    () => [
      { key: 'name', header: 'Name' },
      { key: 'channel', header: 'Channel', render: (item) => <Badge variant="outline" className="capitalize">{item.channel}</Badge> },
      { key: 'subject', header: 'Subject', render: (item) => item.subject ?? '—' },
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
            </DropdownMenuContent>
          </DropdownMenu>
        ),
      },
    ],
    [],
  );

  const isSaving = createTemplate.isPending || updateTemplate.isPending;

  return (
    <>
      <div className="flex justify-end mb-4">
        <Button onClick={openCreate}><Plus className="mr-2 h-4 w-4" />New Template</Button>
      </div>

      <DataTable<NotificationTemplate & Record<string, unknown>>
        columns={columns as Column<NotificationTemplate & Record<string, unknown>>[]}
        data={templates as (NotificationTemplate & Record<string, unknown>)[]}
        loading={isLoading}
        emptyMessage="No templates found"
      />

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>{editTarget ? 'Edit Template' : 'New Template'}</DialogTitle></DialogHeader>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-2">
              <Label>Name</Label>
              <Input {...form.register('name')} />
              {form.formState.errors.name && <p className="text-sm text-destructive">{form.formState.errors.name.message}</p>}
            </div>
            <div className="space-y-2">
              <Label>Channel</Label>
              <Controller
                control={form.control}
                name="channel"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="email">Email</SelectItem>
                      <SelectItem value="sms">SMS</SelectItem>
                      <SelectItem value="push">Push</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
            </div>
            <div className="space-y-2">
              <Label>Subject</Label>
              <Input {...form.register('subject')} placeholder="Optional for SMS/Push" />
            </div>
            <div className="space-y-2">
              <Label>Body</Label>
              <Textarea rows={5} {...form.register('body')} />
              {form.formState.errors.body && <p className="text-sm text-destructive">{form.formState.errors.body.message}</p>}
            </div>
            <div className="flex items-center justify-between">
              <Label>Active</Label>
              <Controller
                control={form.control}
                name="is_active"
                render={({ field }) => <Switch checked={field.value} onCheckedChange={field.onChange} />}
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={isSaving}>{isSaving ? 'Saving...' : editTarget ? 'Update' : 'Create'}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}

// ─── Notifications Tab ────────────────────────────────────

function NotificationsTab() {
  const [page, setPage] = useState(1);
  const { data, isLoading } = useNotifications({ page, limit: 20 });

  const notifications = Array.isArray(data) ? data as Notification[] : ((data as { data: Notification[] })?.data ?? []) as Notification[];
  const pagination = !Array.isArray(data) ? (data as { pagination?: { page: number; totalPages: number; total: number } })?.pagination : undefined;

  const columns: Column<Notification>[] = useMemo(
    () => [
      { key: 'recipient', header: 'Recipient' },
      { key: 'channel', header: 'Channel', render: (item) => <Badge variant="outline" className="capitalize">{item.channel}</Badge> },
      { key: 'subject', header: 'Subject', render: (item) => item.subject ?? '—' },
      { key: 'status', header: 'Status', render: (item) => <StatusBadge status={item.status} /> },
      { key: 'sent_at', header: 'Sent At', render: (item) => item.sent_at ? format(new Date(item.sent_at), 'MMM d, yyyy') : '—' },
    ],
    [],
  );

  return (
    <DataTable<Notification & Record<string, unknown>>
      columns={columns as Column<Notification & Record<string, unknown>>[]}
      data={notifications as (Notification & Record<string, unknown>)[]}
      loading={isLoading}
      page={pagination?.page ?? page}
      totalPages={pagination?.totalPages ?? 1}
      total={pagination?.total}
      onPageChange={setPage}
      emptyMessage="No notifications found"
    />
  );
}

// ─── Main Page ────────────────────────────────────────────

function NotificationsPage() {
  const [tab, setTab] = useState('templates');

  return (
    <div className="space-y-6">
      <PageHeader title="Notifications" description="Manage templates and view sent notifications" />

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="templates">Templates</TabsTrigger>
          <TabsTrigger value="notifications">Notifications</TabsTrigger>
        </TabsList>
        <TabsContent value="templates" className="mt-6">
          <TemplatesTab />
        </TabsContent>
        <TabsContent value="notifications" className="mt-6">
          <NotificationsTab />
        </TabsContent>
      </Tabs>
    </div>
  );
}

export default NotificationsPage;
