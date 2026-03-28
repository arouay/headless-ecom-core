import { useState, useMemo } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod/v4';
import {
  useShipments,
  useCreateShipment,
  useUpdateShipment,
  useShippingZones,
  useCreateZone,
  useUpdateZone,
  useShippingRates,
  useCreateRate,
  useUpdateRate,
  useDeleteRate,
} from '@/hooks/use-shipping';
import type {
  Shipment,
  ShippingZone,
  ShippingRate,
} from '@/types/shipping';
import { PageHeader } from '@/components/shared/page-header';
import { DataTable, type Column } from '@/components/shared/data-table';
import { StatusBadge } from '@/components/shared/status-badge';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { LoadingSpinner } from '@/components/shared/loading-spinner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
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
import { Plus, MoreHorizontal, Pencil, Trash2 } from 'lucide-react';
import { format } from 'date-fns';

const formatMAD = (amount: number) =>
  new Intl.NumberFormat('fr-MA', { style: 'currency', currency: 'MAD' }).format(amount);

// ─── Schemas ──────────────────────────────────────────────

const shipmentSchema = z.object({
  order_id: z.string().min(1, 'Order ID is required'),
  carrier: z.string().min(1, 'Carrier is required'),
  tracking_number: z.string().optional(),
});
type ShipmentForm = z.infer<typeof shipmentSchema>;

const editShipmentSchema = z.object({
  status: z.string().min(1, 'Status is required'),
  tracking_number: z.string().optional(),
});
type EditShipmentForm = z.infer<typeof editShipmentSchema>;

const zoneSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  countries: z.string().min(1, 'At least one country is required'),
  is_active: z.boolean(),
});
type ZoneForm = z.infer<typeof zoneSchema>;

const rateSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  carrier: z.string().min(1, 'Carrier is required'),
  min_weight_grams: z.coerce.number().min(0),
  max_weight_grams: z.coerce.number().optional(),
  price: z.coerce.number().min(0),
  estimated_days_min: z.coerce.number().min(0),
  estimated_days_max: z.coerce.number().min(0),
  is_active: z.boolean(),
});
type RateForm = z.infer<typeof rateSchema>;

// ─── Shipments Tab ────────────────────────────────────────

