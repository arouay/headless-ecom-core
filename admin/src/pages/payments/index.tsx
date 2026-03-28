import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { usePayments } from '@/hooks/use-payments';
import type { Payment } from '@/types/payment';
import { PageHeader } from '@/components/shared/page-header';
import { DataTable, type Column } from '@/components/shared/data-table';
import { StatusBadge } from '@/components/shared/status-badge';
import { format } from 'date-fns';

const formatMAD = (amount: number) =>
  new Intl.NumberFormat('fr-MA', { style: 'currency', currency: 'MAD' }).format(amount);

function PaymentsPage() {
  const navigate = useNavigate();
  const [page, setPage] = useState(1);

  const { data, isLoading } = usePayments({ page, limit: 20 });

  const payments = Array.isArray(data) ? data as Payment[] : ((data as { data: Payment[] })?.data ?? []) as Payment[];
  const pagination = !Array.isArray(data) ? (data as { pagination?: { page: number; totalPages: number; total: number } })?.pagination : undefined;

  const columns: Column<Payment>[] = useMemo(
    () => [
      { key: 'order_number', header: 'Order Number', render: (item) => item.order_number ?? item.order_id },
      { key: 'provider', header: 'Provider', render: (item) => <span className="capitalize">{item.provider}</span> },
      { key: 'status', header: 'Status', render: (item) => <StatusBadge status={item.status} /> },
      { key: 'amount', header: 'Amount', render: (item) => formatMAD(item.amount) },
      { key: 'currency', header: 'Currency', render: (item) => item.currency.toUpperCase() },
      { key: 'created_at', header: 'Created', render: (item) => format(new Date(item.created_at), 'MMM d, yyyy') },
    ],
    [],
  );

  return (
    <div className="space-y-6">
      <PageHeader title="Payments" description="View payment transactions" />

      <DataTable<Payment & Record<string, unknown>>
        columns={columns as Column<Payment & Record<string, unknown>>[]}
        data={payments as (Payment & Record<string, unknown>)[]}
        loading={isLoading}
        page={pagination?.page ?? page}
        totalPages={pagination?.totalPages ?? 1}
        total={pagination?.total}
        onPageChange={setPage}
        onRowClick={(item) => navigate(`/payments/${item.id}`)}
        emptyMessage="No payments found"
      />
    </div>
  );
}

export default PaymentsPage;
