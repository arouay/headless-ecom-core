import { useState, useMemo } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod/v4';
import {
  usePromotions,
  usePromotion,
  useCreatePromotion,
  useUpdatePromotion,
  useDeletePromotion,
  usePromotionRules,
  useCoupons,
  useCreateCoupon,
  useDeleteCoupon,
} from '@/hooks/use-promotions';
import type { Promotion, PromotionRule, Coupon } from '@/types/promotion';
import { PageHeader } from '@/components/shared/page-header';
import { DataTable, type Column } from '@/components/shared/data-table';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { LoadingSpinner } from '@/components/shared/loading-spinner';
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
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import { Plus, MoreHorizontal, Pencil, Trash2 } from 'lucide-react';
import { format } from 'date-fns';

const formatMAD = (amount: number) =>
  new Intl.NumberFormat('fr-MA', { style: 'currency', currency: 'MAD' }).format(amount);

// ─── Schemas ──────────────────────────────────────────────

const promotionSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  description: z.string().optional(),
  discount_type: z.enum(['percentage_off', 'fixed_amount_off']),
  discount_value: z.coerce.number().min(0),
  max_discount_amount: z.coerce.number().optional(),
  is_active: z.boolean(),
  starts_at: z.string().optional(),
  ends_at: z.string().optional(),
});
type PromotionForm = z.infer<typeof promotionSchema>;

const couponSchema = z.object({
  promotion_id: z.string().min(1, 'Promotion is required'),
  code: z.string().min(1, 'Code is required'),
  max_uses: z.coerce.number().optional(),
});
type CouponForm = z.infer<typeof couponSchema>;

// ─── Promotion Rules Inline ───────────────────────────────

