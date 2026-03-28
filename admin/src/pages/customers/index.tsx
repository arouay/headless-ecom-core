import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCustomers } from '@/hooks/use-customers';
import type { Customer } from '@/types/customer';
import { PageHeader } from '@/components/shared/page-header';
import { DataTable, type Column } from '@/components/shared/data-table';
import { Badge } from '@/components/ui/badge';
import { format } from 'date-fns';

function CustomersPage() {
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');

  const { data, isLoading } = useCustomers({
    page,
    limit: 20,
    q: search || undefined,
  });

  const customers = (data as { data: Customer[]; pagination: { page: number; totalPages: number; total: number } })?.data ?? [];
  const pagination = (data as { data: Customer[]; pagination: { page: number; totalPages: number; total: number } })?.pagination;

  const columns: Column<Customer>[] = useMemo(
    () => [
      {
        key: 'name',
        header: 'Name',
        render: (item) => `${item.first_name} ${item.last_name}`,
      },
      { key: 'email', header: 'Email' },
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
        key: 'email_verified',
        header: 'Email Verified',
        render: (item) => (
          <Badge variant={item.email_verified ? 'default' : 'outline'}>
            {item.email_verified ? 'Verified' : 'Unverified'}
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

  return (
    <div className="space-y-6">
      <PageHeader title="Customers" description="Manage your customers" />

      <DataTable<Customer & Record<string, unknown>>
        columns={columns as Column<Customer & Record<string, unknown>>[]}
        data={customers as (Customer & Record<string, unknown>)[]}
        loading={isLoading}
        searchPlaceholder="Search customers..."
        searchValue={search}
        onSearchChange={(val) => {
          setSearch(val);
          setPage(1);
        }}
        page={pagination?.page ?? page}
        totalPages={pagination?.totalPages ?? 1}
        total={pagination?.total}
        onPageChange={setPage}
        onRowClick={(item) => navigate(`/customers/${item.id}`)}
        emptyMessage="No customers found"
      />
    </div>
  );
}

export default CustomersPage;
