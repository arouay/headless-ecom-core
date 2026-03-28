import { useState, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod/v4';
import {
  usePricebookEntries,
  useCreateEntry,
  useUpdateEntry,
  useDeleteEntry,
} from '@/hooks/use-pricing';
import type { PricebookEntry } from '@/types/pricing';
import { PageHeader } from '@/components/shared/page-header';
import { DataTable, type Column } from '@/components/shared/data-table';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { LoadingSpinner } from '@/components/shared/loading-spinner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { ArrowLeft, Plus, MoreHorizontal, Pencil, Trash2 } from 'lucide-react';
import { format } from 'date-fns';

const formatMAD = (amount: number) =>
  new Intl.NumberFormat('fr-MA', { style: 'currency', currency: 'MAD' }).format(amount);

const entrySchema = z.object({
  variant_id: z.string().min(1, 'Variant ID is required'),
  price: z.coerce.number().min(0, 'Price must be 0 or greater'),
  min_quantity: z.coerce.number().min(1, 'Min quantity must be at least 1'),
  starts_at: z.string().optional(),
  ends_at: z.string().optional(),
});

type EntryForm = z.infer<typeof entrySchema>;

function PricebookEntriesPage() {
  const { id: pricebookId } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const { data, isLoading } = usePricebookEntries(pricebookId!);
  const createEntry = useCreateEntry();
  const updateEntry = useUpdateEntry();
  const deleteEntry = useDeleteEntry();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<PricebookEntry | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<PricebookEntry | null>(null);

  const entries = (data ?? []) as PricebookEntry[];

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<EntryForm>({
    resolver: zodResolver(entrySchema) as any,
    defaultValues: { variant_id: '', price: 0, min_quantity: 1, starts_at: '', ends_at: '' },
  });

  const openCreate = () => {
    setEditingEntry(null);
    reset({ variant_id: '', price: 0, min_quantity: 1, starts_at: '', ends_at: '' });
    setDialogOpen(true);
  };

  const openEdit = (entry: PricebookEntry) => {
    setEditingEntry(entry);
    reset({
      variant_id: entry.variant_id,
      price: entry.price,
      min_quantity: entry.min_quantity,
      starts_at: entry.starts_at ? entry.starts_at.slice(0, 10) : '',
      ends_at: entry.ends_at ? entry.ends_at.slice(0, 10) : '',
    });
    setDialogOpen(true);
  };

  const onSubmit = (values: EntryForm) => {
    if (!pricebookId) return;
    const payload = {
      variant_id: values.variant_id,
      price: values.price,
      min_quantity: values.min_quantity,
      starts_at: values.starts_at || undefined,
      ends_at: values.ends_at || undefined,
    };

    if (editingEntry) {
      updateEntry.mutate(
        { pricebookId, entryId: editingEntry.id, data: payload },
        { onSuccess: () => setDialogOpen(false) },
      );
    } else {
      createEntry.mutate(
        { pricebookId, data: payload },
        { onSuccess: () => setDialogOpen(false) },
      );
    }
  };

  const handleDelete = () => {
    if (!deleteTarget || !pricebookId) return;
    deleteEntry.mutate(
      { pricebookId, entryId: deleteTarget.id },
      { onSuccess: () => setDeleteTarget(null) },
    );
  };

  const isSaving = createEntry.isPending || updateEntry.isPending;

  const columns: Column<PricebookEntry>[] = useMemo(
    () => [
      { key: 'variant_sku', header: 'Variant SKU', render: (item) => item.variant_sku || item.variant_id },
      { key: 'product_name', header: 'Product', render: (item) => item.product_name || '—' },
      {
        key: 'price',
        header: 'Price',
        render: (item) => formatMAD(item.price),
      },
      { key: 'min_quantity', header: 'Min Qty', render: (item) => String(item.min_quantity) },
      {
        key: 'starts_at',
        header: 'Starts At',
        render: (item) => item.starts_at ? format(new Date(item.starts_at), 'MMM d, yyyy') : '—',
      },
      {
        key: 'ends_at',
        header: 'Ends At',
        render: (item) => item.ends_at ? format(new Date(item.ends_at), 'MMM d, yyyy') : '—',
      },
      {
        key: 'actions',
        header: '',
        className: 'w-[60px]',
        render: (item) => (
          <DropdownMenu>
            <DropdownMenuTrigger render={<Button variant="ghost" size="icon" />}>
              <MoreHorizontal className="h-4 w-4" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => openEdit(item)}>
                <Pencil className="mr-2 h-4 w-4" />
                Edit
              </DropdownMenuItem>
              <DropdownMenuItem
                className="text-destructive"
                onClick={() => setDeleteTarget(item)}
              >
                <Trash2 className="mr-2 h-4 w-4" />
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ),
      },
    ],
    [],
  );

  if (isLoading) return <LoadingSpinner />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Pricebook Entries"
        description="Manage pricing entries for this pricebook"
        actions={
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={() => navigate('/pricing')}>
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Pricebooks
            </Button>
            <Button onClick={openCreate}>
              <Plus className="mr-2 h-4 w-4" />
              New Entry
            </Button>
          </div>
        }
      />

      <DataTable<PricebookEntry & Record<string, unknown>>
        columns={columns as Column<PricebookEntry & Record<string, unknown>>[]}
        data={entries as (PricebookEntry & Record<string, unknown>)[]}
        loading={isLoading}
        emptyMessage="No pricing entries found"
      />

      {/* Create / Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingEntry ? 'Edit Entry' : 'New Entry'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="entry-variant">Variant ID</Label>
              <Input
                id="entry-variant"
                {...register('variant_id')}
                disabled={!!editingEntry}
              />
              {errors.variant_id && (
                <p className="text-sm text-destructive">{errors.variant_id.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="entry-price">Price (MAD)</Label>
              <Input
                id="entry-price"
                type="number"
                step="0.01"
                min={0}
                {...register('price', { valueAsNumber: true })}
              />
              {errors.price && (
                <p className="text-sm text-destructive">{errors.price.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="entry-min-qty">Min Quantity</Label>
              <Input
                id="entry-min-qty"
                type="number"
                min={1}
                {...register('min_quantity', { valueAsNumber: true })}
              />
              {errors.min_quantity && (
                <p className="text-sm text-destructive">{errors.min_quantity.message}</p>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="entry-starts">Starts At</Label>
                <Input id="entry-starts" type="date" {...register('starts_at')} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="entry-ends">Ends At</Label>
                <Input id="entry-ends" type="date" {...register('ends_at')} />
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSaving}>
                {isSaving ? 'Saving...' : editingEntry ? 'Update' : 'Create'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirm */}
      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete Entry"
        description={`Are you sure you want to delete the entry for "${deleteTarget?.variant_sku || deleteTarget?.variant_id}"? This action cannot be undone.`}
        onConfirm={handleDelete}
        loading={deleteEntry.isPending}
      />
    </div>
  );
}

export default PricebookEntriesPage;