function PromotionRulesInline({ promotionId }: { promotionId: string }) {
  const { data, isLoading } = usePromotionRules(promotionId);
  const rules = (data ?? []) as PromotionRule[];

  if (isLoading) return <LoadingSpinner />;
  if (rules.length === 0) return <p className="text-sm text-muted-foreground py-2">No rules configured.</p>;

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Rule Type</TableHead>
          <TableHead>Value</TableHead>
          <TableHead>Created</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rules.map((rule) => (
          <TableRow key={rule.id}>
            <TableCell><Badge variant="outline">{rule.rule_type}</Badge></TableCell>
            <TableCell>{rule.value}</TableCell>
            <TableCell>{format(new Date(rule.created_at), 'MMM d, yyyy')}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

// ─── Promotions Tab ───────────────────────────────────────

function PromotionsTab() {
  const { data, isLoading } = usePromotions();
  const createPromotion = useCreatePromotion();
  const updatePromotion = useUpdatePromotion();
  const deletePromotion = useDeletePromotion();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<Promotion | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Promotion | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const promotions = (data ?? []) as Promotion[];

  const form = useForm<PromotionForm>({
    resolver: zodResolver(promotionSchema) as any,
    defaultValues: { name: '', description: '', discount_type: 'percentage_off', discount_value: 0, max_discount_amount: undefined, is_active: true, starts_at: '', ends_at: '' },
  });

  const openCreate = () => {
    setEditTarget(null);
    form.reset({ name: '', description: '', discount_type: 'percentage_off', discount_value: 0, max_discount_amount: undefined, is_active: true, starts_at: '', ends_at: '' });
    setDialogOpen(true);
  };

  const openEdit = (promo: Promotion) => {
    setEditTarget(promo);
    form.reset({
      name: promo.name,
      description: promo.description ?? '',
      discount_type: promo.discount_type,
      discount_value: promo.discount_value,
      max_discount_amount: promo.max_discount_amount ?? undefined,
      is_active: promo.is_active,
      starts_at: promo.starts_at ? promo.starts_at.slice(0, 10) : '',
      ends_at: promo.ends_at ? promo.ends_at.slice(0, 10) : '',
    });
    setDialogOpen(true);
  };

  const onSubmit = (values: PromotionForm) => {
    const payload = {
      ...values,
      description: values.description || undefined,
      max_discount_amount: values.max_discount_amount || undefined,
      starts_at: values.starts_at || undefined,
      ends_at: values.ends_at || undefined,
    };
    if (editTarget) {
      updatePromotion.mutate({ id: editTarget.id, data: payload }, { onSuccess: () => setDialogOpen(false) });
    } else {
      createPromotion.mutate(payload, { onSuccess: () => setDialogOpen(false) });
    }
  };

  const handleDelete = () => {
    if (!deleteTarget) return;
    deletePromotion.mutate(deleteTarget.id, { onSuccess: () => setDeleteTarget(null) });
  };

  const columns: Column<Promotion>[] = useMemo(
    () => [
      { key: 'name', header: 'Name' },
      {
        key: 'discount_type', header: 'Type',
        render: (item) => <Badge variant="outline" className="capitalize">{item.discount_type?.replace(/_/g, ' ')}</Badge>,
      },
      {
        key: 'discount_value', header: 'Value',
        render: (item) => item.discount_type === 'percentage_off' ? `${item.discount_value}%` : formatMAD(item.discount_value),
      },
      {
        key: 'max_discount_amount', header: 'Max Discount',
        render: (item) => item.max_discount_amount ? formatMAD(item.max_discount_amount) : '—',
      },
      {
        key: 'is_active', header: 'Active',
        render: (item) => <Badge variant={item.is_active ? 'default' : 'secondary'}>{item.is_active ? 'Active' : 'Inactive'}</Badge>,
      },
      {
        key: 'dates', header: 'Dates',
        render: (item) => {
          const start = item.starts_at ? format(new Date(item.starts_at), 'MMM d, yyyy') : '—';
          const end = item.ends_at ? format(new Date(item.ends_at), 'MMM d, yyyy') : '—';
          return `${start} → ${end}`;
        },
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

  const isSaving = createPromotion.isPending || updatePromotion.isPending;

  return (
    <>
      <div className="flex justify-end mb-4">
        <Button onClick={openCreate}><Plus className="mr-2 h-4 w-4" />New Promotion</Button>
      </div>

      <DataTable<Promotion & Record<string, unknown>>
        columns={columns as Column<Promotion & Record<string, unknown>>[]}
        data={promotions as (Promotion & Record<string, unknown>)[]}
        loading={isLoading}
        emptyMessage="No promotions found"
        onRowClick={(item) => setExpandedId(expandedId === item.id ? null : item.id)}
      />

      {expandedId && (
        <div className="mt-4 rounded-md border p-4">
          <h3 className="text-sm font-semibold mb-2">Promotion Rules</h3>
          <PromotionRulesInline promotionId={expandedId} />
        </div>
      )}

      {/* Create / Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>{editTarget ? 'Edit Promotion' : 'New Promotion'}</DialogTitle></DialogHeader>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-2">
              <Label>Name</Label>
              <Input {...form.register('name')} />
              {form.formState.errors.name && <p className="text-sm text-destructive">{form.formState.errors.name.message}</p>}
            </div>
            <div className="space-y-2">
              <Label>Description</Label>
              <Textarea rows={2} {...form.register('description')} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Discount Type</Label>
                <Controller
                  control={form.control}
                  name="discount_type"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="percentage_off">Percentage</SelectItem>
                        <SelectItem value="fixed_amount_off">Fixed Amount</SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>
              <div className="space-y-2">
                <Label>Discount Value</Label>
                <Input type="number" step="0.01" {...form.register('discount_value')} />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Max Discount Amount (MAD)</Label>
              <Input type="number" step="0.01" {...form.register('max_discount_amount')} placeholder="Optional" />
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
        title="Delete Promotion"
        description={`Are you sure you want to delete "${deleteTarget?.name}"? This action cannot be undone.`}
        onConfirm={handleDelete}
        loading={deletePromotion.isPending}
      />
    </>
  );
}

// ─── Coupons Tab ──────────────────────────────────────────

function CouponsTab() {
  const { data: promotionsData } = usePromotions();
  const { data: couponsData, isLoading } = useCoupons();
  const createCoupon = useCreateCoupon();
  const deleteCoupon = useDeleteCoupon();

  const promotions = (promotionsData ?? []) as Promotion[];
  const coupons = (couponsData ?? []) as Coupon[];

  const [createOpen, setCreateOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Coupon | null>(null);

  const form = useForm<CouponForm>({
    resolver: zodResolver(couponSchema) as any,
    defaultValues: { promotion_id: '', code: '', max_uses: undefined },
  });

  const openCreate = () => {
    form.reset({ promotion_id: '', code: '', max_uses: undefined });
    setCreateOpen(true);
  };

  const onSubmit = (values: CouponForm) => {
    createCoupon.mutate(
      { ...values, max_uses: values.max_uses || undefined },
      { onSuccess: () => setCreateOpen(false) },
    );
  };

  const handleDelete = () => {
    if (!deleteTarget) return;
    deleteCoupon.mutate(deleteTarget.id, { onSuccess: () => setDeleteTarget(null) });
  };

  const promotionMap = useMemo(() => {
    const map: Record<string, string> = {};
    promotions.forEach((p) => { map[p.id] = p.name; });
    return map;
  }, [promotions]);

  const columns: Column<Coupon>[] = useMemo(
    () => [
      { key: 'code', header: 'Code', render: (item) => <code className="font-mono text-sm">{item.code}</code> },
      { key: 'promotion_id', header: 'Promotion', render: (item) => promotionMap[item.promotion_id] ?? '—' },
      { key: 'max_uses', header: 'Max Uses', render: (item) => item.max_uses?.toString() ?? 'Unlimited' },
      { key: 'current_uses', header: 'Current Uses' },
      { key: 'created_at', header: 'Created', render: (item) => format(new Date(item.created_at), 'MMM d, yyyy') },
      {
        key: 'actions', header: '', className: 'w-[60px]',
        render: (item) => (
          <Button variant="ghost" size="icon" onClick={() => setDeleteTarget(item)}>
            <Trash2 className="h-4 w-4 text-destructive" />
          </Button>
        ),
      },
    ],
    [promotionMap],
  );

  return (
    <>
      <div className="flex justify-end mb-4">
        <Button onClick={openCreate}><Plus className="mr-2 h-4 w-4" />New Coupon</Button>
      </div>

      <DataTable<Coupon & Record<string, unknown>>
        columns={columns as Column<Coupon & Record<string, unknown>>[]}
        data={coupons as (Coupon & Record<string, unknown>)[]}
        loading={isLoading}
        emptyMessage="No coupons found"
      />

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>New Coupon</DialogTitle></DialogHeader>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-2">
              <Label>Promotion</Label>
              <Controller
                control={form.control}
                name="promotion_id"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger><SelectValue placeholder="Select promotion" /></SelectTrigger>
                    <SelectContent>
                      {promotions.map((p) => (
                        <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
              {form.formState.errors.promotion_id && <p className="text-sm text-destructive">{form.formState.errors.promotion_id.message}</p>}
            </div>
            <div className="space-y-2">
              <Label>Code</Label>
              <Input {...form.register('code')} placeholder="e.g. SUMMER25" />
              {form.formState.errors.code && <p className="text-sm text-destructive">{form.formState.errors.code.message}</p>}
            </div>
            <div className="space-y-2">
              <Label>Max Uses</Label>
              <Input type="number" {...form.register('max_uses')} placeholder="Unlimited" />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={createCoupon.isPending}>
                {createCoupon.isPending ? 'Creating...' : 'Create'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete Coupon"
        description={`Are you sure you want to delete coupon "${deleteTarget?.code}"? This action cannot be undone.`}
        onConfirm={handleDelete}
        loading={deleteCoupon.isPending}
      />
    </>
  );
}

// ─── Main Page ────────────────────────────────────────────

function PromotionsPage() {
  const [tab, setTab] = useState('promotions');

  return (
    <div className="space-y-6">
      <PageHeader title="Promotions" description="Manage promotions and coupon codes" />

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="promotions">Promotions</TabsTrigger>
          <TabsTrigger value="coupons">Coupons</TabsTrigger>
        </TabsList>
        <TabsContent value="promotions" className="mt-6">
          <PromotionsTab />
        </TabsContent>
        <TabsContent value="coupons" className="mt-6">
          <CouponsTab />
        </TabsContent>
      </Tabs>
    </div>
  );
}

export default PromotionsPage;