function ShipmentsTab() {
  const { data, isLoading } = useShipments();
  const createShipment = useCreateShipment();
  const updateShipment = useUpdateShipment();

  const [createOpen, setCreateOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<Shipment | null>(null);

  const shipments = (data ?? []) as Shipment[];

  const createForm = useForm<ShipmentForm>({
    resolver: zodResolver(shipmentSchema),
    defaultValues: { order_id: '', carrier: '', tracking_number: '' },
  });

  const editForm = useForm<EditShipmentForm>({
    resolver: zodResolver(editShipmentSchema),
    defaultValues: { status: '', tracking_number: '' },
  });

  const openCreate = () => {
    createForm.reset({ order_id: '', carrier: '', tracking_number: '' });
    setCreateOpen(true);
  };

  const openEdit = (shipment: Shipment) => {
    setEditTarget(shipment);
    editForm.reset({
      status: shipment.status,
      tracking_number: shipment.tracking_number ?? '',
    });
  };

  const onCreateSubmit = (values: ShipmentForm) => {
    createShipment.mutate(
      { ...values, tracking_number: values.tracking_number || undefined },
      { onSuccess: () => setCreateOpen(false) },
    );
  };

  const onEditSubmit = (values: EditShipmentForm) => {
    if (!editTarget) return;
    updateShipment.mutate(
      { id: editTarget.id, data: { ...values, tracking_number: values.tracking_number || undefined } },
      { onSuccess: () => setEditTarget(null) },
    );
  };

  const columns: Column<Shipment>[] = useMemo(
    () => [
      { key: 'order_number', header: 'Order Number', render: (item) => item.order_number ?? item.order_id },
      { key: 'carrier', header: 'Carrier', render: (item) => <Badge variant="outline" className="capitalize">{item.carrier.replace(/_/g, ' ')}</Badge> },
      { key: 'tracking_number', header: 'Tracking Number', render: (item) => item.tracking_number ?? '—' },
      { key: 'status', header: 'Status', render: (item) => <StatusBadge status={item.status} /> },
      { key: 'shipped_at', header: 'Shipped', render: (item) => item.shipped_at ? format(new Date(item.shipped_at), 'MMM d, yyyy') : '—' },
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

  return (
    <>
      <div className="flex justify-end mb-4">
        <Button onClick={openCreate}><Plus className="mr-2 h-4 w-4" />New Shipment</Button>
      </div>

      <DataTable<Shipment & Record<string, unknown>>
        columns={columns as Column<Shipment & Record<string, unknown>>[]}
        data={shipments as (Shipment & Record<string, unknown>)[]}
        loading={isLoading}
        emptyMessage="No shipments found"
      />

      {/* Create Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>New Shipment</DialogTitle></DialogHeader>
          <form onSubmit={createForm.handleSubmit(onCreateSubmit)} className="space-y-4">
            <div className="space-y-2">
              <Label>Order ID</Label>
              <Input {...createForm.register('order_id')} />
              {createForm.formState.errors.order_id && <p className="text-sm text-destructive">{createForm.formState.errors.order_id.message}</p>}
            </div>
            <div className="space-y-2">
              <Label>Carrier</Label>
              <Controller
                control={createForm.control}
                name="carrier"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger><SelectValue placeholder="Select carrier" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="barid_al_maghrib">Barid Al Maghrib</SelectItem>
                      <SelectItem value="dhl">DHL</SelectItem>
                      <SelectItem value="fedex">FedEx</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
              {createForm.formState.errors.carrier && <p className="text-sm text-destructive">{createForm.formState.errors.carrier.message}</p>}
            </div>
            <div className="space-y-2">
              <Label>Tracking Number</Label>
              <Input {...createForm.register('tracking_number')} />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={createShipment.isPending}>
                {createShipment.isPending ? 'Creating...' : 'Create'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={!!editTarget} onOpenChange={(open) => !open && setEditTarget(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Edit Shipment</DialogTitle></DialogHeader>
          <form onSubmit={editForm.handleSubmit(onEditSubmit)} className="space-y-4">
            <div className="space-y-2">
              <Label>Status</Label>
              <Controller
                control={editForm.control}
                name="status"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger><SelectValue placeholder="Select status" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pending">Pending</SelectItem>
                      <SelectItem value="shipped">Shipped</SelectItem>
                      <SelectItem value="delivered">Delivered</SelectItem>
                      <SelectItem value="cancelled">Cancelled</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
              {editForm.formState.errors.status && <p className="text-sm text-destructive">{editForm.formState.errors.status.message}</p>}
            </div>
            <div className="space-y-2">
              <Label>Tracking Number</Label>
              <Input {...editForm.register('tracking_number')} />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setEditTarget(null)}>Cancel</Button>
              <Button type="submit" disabled={updateShipment.isPending}>
                {updateShipment.isPending ? 'Saving...' : 'Update'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}

// ─── Zones Tab ────────────────────────────────────────────

function ZonesTab() {
  const { data, isLoading } = useShippingZones();
  const createZone = useCreateZone();
  const updateZone = useUpdateZone();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<ShippingZone | null>(null);

  const zones = (data ?? []) as ShippingZone[];

  const form = useForm<ZoneForm>({
    resolver: zodResolver(zoneSchema),
    defaultValues: { name: '', countries: '', is_active: true },
  });

  const openCreate = () => {
    setEditTarget(null);
    form.reset({ name: '', countries: '', is_active: true });
    setDialogOpen(true);
  };

  const openEdit = (zone: ShippingZone) => {
    setEditTarget(zone);
    form.reset({ name: zone.name, countries: zone.countries.join(', '), is_active: zone.is_active });
    setDialogOpen(true);
  };

  const onSubmit = (values: ZoneForm) => {
    const countries = values.countries.split(',').map((c) => c.trim()).filter(Boolean);
    if (editTarget) {
      updateZone.mutate(
        { id: editTarget.id, data: { name: values.name, countries, is_active: values.is_active } },
        { onSuccess: () => setDialogOpen(false) },
      );
    } else {
      createZone.mutate(
        { name: values.name, countries, is_active: values.is_active },
        { onSuccess: () => setDialogOpen(false) },
      );
    }
  };

  const columns: Column<ShippingZone>[] = useMemo(
    () => [
      { key: 'name', header: 'Name' },
      {
        key: 'countries', header: 'Countries',
        render: (item) => (
          <div className="flex flex-wrap gap-1">
            {item.countries.map((c) => <Badge key={c} variant="secondary">{c}</Badge>)}
          </div>
        ),
      },
      {
        key: 'is_active', header: 'Active',
        render: (item) => <Badge variant={item.is_active ? 'default' : 'secondary'}>{item.is_active ? 'Active' : 'Inactive'}</Badge>,
      },
      {
        key: 'actions', header: '', className: 'w-[60px]',
        render: (item) => (
          <Button variant="ghost" size="icon" onClick={() => openEdit(item)}>
            <Pencil className="h-4 w-4" />
          </Button>
        ),
      },
    ],
    [],
  );

  const isSaving = createZone.isPending || updateZone.isPending;

  return (
    <>
      <div className="flex justify-end mb-4">
        <Button onClick={openCreate}><Plus className="mr-2 h-4 w-4" />New Zone</Button>
      </div>

      <DataTable<ShippingZone & Record<string, unknown>>
        columns={columns as Column<ShippingZone & Record<string, unknown>>[]}
        data={zones as (ShippingZone & Record<string, unknown>)[]}
        loading={isLoading}
        emptyMessage="No shipping zones found"
      />

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editTarget ? 'Edit Zone' : 'New Zone'}</DialogTitle></DialogHeader>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-2">
              <Label>Name</Label>
              <Input {...form.register('name')} />
              {form.formState.errors.name && <p className="text-sm text-destructive">{form.formState.errors.name.message}</p>}
            </div>
            <div className="space-y-2">
              <Label>Countries (comma-separated)</Label>
              <Input {...form.register('countries')} placeholder="MA, FR, ES" />
              {form.formState.errors.countries && <p className="text-sm text-destructive">{form.formState.errors.countries.message}</p>}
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

// ─── Rates Tab ────────────────────────────────────────────

function RatesTab() {
  const { data: zonesData, isLoading: zonesLoading } = useShippingZones();
  const zones = (zonesData ?? []) as ShippingZone[];

  const [selectedZone, setSelectedZone] = useState('');
  const { data: ratesData, isLoading: ratesLoading } = useShippingRates(selectedZone);
  const rates = (ratesData ?? []) as ShippingRate[];

  const createRate = useCreateRate();
  const updateRate = useUpdateRate();
  const deleteRate = useDeleteRate();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<ShippingRate | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ShippingRate | null>(null);

  const form = useForm<RateForm>({
    resolver: zodResolver(rateSchema) as any,
    defaultValues: { name: '', carrier: '', min_weight_grams: 0, max_weight_grams: undefined, price: 0, estimated_days_min: 1, estimated_days_max: 3, is_active: true },
  });

  const openCreate = () => {
    setEditTarget(null);
    form.reset({ name: '', carrier: '', min_weight_grams: 0, max_weight_grams: undefined, price: 0, estimated_days_min: 1, estimated_days_max: 3, is_active: true });
    setDialogOpen(true);
  };

  const openEdit = (rate: ShippingRate) => {
    setEditTarget(rate);
    form.reset({
      name: rate.name,
      carrier: rate.carrier,
      min_weight_grams: rate.min_weight_grams,
      max_weight_grams: rate.max_weight_grams ?? undefined,
      price: rate.price,
      estimated_days_min: rate.estimated_days_min,
      estimated_days_max: rate.estimated_days_max,
      is_active: rate.is_active,
    });
    setDialogOpen(true);
  };

  const onSubmit = (values: RateForm) => {
    const payload = { ...values, max_weight_grams: values.max_weight_grams || undefined };
    if (editTarget) {
      updateRate.mutate(
        { id: editTarget.id, data: payload },
        { onSuccess: () => setDialogOpen(false) },
      );
    } else {
      createRate.mutate(
        { zoneId: selectedZone, data: payload },
        { onSuccess: () => setDialogOpen(false) },
      );
    }
  };

  const handleDelete = () => {
    if (!deleteTarget) return;
    deleteRate.mutate(deleteTarget.id, { onSuccess: () => setDeleteTarget(null) });
  };

  const columns: Column<ShippingRate>[] = useMemo(
    () => [
      { key: 'name', header: 'Name' },
      { key: 'carrier', header: 'Carrier', render: (item) => <Badge variant="outline" className="capitalize">{item.carrier.replace(/_/g, ' ')}</Badge> },
      { key: 'weight', header: 'Weight Range', render: (item) => `${item.min_weight_grams}g – ${item.max_weight_grams ? `${item.max_weight_grams}g` : '∞'}` },
      { key: 'price', header: 'Price', render: (item) => formatMAD(item.price) },
      { key: 'days', header: 'Delivery Days', render: (item) => `${item.estimated_days_min}–${item.estimated_days_max} days` },
      { key: 'is_active', header: 'Active', render: (item) => <Badge variant={item.is_active ? 'default' : 'secondary'}>{item.is_active ? 'Active' : 'Inactive'}</Badge> },
      {
        key: 'actions', header: '', className: 'w-[80px]',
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

  const isSaving = createRate.isPending || updateRate.isPending;

  if (zonesLoading) return <LoadingSpinner />;

  return (
    <>
      <div className="flex items-center gap-4 mb-4">
        <Select value={selectedZone} onValueChange={(v) => setSelectedZone(v ?? '')}>
          <SelectTrigger className="w-[240px]">
            <SelectValue placeholder="Select a zone" />
          </SelectTrigger>
          <SelectContent>
            {zones.map((z) => (
              <SelectItem key={z.id} value={z.id}>{z.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        {selectedZone && (
          <Button onClick={openCreate}><Plus className="mr-2 h-4 w-4" />New Rate</Button>
        )}
      </div>

      {selectedZone ? (
        <DataTable<ShippingRate & Record<string, unknown>>
          columns={columns as Column<ShippingRate & Record<string, unknown>>[]}
          data={rates as (ShippingRate & Record<string, unknown>)[]}
          loading={ratesLoading}
          emptyMessage="No rates found for this zone"
        />
      ) : (
        <p className="text-sm text-muted-foreground py-8 text-center">Select a zone to view its shipping rates.</p>
      )}

      {/* Create / Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editTarget ? 'Edit Rate' : 'New Rate'}</DialogTitle></DialogHeader>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-2">
              <Label>Name</Label>
              <Input {...form.register('name')} />
              {form.formState.errors.name && <p className="text-sm text-destructive">{form.formState.errors.name.message}</p>}
            </div>
            <div className="space-y-2">
              <Label>Carrier</Label>
              <Input {...form.register('carrier')} />
              {form.formState.errors.carrier && <p className="text-sm text-destructive">{form.formState.errors.carrier.message}</p>}
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Min Weight (g)</Label>
                <Input type="number" {...form.register('min_weight_grams')} />
              </div>
              <div className="space-y-2">
                <Label>Max Weight (g)</Label>
                <Input type="number" {...form.register('max_weight_grams')} placeholder="No limit" />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Price (MAD)</Label>
              <Input type="number" step="0.01" {...form.register('price')} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Min Days</Label>
                <Input type="number" {...form.register('estimated_days_min')} />
              </div>
              <div className="space-y-2">
                <Label>Max Days</Label>
                <Input type="number" {...form.register('estimated_days_max')} />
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

      {/* Delete confirm */}
      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete Rate"
        description={`Are you sure you want to delete "${deleteTarget?.name}"? This action cannot be undone.`}
        onConfirm={handleDelete}
        loading={deleteRate.isPending}
      />
    </>
  );
}

// ─── Main Page ────────────────────────────────────────────

function ShippingPage() {
  const [tab, setTab] = useState('shipments');

  return (
    <div className="space-y-6">
      <PageHeader title="Shipping" description="Manage shipments, zones, and rates" />

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="shipments">Shipments</TabsTrigger>
          <TabsTrigger value="zones">Zones</TabsTrigger>
          <TabsTrigger value="rates">Rates</TabsTrigger>
        </TabsList>
        <TabsContent value="shipments" className="mt-6">
          <ShipmentsTab />
        </TabsContent>
        <TabsContent value="zones" className="mt-6">
          <ZonesTab />
        </TabsContent>
        <TabsContent value="rates" className="mt-6">
          <RatesTab />
        </TabsContent>
      </Tabs>
    </div>
  );
}

export default ShippingPage;
