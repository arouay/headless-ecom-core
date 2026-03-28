import { useState, useMemo } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod/v4';
import {
  useWebhooks,
  useCreateWebhook,
  useUpdateWebhook,
  useDeleteWebhook,
  useWebhookEvents,
  useTestWebhook,
} from '@/hooks/use-webhooks';
import type { WebhookEndpoint, WebhookEvent } from '@/types/webhook';
import { PageHeader } from '@/components/shared/page-header';
import { DataTable, type Column } from '@/components/shared/data-table';
import { StatusBadge } from '@/components/shared/status-badge';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { LoadingSpinner } from '@/components/shared/loading-spinner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Plus, MoreHorizontal, Pencil, Trash2, Zap, X } from 'lucide-react';
import { format } from 'date-fns';

// ─── Schema ───────────────────────────────────────────────

const webhookSchema = z.object({
  url: z.string().url('Must be a valid URL'),
  events: z.string().min(1, 'At least one event is required'),
  is_active: z.boolean(),
});
type WebhookForm = z.infer<typeof webhookSchema>;

// ─── Webhook Events Panel ─────────────────────────────────

function WebhookEventsPanel({ webhook, onClose }: { webhook: WebhookEndpoint; onClose: () => void }) {
  const { data, isLoading } = useWebhookEvents(webhook.id);
  const events = (data ?? []) as WebhookEvent[];

  return (
    <Card className="mt-4">
      <CardHeader className="flex flex-row items-center justify-between pb-3">
        <CardTitle className="text-base">Events for {webhook.url}</CardTitle>
        <Button variant="ghost" size="icon" onClick={onClose}><X className="h-4 w-4" /></Button>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <LoadingSpinner />
        ) : events.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-4">No events recorded.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Event Type</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Attempts</TableHead>
                <TableHead>Last Attempt</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {events.map((event) => (
                <TableRow key={event.id}>
                  <TableCell><Badge variant="outline">{event.event_type}</Badge></TableCell>
                  <TableCell><StatusBadge status={event.status} /></TableCell>
                  <TableCell>{event.attempts}</TableCell>
                  <TableCell>{event.last_attempt_at ? format(new Date(event.last_attempt_at), 'MMM d, yyyy') : '—'}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}

// ─── Main Page ────────────────────────────────────────────

function WebhooksPage() {
  const { data, isLoading } = useWebhooks();
  const createWebhook = useCreateWebhook();
  const updateWebhook = useUpdateWebhook();
  const deleteWebhook = useDeleteWebhook();
  const testWebhook = useTestWebhook();

  const webhooks = (data ?? []) as WebhookEndpoint[];

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<WebhookEndpoint | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<WebhookEndpoint | null>(null);
  const [expandedWebhook, setExpandedWebhook] = useState<WebhookEndpoint | null>(null);

  const form = useForm<WebhookForm>({
    resolver: zodResolver(webhookSchema),
    defaultValues: { url: '', events: '', is_active: true },
  });

  const openCreate = () => {
    setEditTarget(null);
    form.reset({ url: '', events: '', is_active: true });
    setDialogOpen(true);
  };

  const openEdit = (wh: WebhookEndpoint) => {
    setEditTarget(wh);
    form.reset({
      url: wh.url,
      events: wh.events.join('\n'),
      is_active: wh.is_active,
    });
    setDialogOpen(true);
  };

  const onSubmit = (values: WebhookForm) => {
    const events = values.events.split('\n').map((e) => e.trim()).filter(Boolean);
    if (editTarget) {
      updateWebhook.mutate(
        { id: editTarget.id, data: { url: values.url, events, is_active: values.is_active } },
        { onSuccess: () => setDialogOpen(false) },
      );
    } else {
      createWebhook.mutate(
        { url: values.url, events, is_active: values.is_active },
        { onSuccess: () => setDialogOpen(false) },
      );
    }
  };

  const handleDelete = () => {
    if (!deleteTarget) return;
    deleteWebhook.mutate(deleteTarget.id, {
      onSuccess: () => {
        setDeleteTarget(null);
        if (expandedWebhook?.id === deleteTarget.id) setExpandedWebhook(null);
      },
    });
  };

  const handleTest = (id: string) => {
    testWebhook.mutate(id);
  };

  const columns: Column<WebhookEndpoint>[] = useMemo(
    () => [
      {
        key: 'url', header: 'URL',
        render: (item) => (
          <span className="font-mono text-xs" title={item.url}>
            {item.url.length > 50 ? `${item.url.slice(0, 50)}...` : item.url}
          </span>
        ),
      },
      {
        key: 'events', header: 'Events',
        render: (item) => (
          <div className="flex flex-wrap gap-1">
            {item.events.slice(0, 3).map((e) => <Badge key={e} variant="secondary" className="text-xs">{e}</Badge>)}
            {item.events.length > 3 && <Badge variant="outline" className="text-xs">+{item.events.length - 3}</Badge>}
          </div>
        ),
      },
      {
        key: 'is_active', header: 'Active',
        render: (item) => <Badge variant={item.is_active ? 'default' : 'secondary'}>{item.is_active ? 'Active' : 'Inactive'}</Badge>,
      },
      { key: 'created_at', header: 'Created', render: (item) => format(new Date(item.created_at), 'MMM d, yyyy') },
      {
        key: 'actions', header: '', className: 'w-[80px]',
        render: (item) => (
          <DropdownMenu>
            <DropdownMenuTrigger render={<Button variant="ghost" size="icon" />}>
              <MoreHorizontal className="h-4 w-4" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => handleTest(item.id)}>
                <Zap className="mr-2 h-4 w-4" /> Test
              </DropdownMenuItem>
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

  const isSaving = createWebhook.isPending || updateWebhook.isPending;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Webhooks"
        description="Manage webhook endpoints and monitor events"
        actions={
          <Button onClick={openCreate}><Plus className="mr-2 h-4 w-4" />New Webhook</Button>
        }
      />

      <DataTable<WebhookEndpoint & Record<string, unknown>>
        columns={columns as Column<WebhookEndpoint & Record<string, unknown>>[]}
        data={webhooks as (WebhookEndpoint & Record<string, unknown>)[]}
        loading={isLoading}
        emptyMessage="No webhooks found"
        onRowClick={(item) => setExpandedWebhook(expandedWebhook?.id === item.id ? null : item as WebhookEndpoint)}
      />

      {expandedWebhook && (
        <WebhookEventsPanel webhook={expandedWebhook} onClose={() => setExpandedWebhook(null)} />
      )}

      {/* Create / Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editTarget ? 'Edit Webhook' : 'New Webhook'}</DialogTitle></DialogHeader>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-2">
              <Label>URL</Label>
              <Input {...form.register('url')} placeholder="https://example.com/webhook" />
              {form.formState.errors.url && <p className="text-sm text-destructive">{form.formState.errors.url.message}</p>}
            </div>
            <div className="space-y-2">
              <Label>Events (one per line)</Label>
              <Textarea rows={4} {...form.register('events')} placeholder={"order.created\norder.updated\npayment.completed"} />
              {form.formState.errors.events && <p className="text-sm text-destructive">{form.formState.errors.events.message}</p>}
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

      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete Webhook"
        description={`Are you sure you want to delete the webhook for "${deleteTarget?.url}"? This action cannot be undone.`}
        onConfirm={handleDelete}
        loading={deleteWebhook.isPending}
      />
    </div>
  );
}

export default WebhooksPage;
