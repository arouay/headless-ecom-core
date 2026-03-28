import { useState, useMemo } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod/v4';
import {
  useLocations,
  useCreateLocation,
  useUpdateLocation,
  useInventoryItems,
  useAdjustStock,
} from '@/hooks/use-inventory';
import type { InventoryLocation, InventoryItem } from '@/types/inventory';
import { PageHeader } from '@/components/shared/page-header';
import { DataTable, type Column } from '@/components/shared/data-table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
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
import { Checkbox } from '@/components/ui/checkbox';
import { Textarea } from '@/components/ui/textarea';
import { Plus, MoreHorizontal, Pencil, Package } from 'lucide-react';
import { format } from 'date-fns';

// Location form schema
const locationSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  address: z.string().optional(),
  is_active: z.boolean(),
});

type LocationForm = z.infer<typeof locationSchema>;

// Stock adjustment schema
const adjustStockSchema = z.object({
  adjustment: z.coerce.number().refine((n) => n !== 0, 'Adjustment cannot be zero'),
  reason: z.string().optional(),
});

type AdjustStockForm = z.infer<typeof adjustStockSchema>;

function InventoryPage() {
  const [tab, setTab] = useState('locations');

  return (
    <div className="space-y-6">
      <PageHeader title="Inventory" description="Manage locations and stock levels" />
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="locations">Locations</TabsTrigger>
          <TabsTrigger value="stock">Stock</TabsTrigger>
        </TabsList>
        <TabsContent value="locations" className="mt-6">
          <LocationsTab />
        </TabsContent>
        <TabsContent value="stock" className="mt-6">
          <StockTab />
        </TabsContent>
      </Tabs>
    </div>
  );
}

/* ─── Locations Tab ──────────────────────────────────────── */

