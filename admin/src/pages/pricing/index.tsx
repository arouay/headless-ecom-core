import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod/v4';
import {
  usePricebooks,
  useCreatePricebook,
  useUpdatePricebook,
} from '@/hooks/use-pricing';
import type { Pricebook } from '@/types/pricing';
import { PageHeader } from '@/components/shared/page-header';
import { DataTable, type Column } from '@/components/shared/data-table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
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
import { Plus, MoreHorizontal, Pencil } from 'lucide-react';
import { format } from 'date-fns';

const pricebookSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  description: z.string().optional(),
  currency: z.string().min(1, 'Currency is required'),
  priority: z.coerce.number().min(0, 'Priority must be 0 or greater'),
  is_active: z.boolean(),
});

type PricebookForm = z.infer<typeof pricebookSchema>;

function PricingPage() {
  const navigate = useNavigate();
  const { data, isLoading } = usePricebooks();
  const createPricebook = useCreatePricebook();
  const updatePricebook = useUpdatePricebook();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingPricebook, setEditingPricebook] = useState<Pricebook | null>(null);

  const pricebooks = (data ?? []) as Pricebook[];

  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors },
  } = useForm<PricebookForm>({
    resolver: zodResolver(pricebookSchema) as any,
    defaultValues: { name: '', description: '', currency: 'EUR', priority: 0, is_active: true },
  });

  const openCreate = () => {
    setEditingPricebook(null);
    reset({ name: '', description: '', currency: 'EUR', priority: 0, is_active: true });
    setDialogOpen(true);
  };

  const openEdit = (pricebook: Pricebook) => {
    setEditingPricebook(pricebook);
    reset({
      name: pricebook.name,
      description: pricebook.description ?? '',
      currency: pricebook.currency,
      priority: pricebook.priority,
      is_active: pricebook.is_active,
    });
    setDialogOpen(true);
  };

  const onSubmit = (values: PricebookForm) => {
    const payload = { ...values, description: values.description || undefined };
    if (editingPricebook) {
      updatePricebook.mutate(
        { id: editingPricebook.id, data: payload },
        { onSuccess: () => setDialogOpen(false) },
      );
    } else {
      createPricebook.mutate(payload, {
        onSuccess: () => setDialogOpen(false),
      });
    }
  };

  const isSaving = createPricebook.isPending || updatePricebook.isPending;

  const columns: Column<Pricebook>[] = useMemo(
    () => [
      { key: 'name', header: 'Name' },
      { key: 'currency', header: 'Currency' },
      { key: 'priority', header: 'Priority', render: (item) => String(item.priority) },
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
            <DropdownMenuTrigger render={<Button variant="ghost" size="icon" onClick={(e) => e.stopPropagation()} />}>
              <MoreHorizontal className="h-4 w-4" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem
                onClick={(e) => {
                  e.stopPropagation();
                  openEdit(item);
                }}
              >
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
    <div className="space-y-6">
      <PageHeader
        title="Pricebooks"
        description="Manage pricing strategies"
        actions={
          <Button onClick={openCreate}>
            <Plus className="mr-2 h-4 w-4" />
            New Pricebook
          </Button>
        }
      />

      <DataTable<Pricebook & Record<string, unknown>>
        columns={columns as Column<Pricebook & Record<string, unknown>>[]}
        data={pricebooks as (Pricebook & Record<string, unknown>)[]}
        loading={isLoading}
        onRowClick={(item) => navigate(`/pricing/${item.id}/entries`)}
        emptyMessage="No pricebooks found"
      />

      {/* Create / Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingPricebook ? 'Edit Pricebook' : 'New Pricebook'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="pb-name">Name</Label>
              <Input id="pb-name" {...register('name')} />
              {errors.name && <p className="text-sm text-destructive">{errors.name.message}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="pb-desc">Description</Label>
              <Textarea id="pb-desc" rows={3} {...register('description')} />
            </div>

            <div className="space-y-2">
              <Label>Currency</Label>
              <Controller
                control={control}
                name="currency"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="EUR">EUR</SelectItem>
                      <SelectItem value="USD">USD</SelectItem>
                      <SelectItem value="GBP">GBP</SelectItem>
                      <SelectItem value="CHF">CHF</SelectItem>
                      <SelectItem value="CAD">CAD</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
              {errors.currency && <p className="text-sm text-destructive">{errors.currency.message}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="pb-priority">Priority</Label>
              <Input id="pb-priority" type="number" min={0} {...register('priority', { valueAsNumber: true })} />
              {errors.priority && <p className="text-sm text-destructive">{errors.priority.message}</p>}
            </div>

            <div className="flex items-center justify-between">
              <Label htmlFor="pb-active">Active</Label>
              <Controller
                control={control}
                name="is_active"
                render={({ field }) => (
                  <Switch id="pb-active" checked={field.value} onCheckedChange={field.onChange} />
                )}
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSaving}>
                {isSaving ? 'Saving...' : editingPricebook ? 'Update' : 'Create'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default PricingPage;
