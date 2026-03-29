import { useState, useMemo } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod/v4';
import {
  useLocations,
  useCreateLocation,
  useUpdateLocation,
  useInventoryItems,
  useCreateItem,
  useAdjustStock,
} from '@/hooks/use-inventory';
import { useProducts, useProduct } from '@/hooks/use-products';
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
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import {
  Command,
  CommandInput,
  CommandList,
  CommandEmpty,
  CommandGroup,
  CommandItem,
} from '@/components/ui/command';
import { Checkbox } from '@/components/ui/checkbox';
import { Textarea } from '@/components/ui/textarea';
import { Plus, MoreHorizontal, Pencil, Package, ChevronsUpDown, Check } from 'lucide-react';
import { format } from 'date-fns';

// Location form schema
const locationSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  address: z.string().optional(),
  is_active: z.boolean(),
});

type LocationForm = z.infer<typeof locationSchema>;

// Create stock item schema
const createItemSchema = z.object({
  product_id: z.string().min(1, 'Product is required'),
  variant_id: z.string().min(1, 'Variant is required'),
  location_id: z.string().min(1, 'Location is required'),
  quantity: z.coerce.number().int().min(0, 'Must be >= 0'),
  low_stock_threshold: z.coerce.number().int().min(0, 'Must be >= 0'),
});

type CreateItemForm = z.infer<typeof createItemSchema>;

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
  const [createOpen, setCreateOpen] = useState(false);

  const { data, isLoading } = useInventoryItems({
    page,
    limit: 20,
    low_stock: lowStockOnly || undefined,
  });
  const adjustStock = useAdjustStock();
  const createItem = useCreateItem();

  const items = (data as { data: InventoryItem[]; pagination: { page: number; totalPages: number; total: number } })?.data ?? [];
  const pagination = (data as { data: InventoryItem[]; pagination: { page: number; totalPages: number; total: number } })?.pagination;

  // Adjust stock form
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
      { key: 'product_name', header: 'Product', render: (item) => item.product_name || '—' },
      { key: 'variant_sku', header: 'Variant', render: (item) => item.variant_name ? `${item.variant_name}${item.variant_sku ? ` (${item.variant_sku})` : ''}` : '—' },
      { key: 'location_name', header: 'Location', render: (item) => item.location_name || '—' },
      { key: 'quantity', header: 'Qty', render: (item) => String(item.quantity) },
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
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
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
        <Button onClick={() => setCreateOpen(true)}>
          <Plus className="mr-2 h-4 w-4" />
          New Stock Item
        </Button>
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

      {/* Create Stock Item Dialog */}
      <CreateItemDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        createItem={createItem}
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

/* ─── Create Item Dialog ─────────────────────────────────── */

