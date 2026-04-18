import { useState, useMemo } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod/v4';
import {
  useMarkets,
  useCreateMarket,
  useUpdateMarket,
  useDeleteMarket,
  useTaxRates,
  useCreateTaxRate,
  useUpdateTaxRate,
  useDeleteTaxRate,
} from '@/hooks/use-markets';
import type { Market, TaxRate } from '@/types/market';
import { PageHeader } from '@/components/shared/page-header';
import { DataTable, type Column } from '@/components/shared/data-table';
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

// ─── Schemas ──────────────────────────────────────────────

const marketSchema = z.object({
  code: z.string().min(2).max(5),
  name: z.string().min(1).max(100),
  country_code: z.string().length(2),
  currency_code: z.string().length(3),
  is_default: z.boolean(),
  is_active: z.boolean(),
  languages: z.string().min(1, 'At least one language is required'),
  default_language: z.string().min(2),
});
type MarketForm = z.infer<typeof marketSchema>;

const taxRateSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  rate: z.coerce.number().min(0).max(100),
  is_default: z.boolean(),
  is_active: z.boolean(),
});
type TaxRateForm = z.infer<typeof taxRateSchema>;

// ─── Markets Tab ──────────────────────────────────────────

function MarketsTab() {
  const { data, isLoading } = useMarkets();
  const createMarket = useCreateMarket();
  const updateMarket = useUpdateMarket();
  const deleteMarket = useDeleteMarket();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<Market | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Market | null>(null);

  const markets = (data ?? []) as Market[];

  const form = useForm<MarketForm>({
    resolver: zodResolver(marketSchema),
    defaultValues: {
      code: '', name: '', country_code: '', currency_code: '',
      is_default: false, is_active: true, languages: '', default_language: '',
    },
  });

  const openCreate = () => {
    setEditTarget(null);
    form.reset({
      code: '', name: '', country_code: '', currency_code: '',
      is_default: false, is_active: true, languages: '', default_language: '',
    });
    setDialogOpen(true);
  };

  const openEdit = (market: Market) => {
    setEditTarget(market);
    const defaultLang = market.languages.find((l) => l.is_default)?.language_code ?? '';
    form.reset({
      code: market.code,
      name: market.name,
      country_code: market.country_code,
      currency_code: market.currency_code,
      is_default: market.is_default,
      is_active: market.is_active,
      languages: market.languages.map((l) => l.language_code).join(', '),
      default_language: defaultLang,
    });
    setDialogOpen(true);
  };

  const onSubmit = (values: MarketForm) => {
    const langCodes = values.languages.split(',').map((c) => c.trim()).filter(Boolean);
    const languages = langCodes.map((code) => ({
      language_code: code,
      is_default: code === values.default_language,
    }));

    if (editTarget) {
      updateMarket.mutate(
        { id: editTarget.id, data: { ...values, languages } },
        { onSuccess: () => setDialogOpen(false) },
      );
    } else {
      createMarket.mutate(
        { ...values, languages },
        { onSuccess: () => setDialogOpen(false) },
      );
    }
  };

  const handleDelete = () => {
    if (!deleteTarget) return;
    deleteMarket.mutate(deleteTarget.id, { onSuccess: () => setDeleteTarget(null) });
  };

  const columns: Column<Market>[] = useMemo(
    () => [
      { key: 'code', header: 'Code', render: (item) => <Badge variant="outline" className="uppercase">{item.code}</Badge> },
      { key: 'name', header: 'Name' },
      { key: 'country_code', header: 'Country', render: (item) => item.country_code },
      { key: 'currency_code', header: 'Currency', render: (item) => item.currency_code },
      {
        key: 'languages', header: 'Languages',
        render: (item) => (
          <div className="flex flex-wrap gap-1">
            {item.languages.map((l) => (
              <Badge key={l.language_code} variant={l.is_default ? 'default' : 'secondary'}>
                {l.language_code}
              </Badge>
            ))}
          </div>
        ),
      },
      {
        key: 'is_default', header: 'Default',
        render: (item) => item.is_default ? <Badge>Default</Badge> : null,
      },
      {
        key: 'is_active', header: 'Status',
        render: (item) => (
          <Badge variant={item.is_active ? 'default' : 'secondary'}>
            {item.is_active ? 'Active' : 'Inactive'}
          </Badge>
        ),
      },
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
              {!item.is_default && (
                <DropdownMenuItem className="text-destructive" onClick={() => setDeleteTarget(item)}>
                  <Trash2 className="mr-2 h-4 w-4" /> Delete
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        ),
      },
    ],
    [],
  );

  const isSaving = createMarket.isPending || updateMarket.isPending;

  return (
    <>
      <div className="flex justify-end mb-4">
        <Button onClick={openCreate}><Plus className="mr-2 h-4 w-4" />New Market</Button>
      </div>

      <DataTable<Market & Record<string, unknown>>
        columns={columns as Column<Market & Record<string, unknown>>[]}
        data={markets as (Market & Record<string, unknown>)[]}
        loading={isLoading}
        emptyMessage="No markets found"
      />

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editTarget ? 'Edit Market' : 'New Market'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Code</Label>
                <Input {...form.register('code')} placeholder="fr" />
                {form.formState.errors.code && <p className="text-sm text-destructive">{form.formState.errors.code.message}</p>}
              </div>
              <div className="space-y-2">
                <Label>Name</Label>
                <Input {...form.register('name')} placeholder="France" />
                {form.formState.errors.name && <p className="text-sm text-destructive">{form.formState.errors.name.message}</p>}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Country Code</Label>
                <Input {...form.register('country_code')} placeholder="FR" maxLength={2} />
                {form.formState.errors.country_code && <p className="text-sm text-destructive">{form.formState.errors.country_code.message}</p>}
              </div>
              <div className="space-y-2">
                <Label>Currency Code</Label>
                <Input {...form.register('currency_code')} placeholder="EUR" maxLength={3} />
                {form.formState.errors.currency_code && <p className="text-sm text-destructive">{form.formState.errors.currency_code.message}</p>}
              </div>
            </div>
            <div className="space-y-2">
              <Label>Languages (comma-separated)</Label>
              <Input {...form.register('languages')} placeholder="fr, en, de" />
              {form.formState.errors.languages && <p className="text-sm text-destructive">{form.formState.errors.languages.message}</p>}
            </div>
            <div className="space-y-2">
              <Label>Default Language</Label>
              <Input {...form.register('default_language')} placeholder="fr" />
              {form.formState.errors.default_language && <p className="text-sm text-destructive">{form.formState.errors.default_language.message}</p>}
            </div>
            <div className="flex items-center justify-between">
              <Label>Default Market</Label>
              <Controller
                control={form.control}
                name="is_default"
                render={({ field }) => <Switch checked={field.value} onCheckedChange={field.onChange} />}
              />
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
        title="Delete Market"
        description={`Are you sure you want to delete "${deleteTarget?.name}"? All associated tax rates will also be deleted.`}
        onConfirm={handleDelete}
        loading={deleteMarket.isPending}
      />
    </>
  );
}

