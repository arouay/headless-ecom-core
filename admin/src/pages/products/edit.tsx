import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod/v4';
import {
  useProduct,
  useUpdateProduct,
  useDeleteProduct,
  useAddVariant,
  useUpdateVariant,
  useDeleteVariant,
  useAddImage,
  useUpdateImage,
  useDeleteImage,
} from '@/hooks/use-products';
import { useCategories } from '@/hooks/use-categories';
import { useBrands } from '@/hooks/use-brands';
import type { Product, ProductVariant, ProductImage } from '@/types/product';
import type { Category } from '@/types/category';
import type { Brand } from '@/types/brand';
import { PageHeader } from '@/components/shared/page-header';
import { LoadingSpinner } from '@/components/shared/loading-spinner';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import {
  Tabs, TabsContent, TabsList, TabsTrigger,
} from '@/components/ui/tabs';
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import { Trash2, Plus, Pencil, X, Star, ArrowUp, ArrowDown } from 'lucide-react';
import { format } from 'date-fns';

// ─── Schemas ─────────────────────────────────────────────────────────────────

const productSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  sku: z.string().optional(),
  description: z.string().optional(),
  short_description: z.string().optional(),
  brand_id: z.string().optional(),
  status: z.enum(['active', 'draft', 'archived']),
  is_featured: z.boolean(),
  meta_title: z.string().optional(),
  meta_description: z.string().optional(),
});

type ProductForm = z.infer<typeof productSchema>;

const variantSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  sku: z.string().min(1, 'SKU is required'),
  price: z.coerce.number().min(0, 'Price must be positive'),
  compare_at_price: z.coerce.number().optional(),
  cost_price: z.coerce.number().optional(),
  weight_grams: z.coerce.number().optional(),
  barcode: z.string().optional(),
  is_active: z.boolean(),
});

type VariantForm = z.infer<typeof variantSchema>;

const imageSchema = z.object({
  url: z.string().url('Must be a valid URL'),
  alt_text: z.string().optional(),
  is_primary: z.boolean(),
});

type ImageForm = z.infer<typeof imageSchema>;

// ─── Details Tab ─────────────────────────────────────────────────────────────