function CreateItemDialog({
  open,
  onOpenChange,
  createItem,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  createItem: ReturnType<typeof useCreateItem>;
}) {
  const { data: locationsData } = useLocations();
  const locations = (locationsData ?? []) as InventoryLocation[];

  const { data: productsData } = useProducts({ limit: 200 });
  const products = (productsData as any)?.data ?? [];

  const [productOpen, setProductOpen] = useState(false);
  const [variantOpen, setVariantOpen] = useState(false);
  const [locationOpen, setLocationOpen] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm<CreateItemForm>({
    resolver: zodResolver(createItemSchema) as any,
    defaultValues: { product_id: '', variant_id: '', location_id: '', quantity: 0, low_stock_threshold: 10 },
  });

  const selectedProductId = watch('product_id');
  const selectedVariantId = watch('variant_id');
  const selectedLocationId = watch('location_id');

  // Fetch the selected product detail to get its variants
  const { data: productDetail } = useProduct(selectedProductId);
  const variants = (productDetail as any)?.variants ?? [];

  // Derived display labels
  const selectedProductName = products.find((p: any) => p.id === selectedProductId)?.name;
  const selectedVariant = variants.find((v: any) => v.id === selectedVariantId);
  const selectedVariantLabel = selectedVariant
    ? `${selectedVariant.name}${selectedVariant.sku ? ` (${selectedVariant.sku})` : ''}`
    : null;
  const selectedLocationName = locations.find((l) => l.id === selectedLocationId)?.name;

  const handleProductChange = (productId: string) => {
    setValue('product_id', productId);
    setValue('variant_id', '');
    setProductOpen(false);
  };

  const onSubmit = (values: CreateItemForm) => {
    createItem.mutate(
      {
        variant_id: values.variant_id,
        location_id: values.location_id,
        quantity: values.quantity,
        low_stock_threshold: values.low_stock_threshold,
      },
      {
        onSuccess: () => {
          onOpenChange(false);
          reset();
        },
      },
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>New Stock Item</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {/* Product searchable combobox */}
          <div className="space-y-2">
            <Label>Product</Label>
            <Popover open={productOpen} onOpenChange={setProductOpen}>
              <PopoverTrigger
                render={
                  <Button
                    variant="outline"
                    type="button"
                    className="w-full justify-between font-normal"
                  />
                }
              >
                {selectedProductName || <span className="text-muted-foreground">Search products...</span>}
                <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
              </PopoverTrigger>
              <PopoverContent className="w-[--anchor-width] p-0" align="start">
                <Command>
                  <CommandInput placeholder="Search products..." />
                  <CommandList>
                    <CommandEmpty>No products found.</CommandEmpty>
                    <CommandGroup>
                      {products.map((p: any) => (
                        <CommandItem
                          key={p.id}
                          value={p.name}
                          onSelect={() => handleProductChange(p.id)}
                          data-checked={selectedProductId === p.id}
                        >
                          <Check
                            className={`mr-2 h-4 w-4 ${selectedProductId === p.id ? 'opacity-100' : 'opacity-0'}`}
                          />
                          {p.name}
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  </CommandList>
                </Command>
              </PopoverContent>
            </Popover>
            {errors.product_id && (
              <p className="text-sm text-destructive">{errors.product_id.message}</p>
            )}
          </div>

          {/* Variant searchable combobox — filtered by selected product */}
          <div className="space-y-2">
            <Label>Variant</Label>
            <Popover open={variantOpen} onOpenChange={setVariantOpen}>
              <PopoverTrigger
                render={
                  <Button
                    variant="outline"
                    type="button"
                    className="w-full justify-between font-normal"
                    disabled={!selectedProductId || variants.length === 0}
                  />
                }
              >
                {selectedVariantLabel || (
                  <span className="text-muted-foreground">
                    {selectedProductId ? 'Search variants...' : 'Select a product first'}
                  </span>
                )}
                <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
              </PopoverTrigger>
              <PopoverContent className="w-[--anchor-width] p-0" align="start">
                <Command>
                  <CommandInput placeholder="Search variants..." />
                  <CommandList>
                    <CommandEmpty>No variants found.</CommandEmpty>
                    <CommandGroup>
                      {variants.map((v: any) => {
                        const label = `${v.name}${v.sku ? ` (${v.sku})` : ''}`;
                        return (
                          <CommandItem
                            key={v.id}
                            value={label}
                            onSelect={() => {
                              setValue('variant_id', v.id);
                              setVariantOpen(false);
                            }}
                            data-checked={selectedVariantId === v.id}
                          >
                            <Check
                              className={`mr-2 h-4 w-4 ${selectedVariantId === v.id ? 'opacity-100' : 'opacity-0'}`}
                            />
                            {label}
                          </CommandItem>
                        );
                      })}
                    </CommandGroup>
                  </CommandList>
                </Command>
              </PopoverContent>
            </Popover>
            {errors.variant_id && (
              <p className="text-sm text-destructive">{errors.variant_id.message}</p>
            )}
          </div>

          {/* Location selector (few items, keep simple Select) */}
          <div className="space-y-2">
            <Label>Location</Label>
            <Popover open={locationOpen} onOpenChange={setLocationOpen}>
              <PopoverTrigger
                render={
                  <Button
                    variant="outline"
                    type="button"
                    className="w-full justify-between font-normal"
                  />
                }
              >
                {selectedLocationName || <span className="text-muted-foreground">Select a location</span>}
                <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
              </PopoverTrigger>
              <PopoverContent className="w-[--anchor-width] p-0" align="start">
                <Command>
                  <CommandList>
                    <CommandGroup>
                      {locations.filter((l) => l.is_active).map((l) => (
                        <CommandItem
                          key={l.id}
                          value={l.name}
                          onSelect={() => {
                            setValue('location_id', l.id);
                            setLocationOpen(false);
                          }}
                          data-checked={selectedLocationId === l.id}
                        >
                          <Check
                            className={`mr-2 h-4 w-4 ${selectedLocationId === l.id ? 'opacity-100' : 'opacity-0'}`}
                          />
                          {l.name}
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  </CommandList>
                </Command>
              </PopoverContent>
            </Popover>
            {errors.location_id && (
              <p className="text-sm text-destructive">{errors.location_id.message}</p>
            )}
          </div>

          {/* Quantity & threshold */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="ci-qty">Initial Quantity</Label>
              <Input id="ci-qty" type="number" min={0} {...register('quantity')} />
              {errors.quantity && (
                <p className="text-sm text-destructive">{errors.quantity.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="ci-threshold">Low Stock Threshold</Label>
              <Input id="ci-threshold" type="number" min={0} {...register('low_stock_threshold')} />
              {errors.low_stock_threshold && (
                <p className="text-sm text-destructive">{errors.low_stock_threshold.message}</p>
              )}
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={createItem.isPending}>
              {createItem.isPending ? 'Creating...' : 'Create'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default InventoryPage;
