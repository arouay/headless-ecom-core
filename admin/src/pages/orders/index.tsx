import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useOrders } from '@/hooks/use-orders';
import type { Order, OrderStatus } from '@/types/order';
import { PageHeader } from '@/components/shared/page-header';
import { DataTable, type Column } from '@/components/shared/data-table';
import { StatusBadge } from '@/components/shared/status-badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { format } from 'date-fns';

const ORDER_STATUSES: OrderStatus[] = [
  'pending',
  'confirmed',
  'processing',
  'shipped',
  'delivered',
  'cancelled',
  'refunded',
];

const formatMAD = (amount: number) =>
  new Intl.NumberFormat('fr-MA', { style: 'currency', currency: 'MAD' }).format(amount);

function OrdersPage() {
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const { data, isLoading } = useOrders({
    page,
    limit: 20,
    q: search || undefined,
    status: statusFilter !== 'all' ? statusFilter : undefined,
  });

  const orders = (data as { data: Order[]; pagination: { page: number; totalPages: number; total: number } })?.data ?? [];
  const pagination = (data as { data: Order[]; pagination: { page: number; totalPages: number; total: number } })?.pagination;

  const columns: Column<Order>[] = useMemo(
    () => [
      { key: 'order_number', header: 'Order Number' },
      { key: 'customer_email', header: 'Customer Email' },
      {
        key: 'status',
        header: 'Status',
        render: (item) => <StatusBadge status={item.status} />,
      },
      {
        key: 'grand_total',
        header: 'Grand Total',
        render: (item) => formatMAD(item.grand_total),
      },
      {
        key: 'placed_at',
        header: 'Placed At',
        render: (item) => format(new Date(item.placed_at), 'MMM d, yyyy'),
      },
    ],
    [],
  );

  return (
    <div className="space-y-6">
      <PageHeader title="Orders" description="Manage customer orders" />

      <div className="flex items-center gap-4">
        <Select value={statusFilter} onValueChange={(val) => { setStatusFilter(val ?? ''); setPage(1); }}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Filter by status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            {ORDER_STATUSES.map((s) => (
              <SelectItem key={s} value={s} className="capitalize">
                {s.charAt(0).toUpperCase() + s.slice(1)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <DataTable<Order & Record<string, unknown>>
        columns={columns as Column<Order & Record<string, unknown>>[]}
        data={orders as (Order & Record<string, unknown>)[]}
        loading={isLoading}
        searchPlaceholder="Search by order number..."
        searchValue={search}
        onSearchChange={(val) => {
          setSearch(val);
          setPage(1);
        }}
        page={pagination?.page ?? page}
        totalPages={pagination?.totalPages ?? 1}
        total={pagination?.total}
        onPageChange={setPage}
        onRowClick={(item) => navigate(`/orders/${item.id}`)}
        emptyMessage="No orders found"
      />
    </div>
  );
}

export default OrdersPage;
