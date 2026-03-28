import { useState, useMemo } from 'react';
import { useReviews, useModerateReview, useDeleteReview } from '@/hooks/use-reviews';
import type { Review } from '@/types/review';
import { PageHeader } from '@/components/shared/page-header';
import { DataTable, type Column } from '@/components/shared/data-table';
import { StatusBadge } from '@/components/shared/status-badge';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { MoreHorizontal, Check, XCircle, Trash2, Star } from 'lucide-react';
import { format } from 'date-fns';

function StarRating({ rating }: { rating: number }) {
  return (
    <div className="flex items-center gap-0.5">
      {Array.from({ length: 5 }).map((_, i) => (
        <Star
          key={i}
          className={`h-4 w-4 ${i < rating ? 'fill-yellow-400 text-yellow-400' : 'text-muted-foreground/30'}`}
        />
      ))}
    </div>
  );
}

function ReviewsPage() {
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const { data, isLoading } = useReviews({
    page,
    limit: 20,
    status: statusFilter !== 'all' ? statusFilter : undefined,
  });

  const moderateReview = useModerateReview();
  const deleteReview = useDeleteReview();

  const reviews = Array.isArray(data) ? data as Review[] : ((data as { data: Review[] })?.data ?? []) as Review[];
  const pagination = !Array.isArray(data) ? (data as { pagination?: { page: number; totalPages: number; total: number } })?.pagination : undefined;

  const [deleteTarget, setDeleteTarget] = useState<Review | null>(null);

  const handleModerate = (id: string, status: 'approved' | 'rejected') => {
    moderateReview.mutate({ id, data: { status } });
  };

  const handleDelete = () => {
    if (!deleteTarget) return;
    deleteReview.mutate(deleteTarget.id, { onSuccess: () => setDeleteTarget(null) });
  };

  const columns: Column<Review>[] = useMemo(
    () => [
      { key: 'product_name', header: 'Product', render: (item) => item.product_name ?? item.product_id },
      { key: 'customer', header: 'Customer', render: (item) => item.customer_name ?? item.customer_email ?? item.customer_id },
      { key: 'rating', header: 'Rating', render: (item) => <StarRating rating={item.rating} /> },
      { key: 'title', header: 'Title', render: (item) => item.title ?? '—' },
      { key: 'status', header: 'Status', render: (item) => <StatusBadge status={item.status} /> },
      { key: 'created_at', header: 'Created', render: (item) => format(new Date(item.created_at), 'MMM d, yyyy') },
      {
        key: 'actions', header: '', className: 'w-[60px]',
        render: (item) => (
          <DropdownMenu>
            <DropdownMenuTrigger render={<Button variant="ghost" size="icon" />}>
              <MoreHorizontal className="h-4 w-4" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {item.status !== 'approved' && (
                <DropdownMenuItem onClick={() => handleModerate(item.id, 'approved')}>
                  <Check className="mr-2 h-4 w-4" /> Approve
                </DropdownMenuItem>
              )}
              {item.status !== 'rejected' && (
                <DropdownMenuItem onClick={() => handleModerate(item.id, 'rejected')}>
                  <XCircle className="mr-2 h-4 w-4" /> Reject
                </DropdownMenuItem>
              )}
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

  return (
    <div className="space-y-6">
      <PageHeader title="Reviews" description="Moderate product reviews" />

      <div className="flex items-center gap-4">
        <Select value={statusFilter} onValueChange={(val) => { setStatusFilter(val ?? ''); setPage(1); }}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Filter by status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="approved">Approved</SelectItem>
            <SelectItem value="rejected">Rejected</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <DataTable<Review & Record<string, unknown>>
        columns={columns as Column<Review & Record<string, unknown>>[]}
        data={reviews as (Review & Record<string, unknown>)[]}
        loading={isLoading}
        page={pagination?.page ?? page}
        totalPages={pagination?.totalPages ?? 1}
        total={pagination?.total}
        onPageChange={setPage}
        emptyMessage="No reviews found"
      />

      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete Review"
        description="Are you sure you want to delete this review? This action cannot be undone."
        onConfirm={handleDelete}
        loading={deleteReview.isPending}
      />
    </div>
  );
}

export default ReviewsPage;
