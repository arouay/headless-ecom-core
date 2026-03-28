import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useOrder, useUpdateOrderStatus, useRefundOrder } from '@/hooks/use-orders';
import type { Order, OrderStatus } from '@/types/order';
import { PageHeader } from '@/components/shared/page-header';
import { StatusBadge } from '@/components/shared/status-badge';
import { LoadingSpinner } from '@/components/shared/loading-spinner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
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
import { Separator } from '@/components/ui/separator';
import { ArrowLeft } from 'lucide-react';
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

function renderAddress(address: Record<string, unknown>) {
  if (!address || Object.keys(address).length === 0) {
    return <p className="text-sm text-muted-foreground">No address provided</p>;
  }
  return (
    <div className="text-sm space-y-1">
      {!!address.first_name && <p className="font-medium">{String(address.first_name)} {String(address.last_name ?? '')}</p>}
      {!!address.address_line1 && <p>{String(address.address_line1)}</p>}
      {!!address.address_line2 && <p>{String(address.address_line2)}</p>}
      <p>
        {[address.city, address.province, address.postal_code].filter(Boolean).map(v => String(v)).join(', ')}
      </p>
      {!!address.country_code && <p>{String(address.country_code)}</p>}
      {!!address.phone && <p className="text-muted-foreground">{String(address.phone)}</p>}
    </div>
  );
}

function OrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data, isLoading, isError } = useOrder(id!);
  const updateStatus = useUpdateOrderStatus();
  const refundOrder = useRefundOrder();

  const [newStatus, setNewStatus] = useState<string>('');
  const [statusNote, setStatusNote] = useState('');
  const [refundOpen, setRefundOpen] = useState(false);
  const [refundAmount, setRefundAmount] = useState('');
  const [refundReason, setRefundReason] = useState('');

  if (isLoading) return <LoadingSpinner />;

  if (isError || !data) {
    return (
      <div className="space-y-6">
        <PageHeader title="Order Not Found" description="The order could not be loaded." />
        <Button variant="outline" onClick={() => navigate('/orders')}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Orders
        </Button>
      </div>
    );
  }

  const order = data as Order;

  const handleStatusUpdate = () => {
    if (!newStatus || !id) return;
    updateStatus.mutate(
      { id, data: { status: newStatus as OrderStatus, note: statusNote || undefined } },
      {
        onSuccess: () => {
          setNewStatus('');
          setStatusNote('');
        },
      },
    );
  };

  const handleRefund = () => {
    if (!refundAmount || !id) return;
    refundOrder.mutate(
      { id, data: { amount: parseFloat(refundAmount), reason: refundReason || undefined } },
      {
        onSuccess: () => {
          setRefundOpen(false);
          setRefundAmount('');
          setRefundReason('');
        },
      },
    );
  };

  const canRefund = order.status === 'confirmed' || order.status === 'delivered';

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Order ${order.order_number}`}
        description={`Placed on ${format(new Date(order.placed_at), 'MMM d, yyyy')}`}
        actions={
          <Button variant="outline" onClick={() => navigate('/orders')}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Orders
          </Button>
        }
      />

      {/* Order Info */}
      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Order Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">Order Number</span>
              <span className="text-sm font-medium">{order.order_number}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">Status</span>
              <StatusBadge status={order.status} />
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">Customer Email</span>
              <span className="text-sm">{order.customer_email}</span>
            </div>
            {order.customer_phone && (
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">Phone</span>
                <span className="text-sm">{order.customer_phone}</span>
              </div>
            )}
            {order.coupon_code && (
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">Coupon</span>
                <span className="text-sm font-mono">{order.coupon_code}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">Placed At</span>
              <span className="text-sm">{format(new Date(order.placed_at), 'MMM d, yyyy')}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">Last Updated</span>
              <span className="text-sm">{format(new Date(order.updated_at), 'MMM d, yyyy')}</span>
            </div>
          </CardContent>
        </Card>

        {/* Order Totals */}
        <Card>
          <CardHeader>
            <CardTitle>Order Totals</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">Subtotal</span>
              <span className="text-sm">{formatMAD(order.subtotal)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">Discount</span>
              <span className="text-sm text-red-600">-{formatMAD(order.discount_total)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">Shipping</span>
              <span className="text-sm">{formatMAD(order.shipping_total)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">Tax</span>
              <span className="text-sm">{formatMAD(order.tax_total)}</span>
            </div>
            <Separator />
            <div className="flex justify-between">
              <span className="text-sm font-semibold">Grand Total</span>
              <span className="text-sm font-semibold">{formatMAD(order.grand_total)}</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Items */}
      {order.items && order.items.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Items</CardTitle>
            <CardDescription>{order.items.length} item{order.items.length !== 1 ? 's' : ''}</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Product</TableHead>
                    <TableHead>Variant</TableHead>
                    <TableHead>SKU</TableHead>
                    <TableHead className="text-right">Qty</TableHead>
                    <TableHead className="text-right">Unit Price</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {order.items.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell className="font-medium">{item.product_name}</TableCell>
                      <TableCell>{item.variant_name}</TableCell>
                      <TableCell className="font-mono text-sm">{item.sku}</TableCell>
                      <TableCell className="text-right">{item.quantity}</TableCell>
                      <TableCell className="text-right">{formatMAD(item.unit_price)}</TableCell>
                      <TableCell className="text-right">{formatMAD(item.total)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Addresses */}
      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Shipping Address</CardTitle>
          </CardHeader>
          <CardContent>{renderAddress(order.shipping_address)}</CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Billing Address</CardTitle>
          </CardHeader>
          <CardContent>{renderAddress(order.billing_address)}</CardContent>
        </Card>
      </div>

      {/* Status Update */}
      <Card>
        <CardHeader>
          <CardTitle>Update Status</CardTitle>
          <CardDescription>Change the order status and optionally add a note</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
            <div className="space-y-2 sm:w-[200px]">
              <Label>New Status</Label>
              <Select value={newStatus} onValueChange={(v) => setNewStatus(v ?? '')}>
                <SelectTrigger>
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  {ORDER_STATUSES.filter((s) => s !== order.status).map((s) => (
                    <SelectItem key={s} value={s} className="capitalize">
                      {s.charAt(0).toUpperCase() + s.slice(1)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex-1 space-y-2">
              <Label>Note (optional)</Label>
              <Input
                placeholder="Add a note about this status change..."
                value={statusNote}
                onChange={(e) => setStatusNote(e.target.value)}
              />
            </div>
            <Button
              onClick={handleStatusUpdate}
              disabled={!newStatus || updateStatus.isPending}
            >
              {updateStatus.isPending ? 'Updating...' : 'Update Status'}
            </Button>
            {canRefund && (
              <Button variant="destructive" onClick={() => setRefundOpen(true)}>
                Refund
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Status History */}
      {order.status_history && order.status_history.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Status History</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="relative space-y-4">
              {order.status_history.map((entry, idx) => (
                <div key={entry.id} className="flex gap-4">
                  <div className="flex flex-col items-center">
                    <div className="h-3 w-3 rounded-full bg-primary" />
                    {idx < order.status_history!.length - 1 && (
                      <div className="w-px flex-1 bg-border" />
                    )}
                  </div>
                  <div className="pb-4">
                    <div className="flex items-center gap-2">
                      <StatusBadge status={entry.from_status} />
                      <span className="text-sm text-muted-foreground">→</span>
                      <StatusBadge status={entry.to_status} />
                    </div>
                    {entry.note && (
                      <p className="mt-1 text-sm text-muted-foreground">{entry.note}</p>
                    )}
                    <p className="mt-1 text-xs text-muted-foreground">
                      {format(new Date(entry.created_at), 'MMM d, yyyy')}
                      {entry.changed_by && ` by ${entry.changed_by}`}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Refund Dialog */}
      <Dialog open={refundOpen} onOpenChange={setRefundOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Refund Order</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="refund-amount">Amount (MAD)</Label>
              <Input
                id="refund-amount"
                type="number"
                step="0.01"
                min="0"
                max={order.grand_total}
                placeholder={`Max ${formatMAD(order.grand_total)}`}
                value={refundAmount}
                onChange={(e) => setRefundAmount(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="refund-reason">Reason (optional)</Label>
              <Textarea
                id="refund-reason"
                rows={3}
                placeholder="Reason for refund..."
                value={refundReason}
                onChange={(e) => setRefundReason(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRefundOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleRefund}
              disabled={!refundAmount || parseFloat(refundAmount) <= 0 || refundOrder.isPending}
            >
              {refundOrder.isPending ? 'Processing...' : 'Confirm Refund'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default OrderDetailPage;