function DetailsTab({ product }: { product: Product }) {
  const navigate = useNavigate();
  const updateProduct = useUpdateProduct();
  const { data: categoriesData } = useCategories();
  const { data: brandsData } = useBrands();

  const categories = (categoriesData ?? []) as Category[];
  const brands = (brandsData ?? []) as Brand[];

  const [selectedCategoryIds, setSelectedCategoryIds] = useState<string[]>(
    product.categories?.map((c) => c.id) ?? [],
  );

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<ProductForm>({
    resolver: zodResolver(productSchema),
    defaultValues: {
      name: product.name,
      sku: product.sku ?? '',
      description: product.description ?? '',
      short_description: product.short_description ?? '',
      brand_id: product.brand_id ?? '',
      status: product.status,
      is_featured: product.is_featured,
      meta_title: product.meta_title ?? '',
      meta_description: product.meta_description ?? '',
    },
  });

  const toggleCategory = (id: string) => {
    setSelectedCategoryIds((prev) =>
      prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id],
    );
  };

  const onSubmit = (values: ProductForm) => {
    const payload = {
      ...values,
      brand_id: values.brand_id || undefined,
      category_ids: selectedCategoryIds,
    };
    updateProduct.mutate(
      { id: product.id, data: payload },
      { onSuccess: () => navigate('/products') },
    );
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Basic Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Name</Label>
                <Input id="name" {...register('name')} />
                {errors.name && (
                  <p className="text-sm text-destructive">{errors.name.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="sku">SKU</Label>
                <Input id="sku" {...register('sku')} />
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea id="description" rows={5} {...register('description')} />
              </div>

              <div className="space-y-2">
                <Label htmlFor="short_description">Short Description</Label>
                <Textarea id="short_description" rows={2} {...register('short_description')} />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>SEO</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="meta_title">Meta Title</Label>
                <Input id="meta_title" {...register('meta_title')} />
              </div>

              <div className="space-y-2">
                <Label htmlFor="meta_description">Meta Description</Label>
                <Textarea id="meta_description" rows={3} {...register('meta_description')} />
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Status</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Product Status</Label>
                <Controller
                  control={control}
                  name="status"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="active">Active</SelectItem>
                        <SelectItem value="draft">Draft</SelectItem>
                        <SelectItem value="archived">Archived</SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>

              <Separator />

              <div className="flex items-center justify-between">
                <Label htmlFor="is_featured">Featured</Label>
                <Controller
                  control={control}
                  name="is_featured"
                  render={({ field }) => (
                    <Switch
                      id="is_featured"
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  )}
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Brand</CardTitle>
            </CardHeader>
            <CardContent>
              <Controller
                control={control}
                name="brand_id"
                render={({ field }) => (
                  <Select value={field.value ?? ''} onValueChange={(v) => field.onChange(v ?? '')}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select a brand" />
                    </SelectTrigger>
                    <SelectContent>
                      {brands.map((b) => (
                        <SelectItem key={b.id} value={b.id}>
                          {b.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Categories</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {selectedCategoryIds.length > 0 && (
                <div className="flex flex-wrap gap-1 mb-2">
                  {selectedCategoryIds.map((id) => {
                    const cat = categories.find((c) => c.id === id);
                    return cat ? (
                      <Badge key={id} variant="secondary" className="gap-1">
                        {cat.name}
                        <button type="button" onClick={() => toggleCategory(id)}>
                          <X className="h-3 w-3" />
                        </button>
                      </Badge>
                    ) : null;
                  })}
                </div>
              )}
              <div className="max-h-[200px] overflow-y-auto space-y-2">
                {categories.map((cat) => (
                  <label key={cat.id} className="flex items-center gap-2 cursor-pointer">
                    <Checkbox
                      checked={selectedCategoryIds.includes(cat.id)}
                      onCheckedChange={() => toggleCategory(cat.id)}
                    />
                    <span className="text-sm">{cat.name}</span>
                  </label>
                ))}
                {categories.length === 0 && (
                  <p className="text-sm text-muted-foreground">No categories available</p>
                )}
              </div>
            </CardContent>
          </Card>

          <Button type="submit" className="w-full" disabled={updateProduct.isPending}>
            {updateProduct.isPending ? 'Saving...' : 'Save Changes'}
          </Button>
        </div>
      </div>
    </form>
  );
}

// ─── Variants Tab ────────────────────────────────────────────────────────────

function VariantsTab({ product }: { product: Product }) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingVariant, setEditingVariant] = useState<ProductVariant | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ProductVariant | null>(null);

  const addVariant = useAddVariant();
  const updateVariant = useUpdateVariant();
  const deleteVariant = useDeleteVariant();

  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors },
  } = useForm<VariantForm>({
    resolver: zodResolver(variantSchema) as any,
    defaultValues: {
      name: '',
      sku: '',
      price: 0,
      is_active: true,
    },
  });

  const openCreate = () => {
    setEditingVariant(null);
    reset({ name: '', sku: '', price: 0, is_active: true });
    setDialogOpen(true);
  };

  const openEdit = (variant: ProductVariant) => {
    setEditingVariant(variant);
    reset({
      name: variant.name,
      sku: variant.sku,
      price: variant.price,
      compare_at_price: variant.compare_at_price ?? undefined,
      cost_price: variant.cost_price ?? undefined,
      weight_grams: variant.weight_grams ?? undefined,
      barcode: variant.barcode ?? '',
      is_active: variant.is_active,
    });
    setDialogOpen(true);
  };

  const onSubmit = (values: VariantForm) => {
    if (editingVariant) {
      updateVariant.mutate(
        { productId: product.id, variantId: editingVariant.id, data: values },
        { onSuccess: () => setDialogOpen(false) },
      );
    } else {
      addVariant.mutate(
        { productId: product.id, data: values },
        { onSuccess: () => setDialogOpen(false) },
      );
    }
  };

  const handleDelete = () => {
    if (!deleteTarget) return;
    deleteVariant.mutate(
      { productId: product.id, variantId: deleteTarget.id },
      { onSuccess: () => setDeleteTarget(null) },
    );
  };

  const formatMAD = (value: number) =>
    new Intl.NumberFormat('fr-MA', { style: 'currency', currency: 'MAD' }).format(value);

  const variants = product.variants ?? [];
  const isSaving = addVariant.isPending || updateVariant.isPending;

  return (
    <>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Variants</CardTitle>
          <Button size="sm" onClick={openCreate}>
            <Plus className="mr-2 h-4 w-4" />
            Add Variant
          </Button>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>SKU</TableHead>
                <TableHead>Price</TableHead>
                <TableHead>Active</TableHead>
                <TableHead className="w-[100px]">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {variants.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="h-24 text-center text-muted-foreground">
                    No variants yet
                  </TableCell>
                </TableRow>
              ) : (
                variants.map((v) => (
                  <TableRow key={v.id}>
                    <TableCell className="font-medium">{v.name}</TableCell>
                    <TableCell>{v.sku}</TableCell>
                    <TableCell>{formatMAD(v.price)}</TableCell>
                    <TableCell>
                      <Badge variant={v.is_active ? 'default' : 'secondary'}>
                        {v.is_active ? 'Yes' : 'No'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        <Button variant="ghost" size="icon" onClick={() => openEdit(v)}>
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => setDeleteTarget(v)}>
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Add / Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingVariant ? 'Edit Variant' : 'Add Variant'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="v-name">Name</Label>
              <Input id="v-name" {...register('name')} />
              {errors.name && <p className="text-sm text-destructive">{errors.name.message}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="v-sku">SKU</Label>
              <Input id="v-sku" {...register('sku')} />
              {errors.sku && <p className="text-sm text-destructive">{errors.sku.message}</p>}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="v-price">Price</Label>
                <Input id="v-price" type="number" step="0.01" {...register('price')} />
                {errors.price && <p className="text-sm text-destructive">{errors.price.message}</p>}
              </div>
              <div className="space-y-2">
                <Label htmlFor="v-compare">Compare at Price</Label>
                <Input id="v-compare" type="number" step="0.01" {...register('compare_at_price')} />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="v-cost">Cost Price</Label>
                <Input id="v-cost" type="number" step="0.01" {...register('cost_price')} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="v-weight">Weight (grams)</Label>
                <Input id="v-weight" type="number" {...register('weight_grams')} />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="v-barcode">Barcode</Label>
              <Input id="v-barcode" {...register('barcode')} />
            </div>

            <div className="flex items-center justify-between">
              <Label htmlFor="v-active">Active</Label>
              <Controller
                control={control}
                name="is_active"
                render={({ field }) => (
                  <Switch id="v-active" checked={field.value} onCheckedChange={field.onChange} />
                )}
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSaving}>
                {isSaving ? 'Saving...' : editingVariant ? 'Update' : 'Add'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete confirm */}
      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete Variant"
        description={`Are you sure you want to delete variant "${deleteTarget?.name}"? This action cannot be undone.`}
        onConfirm={handleDelete}
        loading={deleteVariant.isPending}
      />
    </>
  );
}

// ─── Images Tab ──────────────────────────────────────────────────────────────

function ImagesTab({ product }: { product: Product }) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ProductImage | null>(null);

  const addImage = useAddImage();
  const updateImage = useUpdateImage();
  const deleteImage = useDeleteImage();

  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors },
  } = useForm<ImageForm>({
    resolver: zodResolver(imageSchema),
    defaultValues: { url: '', alt_text: '', is_primary: false },
  });

  const onSubmit = (values: ImageForm) => {
    addImage.mutate(
      { productId: product.id, data: values },
      {
        onSuccess: () => {
          setDialogOpen(false);
          reset({ url: '', alt_text: '', is_primary: false });
        },
      },
    );
  };

  const handleDelete = () => {
    if (!deleteTarget) return;
    deleteImage.mutate(
      { productId: product.id, imageId: deleteTarget.id },
      { onSuccess: () => setDeleteTarget(null) },
    );
  };

  const handleSetPrimary = (img: ProductImage) => {
    updateImage.mutate({
      productId: product.id,
      imageId: img.id,
      data: { is_primary: true },
    });
  };

  const handleMoveUp = (img: ProductImage, index: number) => {
    if (index === 0) return;
    const prev = sorted[index - 1];
    // Swap sort_order values
    updateImage.mutate({
      productId: product.id,
      imageId: img.id,
      data: { sort_order: prev.sort_order },
    });
    updateImage.mutate({
      productId: product.id,
      imageId: prev.id,
      data: { sort_order: img.sort_order },
    });
  };

  const handleMoveDown = (img: ProductImage, index: number) => {
    if (index === sorted.length - 1) return;
    const next = sorted[index + 1];
    updateImage.mutate({
      productId: product.id,
      imageId: img.id,
      data: { sort_order: next.sort_order },
    });
    updateImage.mutate({
      productId: product.id,
      imageId: next.id,
      data: { sort_order: img.sort_order },
    });
  };

  const images = product.images ?? [];
  const sorted = [...images].sort((a, b) => a.sort_order - b.sort_order);

  return (
    <>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Images</CardTitle>
            <p className="text-sm text-muted-foreground mt-1">
              The primary image is used on product listing pages. Use arrows to reorder gallery images.
            </p>
          </div>
          <Button size="sm" onClick={() => { reset({ url: '', alt_text: '', is_primary: false }); setDialogOpen(true); }}>
            <Plus className="mr-2 h-4 w-4" />
            Add Image
          </Button>
        </CardHeader>
        <CardContent>
          {sorted.length === 0 ? (
            <p className="text-center py-8 text-muted-foreground">No images yet</p>
          ) : (
            <div className="space-y-3">
              {sorted.map((img, idx) => (
                <div
                  key={img.id}
                  className={`flex items-center gap-4 p-3 rounded-lg border ${img.is_primary ? 'border-primary bg-primary/5' : ''}`}
                >
                  <img
                    src={img.url}
                    alt={img.alt_text || 'Product image'}
                    className="h-20 w-20 rounded-md object-cover shrink-0"
                  />

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      {img.is_primary && (
                        <Badge variant="default" className="gap-1">
                          <Star className="h-3 w-3" />
                          Primary
                        </Badge>
                      )}
                      <span className="text-xs text-muted-foreground">Order: {img.sort_order}</span>
                    </div>
                    {img.alt_text && (
                      <p className="text-sm text-muted-foreground truncate">{img.alt_text}</p>
                    )}
                    <p className="text-xs text-muted-foreground truncate mt-0.5">{img.url}</p>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    {!img.is_primary && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleSetPrimary(img)}
                        disabled={updateImage.isPending}
                        title="Set as primary image"
                      >
                        <Star className="h-4 w-4" />
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleMoveUp(img, idx)}
                      disabled={idx === 0 || updateImage.isPending}
                      title="Move up"
                    >
                      <ArrowUp className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleMoveDown(img, idx)}
                      disabled={idx === sorted.length - 1 || updateImage.isPending}
                      title="Move down"
                    >
                      <ArrowDown className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setDeleteTarget(img)}
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Add Image Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Image</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="img-url">Image URL</Label>
              <Input id="img-url" placeholder="https://..." {...register('url')} />
              {errors.url && <p className="text-sm text-destructive">{errors.url.message}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="img-alt">Alt Text</Label>
              <Input id="img-alt" {...register('alt_text')} />
            </div>

            <div className="flex items-center justify-between">
              <Label htmlFor="img-primary">Set as primary image</Label>
              <Controller
                control={control}
                name="is_primary"
                render={({ field }) => (
                  <Switch
                    id="img-primary"
                    checked={field.value}
                    onCheckedChange={field.onChange}
                  />
                )}
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={addImage.isPending}>
                {addImage.isPending ? 'Adding...' : 'Add Image'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete confirm */}
      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete Image"
        description="Are you sure you want to delete this image? This action cannot be undone."
        onConfirm={handleDelete}
        loading={deleteImage.isPending}
      />
    </>
  );
}

// ─── Main Edit Page ──────────────────────────────────────────────────────────

function EditProductPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data: product, isLoading, error } = useProduct(id!);
  const deleteProduct = useDeleteProduct();
  const [deleteOpen, setDeleteOpen] = useState(false);

  if (isLoading) return <LoadingSpinner />;

  if (error || !product) {
    return (
      <div className="flex items-center justify-center py-12">
        <p className="text-sm text-destructive">Failed to load product. Please try again.</p>
      </div>
    );
  }

  const p = product as Product;

  const handleDelete = () => {
    deleteProduct.mutate(p.id, {
      onSuccess: () => navigate('/products'),
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Edit: ${p.name}`}
        description={`Last updated ${format(new Date(p.updated_at), 'MMM d, yyyy')}`}
        actions={
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={() => navigate('/products')}>
              Back
            </Button>
            <Button variant="destructive" onClick={() => setDeleteOpen(true)}>
              <Trash2 className="mr-2 h-4 w-4" />
              Delete
            </Button>
          </div>
        }
      />

      <Tabs defaultValue="details">
        <TabsList>
          <TabsTrigger value="details">Details</TabsTrigger>
          <TabsTrigger value="variants">Variants</TabsTrigger>
          <TabsTrigger value="images">Images</TabsTrigger>
        </TabsList>

        <TabsContent value="details" className="mt-6">
          <DetailsTab product={p} />
        </TabsContent>

        <TabsContent value="variants" className="mt-6">
          <VariantsTab product={p} />
        </TabsContent>

        <TabsContent value="images" className="mt-6">
          <ImagesTab product={p} />
        </TabsContent>
      </Tabs>

      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Delete Product"
        description={`Are you sure you want to delete "${p.name}"? This action cannot be undone.`}
        onConfirm={handleDelete}
        loading={deleteProduct.isPending}
      />
    </div>
  );
}

export default EditProductPage;
