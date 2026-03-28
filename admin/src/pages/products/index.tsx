import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useProducts } from '@/hooks/use-products';
import type { Product } from '@/types/product';
import { PageHeader } from '@/components/shared/page-header';
import { DataTable, type Column } from '@/components/shared/data-table';
import { StatusBadge } from '@/components/shared/status-badge';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Plus } from 'lucide-react';
import { format } from 'date-fns';

function ProductsPage() {
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');

  const { data, isLoading } = useProducts({ page, limit: 20, q: search || undefined });

  const columns: Column<Product>[] = useMemo(
    () => [
      { key: 'name', header: 'Name' },
      { key: 'sku', header: 'SKU' },
      {
        key: 'status',
        header: 'Status',
        render: (item) => <StatusBadge status={item.status} />,
      },
      {
        key: 'is_featured',
        header: 'Featured',
        render: (item) => (
          <Badge variant={item.is_featured ? 'default' : 'secondary'}>
            {item.is_featured ? 'Yes' : 'No'}
          </Badge>
        ),
      },
      {
        key: 'created_at',
        header: 'Created',
        render: (item) => format(new Date(item.created_at), 'MMM d, yyyy'),
      },
    ],
    [],
  );

  const products = (data as { data: Product[]; pagination: { page: number; totalPages: number; total: number } })?.data ?? [];
  const pagination = (data as { data: Product[]; pagination: { page: number; totalPages: number; total: number } })?.pagination;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Products"
        description="Manage your product catalog"
        actions={
          <Button onClick={() => navigate('/products/create')}>
            <Plus className="mr-2 h-4 w-4" />
            New Product
          </Button>
        }
      />
      <DataTable<Product & Record<string, unknown>>
        columns={columns as Column<Product & Record<string, unknown>>[]}
        data={products as (Product & Record<string, unknown>)[]}
        loading={isLoading}
        searchPlaceholder="Search products..."
        searchValue={search}
        onSearchChange={(val) => {
          setSearch(val);
          setPage(1);
        }}
        page={pagination?.page ?? page}
        totalPages={pagination?.totalPages ?? 1}
        total={pagination?.total}
        onPageChange={setPage}
        onRowClick={(item) => navigate(`/products/${item.id}/edit`)}
      />
    </div>
  );
}

export default ProductsPage;