function LocationsTab() {
  const { data, isLoading } = useLocations();
  const createLocation = useCreateLocation();
  const updateLocation = useUpdateLocation();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingLocation, setEditingLocation] = useState<InventoryLocation | null>(null);

  const locations = (data ?? []) as InventoryLocation[];

  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors },
  } = useForm<LocationForm>({
    resolver: zodResolver(locationSchema),
    defaultValues: { name: '', address: '', is_active: true },
  });

  const openCreate = () => {
    setEditingLocation(null);
    reset({ name: '', address: '', is_active: true });
    setDialogOpen(true);
  };

  const openEdit = (location: InventoryLocation) => {
    setEditingLocation(location);
    reset({
      name: location.name,
      address: location.address ?? '',
      is_active: location.is_active,
    });
    setDialogOpen(true);
  };

  const onSubmit = (values: LocationForm) => {
    const payload = { ...values, address: values.address || undefined };
    if (editingLocation) {
      updateLocation.mutate(
        { id: editingLocation.id, data: payload },
        { onSuccess: () => setDialogOpen(false) },
      );
    } else {
      createLocation.mutate(payload, {
        onSuccess: () => setDialogOpen(false),
      });
    }
  };

  const isSaving = createLocation.isPending || updateLocation.isPending;

  const columns: Column<InventoryLocation>[] = useMemo(
    () => [
      { key: 'name', header: 'Name' },
      { key: 'address', header: 'Address', render: (item) => item.address || '—' },
      {
        key: 'is_active',
        header: 'Active',
        render: (item) => (
          <Badge variant={item.is_active ? 'default' : 'secondary'}>
            {item.is_active ? 'Active' : 'Inactive'}
          </Badge>
        ),
      },
      {
        key: 'created_at',
        header: 'Created',
        render: (item) => format(new Date(item.created_at), 'MMM d, yyyy'),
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
            </DropdownMenuContent>
          </DropdownMenu>
        ),
      },
    ],
    [],
  );

  return (
    <>
      <div className="mb-4 flex justify-end">
        <Button onClick={openCreate}>
          <Plus className="mr-2 h-4 w-4" />
          New Location
        </Button>
      </div>

      <DataTable<InventoryLocation & Record<string, unknown>>
        columns={columns as Column<InventoryLocation & Record<string, unknown>>[]}
        data={locations as (InventoryLocation & Record<string, unknown>)[]}
        loading={isLoading}
        emptyMessage="No inventory locations found"
      />

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingLocation ? 'Edit Location' : 'New Location'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="loc-name">Name</Label>
              <Input id="loc-name" {...register('name')} />
              {errors.name && <p className="text-sm text-destructive">{errors.name.message}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="loc-address">Address</Label>
              <Input id="loc-address" {...register('address')} />
            </div>
            <div className="flex items-center justify-between">
              <Label htmlFor="loc-active">Active</Label>
              <Controller
                control={control}
                name="is_active"
                render={({ field }) => (
                  <Switch id="loc-active" checked={field.value} onCheckedChange={field.onChange} />
                )}
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSaving}>
                {isSaving ? 'Saving...' : editingLocation ? 'Update' : 'Create'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}

/* ─── Stock Tab ──────────────────────────────────────────── */

function StockTab() {
  const [page, setPage] = useState(1);
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [adjustTarget, setAdjustTarget] = useState<InventoryItem | null>(null);

  const { data, isLoading } = useInventoryItems({
    page,
    limit: 20,
    low_stock: lowStockOnly || undefined,
  });
  const adjustStock = useAdjustStock();

  const items = (data as { data: InventoryItem[]; pagination: { page: number; totalPages: number; total: number } })?.data ?? [];
  const pagination = (data as { data: InventoryItem[]; pagination: { page: number; totalPages: number; total: number } })?.pagination;

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<AdjustStockForm>({
    resolver: zodResolver(adjustStockSchema) as any,
    defaultValues: { adjustment: 0, reason: '' },
  });

  const openAdjust = (item: InventoryItem) => {
    setAdjustTarget(item);
    reset({ adjustment: 0, reason: '' });
  };

  const onAdjustSubmit = (values: AdjustStockForm) => {
    if (!adjustTarget) return;
    adjustStock.mutate(
      { id: adjustTarget.id, data: { adjustment: values.adjustment, reason: values.reason || undefined } },
      { onSuccess: () => setAdjustTarget(null) },
    );
  };

  const columns: Column<InventoryItem>[] = useMemo(
    () => [
      { key: 'variant_sku', header: 'Variant SKU', render: (item) => item.variant_sku || '—' },
      { key: 'product_name', header: 'Product', render: (item) => item.product_name || '—' },
      { key: 'quantity', header: 'Quantity', render: (item) => String(item.quantity) },
      { key: 'reserved', header: 'Reserved', render: (item) => String(item.reserved) },
      {
        key: 'available',
        header: 'Available',
        render: (item) => {
          const available = item.quantity - item.reserved;
          const isLow = available <= item.low_stock_threshold;
          return (
            <span className={isLow ? 'font-semibold text-red-600' : ''}>
              {available}
            </span>
          );
        },
      },
      {
        key: 'low_stock_threshold',
        header: 'Low Stock Threshold',
        render: (item) => String(item.low_stock_threshold),
      },
      {
        key: 'actions',
        header: '',
        className: 'w-[60px]',
        render: (item) => (
          <Button variant="ghost" size="icon" onClick={() => openAdjust(item)}>
            <Package className="h-4 w-4" />
          </Button>
        ),
      },
    ],
    [],
  );

  return (
    <>
      <div className="mb-4 flex items-center gap-3">
        <Checkbox
          id="low-stock-filter"
          checked={lowStockOnly}
          onCheckedChange={(checked) => {
            setLowStockOnly(checked === true);
            setPage(1);
          }}
        />
        <Label htmlFor="low-stock-filter" className="cursor-pointer">
          Show low stock only
        </Label>
      </div>

      <DataTable<InventoryItem & Record<string, unknown>>
        columns={columns as Column<InventoryItem & Record<string, unknown>>[]}
        data={items as (InventoryItem & Record<string, unknown>)[]}
        loading={isLoading}
        page={pagination?.page ?? page}
        totalPages={pagination?.totalPages ?? 1}
        total={pagination?.total}
        onPageChange={setPage}
        emptyMessage="No inventory items found"
      />

      {/* Adjust Stock Dialog */}
      <Dialog open={!!adjustTarget} onOpenChange={(open) => !open && setAdjustTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              Adjust Stock — {adjustTarget?.variant_sku || adjustTarget?.product_name}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit(onAdjustSubmit)} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="adj-amount">Adjustment (+/-)</Label>
              <Input
                id="adj-amount"
                type="number"
                {...register('adjustment', { valueAsNumber: true })}
              />
              {errors.adjustment && (
                <p className="text-sm text-destructive">{errors.adjustment.message}</p>
              )}
              <p className="text-xs text-muted-foreground">
                Use positive numbers to add stock, negative to remove.
              </p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="adj-reason">Reason (optional)</Label>
              <Textarea id="adj-reason" rows={2} {...register('reason')} />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setAdjustTarget(null)}>
                Cancel
              </Button>
              <Button type="submit" disabled={adjustStock.isPending}>
                {adjustStock.isPending ? 'Saving...' : 'Adjust Stock'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}

export default InventoryPage;
