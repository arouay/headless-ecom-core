import { useState, useMemo } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod/v4';
import {
  useAnnouncements,
  useCreateAnnouncement,
  useUpdateAnnouncement,
  useDeleteAnnouncement,
} from '@/hooks/use-announcements';
import { useMarkets } from '@/hooks/use-markets';
import type { Announcement } from '@/types/announcement';
import type { Market } from '@/types/market';
import { DataTable, type Column } from '@/components/shared/data-table';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Plus, MoreHorizontal, Pencil, Trash2 } from 'lucide-react';

const ALL_MARKETS = '__all__';
const ALL_LANGUAGES = '__all__';

const schema = z.object({
  message: z.string().min(1, 'Message is required').max(500),
  is_active: z.boolean(),
  market_id: z.string(),
  language_code: z.string(),
  display_order: z.number().int().min(0),
  cycle_interval_ms: z.number().int().min(1000).max(60000),
});

type FormValues = z.infer<typeof schema>;

const defaultValues: FormValues = {
  message: '',
  is_active: true,
  market_id: ALL_MARKETS,
  language_code: ALL_LANGUAGES,
  display_order: 0,
  cycle_interval_ms: 5000,
};

export default function AnnouncementsPage() {
  const { data, isLoading } = useAnnouncements();
  const { data: marketsData } = useMarkets();
  const createAnnouncement = useCreateAnnouncement();
  const updateAnnouncement = useUpdateAnnouncement();
  const deleteAnnouncement = useDeleteAnnouncement();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<Announcement | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Announcement | null>(null);

  const announcements = (data ?? []) as Announcement[];
  const markets = (marketsData ?? []) as Market[];

  // Languages available across all markets, deduped
  const availableLanguages = useMemo(() => {
    const codes = new Set<string>();
    markets.forEach((m) => m.languages.forEach((l) => codes.add(l.language_code)));
    return Array.from(codes).sort();
  }, [markets]);

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues,
  });

  const openCreate = () => {
    setEditTarget(null);
    form.reset(defaultValues);
    setDialogOpen(true);
  };

  const openEdit = (announcement: Announcement) => {
    setEditTarget(announcement);
    form.reset({
      message: announcement.message,
      is_active: announcement.is_active,
      market_id: announcement.market_id ?? ALL_MARKETS,
      language_code: announcement.language_code ?? ALL_LANGUAGES,
      display_order: announcement.display_order,
      cycle_interval_ms: announcement.cycle_interval_ms,
    });
    setDialogOpen(true);
  };

  const onSubmit = (values: FormValues) => {
    const payload = {
      message: values.message,
      is_active: values.is_active,
      market_id: values.market_id === ALL_MARKETS ? null : values.market_id,
      language_code: values.language_code === ALL_LANGUAGES ? null : values.language_code,
      display_order: values.display_order,
      cycle_interval_ms: values.cycle_interval_ms,
    };

    if (editTarget) {
      updateAnnouncement.mutate(
        { id: editTarget.id, data: payload },
        { onSuccess: () => setDialogOpen(false) },
      );
    } else {
      createAnnouncement.mutate(payload, { onSuccess: () => setDialogOpen(false) });
    }
  };

  const handleDelete = () => {
    if (!deleteTarget) return;
    deleteAnnouncement.mutate(deleteTarget.id, { onSuccess: () => setDeleteTarget(null) });
  };

  const marketLabel = (id: string | null) => {
    if (!id) return 'All markets';
    const m = markets.find((x) => x.id === id);
    return m ? m.name : id.slice(0, 8);
  };

  const columns: Column<Announcement>[] = useMemo(
    () => [
      {
        key: 'display_order',
        header: 'Order',
        className: 'w-[60px]',
        render: (item) => <Badge variant="outline">{item.display_order}</Badge>,
      },
      {
        key: 'message',
        header: 'Message',
        render: (item) => <span className="truncate max-w-md">{item.message}</span>,
      },
      {
        key: 'market_id',
        header: 'Market',
        render: (item) => <Badge variant="secondary">{marketLabel(item.market_id)}</Badge>,
      },
      {
        key: 'language_code',
        header: 'Language',
        render: (item) => (
          <Badge variant="secondary" className="uppercase">
            {item.language_code ?? 'All'}
          </Badge>
        ),
      },
      {
        key: 'cycle_interval_ms',
        header: 'Interval',
        render: (item) => `${(item.cycle_interval_ms / 1000).toFixed(1)}s`,
      },
      {
        key: 'is_active',
        header: 'Status',
        render: (item) => (
          <Badge variant={item.is_active ? 'default' : 'secondary'}>
            {item.is_active ? 'Active' : 'Inactive'}
          </Badge>
        ),
      },
      {
        key: 'actions',
        header: '',
        className: 'w-[80px]',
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
    [markets],
  );

  const isSaving = createAnnouncement.isPending || updateAnnouncement.isPending;

  return (
    <>
      <div className="flex justify-end mb-4">
        <Button onClick={openCreate}>
          <Plus className="mr-2 h-4 w-4" />
          New Announcement
        </Button>
      </div>

      <DataTable<Announcement & Record<string, unknown>>
        columns={columns as Column<Announcement & Record<string, unknown>>[]}
        data={announcements as (Announcement & Record<string, unknown>)[]}
        loading={isLoading}
        emptyMessage="No announcements yet"
      />

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editTarget ? 'Edit Announcement' : 'New Announcement'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-2">
              <Label>Message</Label>
              <Input {...form.register('message')} placeholder="Free shipping on orders over 50€" />
              {form.formState.errors.message && (
                <p className="text-sm text-destructive">{form.formState.errors.message.message}</p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Market</Label>
                <Controller
                  control={form.control}
                  name="market_id"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value={ALL_MARKETS}>All markets</SelectItem>
                        {markets.map((m) => (
                          <SelectItem key={m.id} value={m.id}>
                            {m.name} ({m.code.toUpperCase()})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>

              <div className="space-y-2">
                <Label>Language</Label>
                <Controller
                  control={form.control}
                  name="language_code"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value={ALL_LANGUAGES}>All languages</SelectItem>
                        {availableLanguages.map((code) => (
                          <SelectItem key={code} value={code}>
                            {code.toUpperCase()}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Display order</Label>
                <Input type="number" min={0} {...form.register('display_order', { valueAsNumber: true })} />
              </div>
              <div className="space-y-2">
                <Label>Cycle interval (ms)</Label>
                <Input
                  type="number"
                  min={1000}
                  max={60000}
                  step={500}
                  {...form.register('cycle_interval_ms', { valueAsNumber: true })}
                />
              </div>
            </div>

            <div className="flex items-center justify-between rounded-md border p-3">
              <Label htmlFor="is_active">Active</Label>
              <Controller
                control={form.control}
                name="is_active"
                render={({ field }) => (
                  <Switch id="is_active" checked={field.value} onCheckedChange={field.onChange} />
                )}
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSaving}>
                {editTarget ? 'Save changes' : 'Create'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete announcement?"
        description="This action cannot be undone."
        variant="destructive"
        onConfirm={handleDelete}
        loading={deleteAnnouncement.isPending}
      />
    </>
  );
}