// ─── Tax Rates Tab ────────────────────────────────────────

function TaxRatesTab() {
  const { data: marketsData, isLoading: marketsLoading } = useMarkets();
  const markets = (marketsData ?? []) as Market[];

  const [selectedMarket, setSelectedMarket] = useState('');
  const { data: ratesData, isLoading: ratesLoading } = useTaxRates(selectedMarket);
  const rates = (ratesData ?? []) as TaxRate[];

  const createRate = useCreateTaxRate();
  const updateRate = useUpdateTaxRate();
  const deleteRate = useDeleteTaxRate();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<TaxRate | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<TaxRate | null>(null);

  const form = useForm<TaxRateForm>({
    resolver: zodResolver(taxRateSchema) as any,
    defaultValues: { name: '', rate: 0, is_default: false, is_active: true },
  });

  const openCreate = () => {
    setEditTarget(null);
    form.reset({ name: '', rate: 0, is_default: false, is_active: true });
    setDialogOpen(true);
  };

  const openEdit = (rate: TaxRate) => {
    setEditTarget(rate);
    form.reset({
      name: rate.name,
      rate: rate.rate,
      is_default: rate.is_default,
      is_active: rate.is_active,
    });
    setDialogOpen(true);
  };

  const onSubmit = (values: TaxRateForm) => {
    if (editTarget) {
      updateRate.mutate(
        { id: editTarget.id, data: values },
        { onSuccess: () => setDialogOpen(false) },
      );
    } else {
      createRate.mutate(
        { marketId: selectedMarket, data: values },
        { onSuccess: () => setDialogOpen(false) },
      );
    }
  };

  const handleDelete = () => {
    if (!deleteTarget) return;
    deleteRate.mutate(deleteTarget.id, { onSuccess: () => setDeleteTarget(null) });
  };

  const columns: Column<TaxRate>[] = useMemo(
    () => [
      { key: 'name', header: 'Name' },
      {
        key: 'rate', header: 'Rate',
        render: (item) => <span className="font-mono">{Number(item.rate).toFixed(2)}%</span>,
      },
      {
        key: 'is_default', header: 'Default',
        render: (item) => item.is_default ? <Badge>Default</Badge> : null,
      },
      {
        key: 'is_active', header: 'Status',
        render: (item) => (
          <Badge variant={item.is_active ? 'default' : 'secondary'}>
            {item.is_active ? 'Active' : 'Inactive'}
          </Badge>
        ),
      },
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

  if (marketsLoading) return <LoadingSpinner />;

  return (
    <>
      <div className="flex items-center gap-4 mb-4">
        <Select value={selectedMarket} onValueChange={(v) => setSelectedMarket(v ?? '')}>
          <SelectTrigger className="w-[280px]">
            <SelectValue placeholder="Select a market" />
          </SelectTrigger>
          <SelectContent>
            {markets.map((m) => (
              <SelectItem key={m.id} value={m.id}>
                {m.name} ({m.country_code})
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {selectedMarket && (
          <Button onClick={openCreate}><Plus className="mr-2 h-4 w-4" />New Tax Rate</Button>
        )}
      </div>

      {selectedMarket ? (
        <DataTable<TaxRate & Record<string, unknown>>
          columns={columns as Column<TaxRate & Record<string, unknown>>[]}
          data={rates as (TaxRate & Record<string, unknown>)[]}
          loading={ratesLoading}
          emptyMessage="No tax rates configured for this market"
        />
      ) : (
        <p className="text-sm text-muted-foreground py-8 text-center">
          Select a market to view and manage its VAT / tax rates.
        </p>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editTarget ? 'Edit Tax Rate' : 'New Tax Rate'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-2">
              <Label>Name</Label>
              <Input {...form.register('name')} placeholder='e.g. "Standard (20%)"' />
              {form.formState.errors.name && <p className="text-sm text-destructive">{form.formState.errors.name.message}</p>}
            </div>
            <div className="space-y-2">
              <Label>Rate (%)</Label>
              <Input type="number" step="0.01" min="0" max="100" {...form.register('rate')} />
              {form.formState.errors.rate && <p className="text-sm text-destructive">{form.formState.errors.rate.message}</p>}
            </div>
            <div className="flex items-center justify-between">
              <div>
                <Label>Default Rate</Label>
                <p className="text-xs text-muted-foreground">Applied automatically at checkout</p>
              </div>
              <Controller
                control={form.control}
                name="is_default"
                render={({ field }) => <Switch checked={field.value} onCheckedChange={field.onChange} />}
              />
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
        title="Delete Tax Rate"
        description={`Are you sure you want to delete "${deleteTarget?.name}"? This action cannot be undone.`}
        onConfirm={handleDelete}
        loading={deleteRate.isPending}
      />
    </>
  );
}

// ─── Main Page ────────────────────────────────────────────

function MarketsPage() {
  const [tab, setTab] = useState('markets');

  return (
    <div className="space-y-6">
      <PageHeader title="Markets" description="Manage markets, languages, and VAT / tax rates" />

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="markets">Markets</TabsTrigger>
          <TabsTrigger value="tax-rates">Tax Rates (VAT)</TabsTrigger>
        </TabsList>
        <TabsContent value="markets" className="mt-6">
          <MarketsTab />
        </TabsContent>
        <TabsContent value="tax-rates" className="mt-6">
          <TaxRatesTab />
        </TabsContent>
      </Tabs>
    </div>
  );
}

export default MarketsPage;
