import { useState, useMemo } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod/v4';
import {
  useCampaigns,
  useCreateCampaign,
  useUpdateCampaign,
  useDeleteCampaign,
  useAddCampaignProduct,
  useRemoveCampaignProduct,
} from '@/hooks/use-campaigns';
import type { Campaign, CampaignProduct } from '@/types/campaign';
import { PageHeader } from '@/components/shared/page-header';
import { DataTable, type Column } from '@/components/shared/data-table';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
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
import { Plus, MoreHorizontal, Pencil, Trash2, X } from 'lucide-react';
import { format } from 'date-fns';

// ─── Schemas ──────────────────────────────────────────────

const campaignSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  description: z.string().optional(),
  banner_url: z.string().optional(),
  starts_at: z.string().optional(),
  ends_at: z.string().optional(),
  is_active: z.boolean(),
});
type CampaignForm = z.infer<typeof campaignSchema>;

const addProductSchema = z.object({
  product_id: z.string().min(1, 'Product ID is required'),
  sort_order: z.coerce.number().min(0).optional(),
});
type AddProductForm = z.infer<typeof addProductSchema>;

// ─── Campaign Detail Panel ────────────────────────────────

function CampaignDetailPanel({ campaign, onClose }: { campaign: Campaign; onClose: () => void }) {
  const addProduct = useAddCampaignProduct();
  const removeProduct = useRemoveCampaignProduct();
  const [removeTarget, setRemoveTarget] = useState<CampaignProduct | null>(null);

  const products = campaign.products ?? [];

  const form = useForm<AddProductForm>({
    resolver: zodResolver(addProductSchema) as any,
    defaultValues: { product_id: '', sort_order: 0 },
  });

  const onAddProduct = (values: AddProductForm) => {
    addProduct.mutate(
      { campaignId: campaign.id, data: { product_id: values.product_id, sort_order: values.sort_order } },
      { onSuccess: () => form.reset({ product_id: '', sort_order: 0 }) },
    );
  };

  const handleRemove = () => {
    if (!removeTarget) return;
    removeProduct.mutate(
      { campaignId: campaign.id, productId: removeTarget.product_id },
      { onSuccess: () => setRemoveTarget(null) },
    );
  };

  return (
    <Card className="mt-4">
      <CardHeader className="flex flex-row items-center justify-between pb-3">
        <CardTitle className="text-base">Products in &quot;{campaign.name}&quot;</CardTitle>
        <Button variant="ghost" size="icon" onClick={onClose}><X className="h-4 w-4" /></Button>
      </CardHeader>
      <CardContent className="space-y-4">
        <form onSubmit={form.handleSubmit(onAddProduct)} className="flex items-end gap-3">
          <div className="space-y-1 flex-1">
            <Label className="text-xs">Product ID</Label>
            <Input {...form.register('product_id')} placeholder="Enter product ID" />
          </div>
          <div className="space-y-1 w-24">
            <Label className="text-xs">Sort Order</Label>
            <Input type="number" {...form.register('sort_order')} />
          </div>
          <Button type="submit" size="sm" disabled={addProduct.isPending}>
            {addProduct.isPending ? 'Adding...' : 'Add'}
          </Button>
        </form>

        {products.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-4">No products in this campaign.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Product Name</TableHead>
                <TableHead>Sort Order</TableHead>
                <TableHead className="w-[60px]" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {products.map((p) => (
                <TableRow key={p.product_id}>
                  <TableCell>{p.product_name}</TableCell>
                  <TableCell>{p.sort_order}</TableCell>
                  <TableCell>
                    <Button variant="ghost" size="icon" onClick={() => setRemoveTarget(p)}>
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}

        <ConfirmDialog
          open={!!removeTarget}
          onOpenChange={(open) => !open && setRemoveTarget(null)}
          title="Remove Product"
          description={`Remove "${removeTarget?.product_name}" from this campaign?`}
          onConfirm={handleRemove}
          loading={removeProduct.isPending}
        />
      </CardContent>
    </Card>
  );
}

// ─── Main Page ────────────────────────────────────────────

function CampaignsPage() {
  const { data, isLoading } = useCampaigns();
  const createCampaign = useCreateCampaign();
  const updateCampaign = useUpdateCampaign();
  const deleteCampaign = useDeleteCampaign();

  const campaigns = (data ?? []) as Campaign[];

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<Campaign | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Campaign | null>(null);
  const [selectedCampaign, setSelectedCampaign] = useState<Campaign | null>(null);

  const form = useForm<CampaignForm>({
    resolver: zodResolver(campaignSchema),
    defaultValues: { name: '', description: '', banner_url: '', starts_at: '', ends_at: '', is_active: true },
  });

  const openCreate = () => {
    setEditTarget(null);
    form.reset({ name: '', description: '', banner_url: '', starts_at: '', ends_at: '', is_active: true });
    setDialogOpen(true);
  };

  const openEdit = (campaign: Campaign) => {
    setEditTarget(campaign);
    form.reset({
      name: campaign.name,
      description: campaign.description ?? '',
      banner_url: campaign.banner_url ?? '',
      starts_at: campaign.starts_at ? campaign.starts_at.slice(0, 10) : '',
      ends_at: campaign.ends_at ? campaign.ends_at.slice(0, 10) : '',
      is_active: campaign.is_active,
    });
    setDialogOpen(true);
  };

  const onSubmit = (values: CampaignForm) => {
    const payload = {
      ...values,
      description: values.description || undefined,
      banner_url: values.banner_url || undefined,
      starts_at: values.starts_at || undefined,
      ends_at: values.ends_at || undefined,
    };
    if (editTarget) {
      updateCampaign.mutate({ id: editTarget.id, data: payload }, { onSuccess: () => setDialogOpen(false) });
    } else {
      createCampaign.mutate(payload, { onSuccess: () => setDialogOpen(false) });
    }
  };

  const handleDelete = () => {
    if (!deleteTarget) return;
    deleteCampaign.mutate(deleteTarget.id, { onSuccess: () => { setDeleteTarget(null); if (selectedCampaign?.id === deleteTarget.id) setSelectedCampaign(null); } });
  };

  const columns: Column<Campaign>[] = useMemo(
    () => [
      { key: 'name', header: 'Name' },
      { key: 'slug', header: 'Slug' },
      {
        key: 'is_active', header: 'Active',
        render: (item) => <Badge variant={item.is_active ? 'default' : 'secondary'}>{item.is_active ? 'Active' : 'Inactive'}</Badge>,
      },
      {
        key: 'starts_at', header: 'Start Date',
        render: (item) => item.starts_at ? format(new Date(item.starts_at), 'MMM d, yyyy') : '—',
      },
      {
        key: 'ends_at', header: 'End Date',
        render: (item) => item.ends_at ? format(new Date(item.ends_at), 'MMM d, yyyy') : '—',
      },
      {
        key: 'products', header: 'Products',
        render: (item) => <Badge variant="secondary">{item.products?.length ?? 0}</Badge>,
      },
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

  const isSaving = createCampaign.isPending || updateCampaign.isPending;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Campaigns"
        description="Manage marketing campaigns"
        actions={
          <Button onClick={openCreate}><Plus className="mr-2 h-4 w-4" />New Campaign</Button>
        }
      />

      <DataTable<Campaign & Record<string, unknown>>
        columns={columns as Column<Campaign & Record<string, unknown>>[]}
        data={campaigns as (Campaign & Record<string, unknown>)[]}
        loading={isLoading}
        emptyMessage="No campaigns found"
        onRowClick={(item) => setSelectedCampaign(selectedCampaign?.id === item.id ? null : item as Campaign)}
      />

      {selectedCampaign && (
        <CampaignDetailPanel
          campaign={selectedCampaign}
          onClose={() => setSelectedCampaign(null)}
        />
      )}

      {/* Create / Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>{editTarget ? 'Edit Campaign' : 'New Campaign'}</DialogTitle></DialogHeader>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-2">
              <Label>Name</Label>
              <Input {...form.register('name')} />
              {form.formState.errors.name && <p className="text-sm text-destructive">{form.formState.errors.name.message}</p>}
            </div>
            <div className="space-y-2">
              <Label>Description</Label>
              <Textarea rows={3} {...form.register('description')} />
            </div>
            <div className="space-y-2">
              <Label>Banner URL</Label>
              <Input {...form.register('banner_url')} placeholder="https://..." />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Starts At</Label>
                <Input type="date" {...form.register('starts_at')} />
              </div>
              <div className="space-y-2">
                <Label>Ends At</Label>
                <Input type="date" {...form.register('ends_at')} />
              </div>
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
        title="Delete Campaign"
        description={`Are you sure you want to delete "${deleteTarget?.name}"? This action cannot be undone.`}
        onConfirm={handleDelete}
        loading={deleteCampaign.isPending}
      />
    </div>
  );
}

export default CampaignsPage;
