import { useParams, useNavigate } from 'react-router-dom';
import { usePayment } from '@/hooks/use-payments';
import type { Payment } from '@/types/payment';
import { PageHeader } from '@/components/shared/page-header';
import { StatusBadge } from '@/components/shared/status-badge';
import { LoadingSpinner } from '@/components/shared/loading-spinner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { ArrowLeft } from 'lucide-react';
import { format } from 'date-fns';

const formatMAD = (amount: number) =>
  new Intl.NumberFormat('fr-MA', { style: 'currency', currency: 'MAD' }).format(amount);

function DetailRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between py-2">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className="text-sm font-medium">{children}</span>
    </div>
  );
}

function PaymentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data, isLoading, isError } = usePayment(id ?? '');

  const payment = data as Payment | undefined;

  if (isLoading) return <LoadingSpinner />;

  if (isError || !payment) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Payment Not Found"
          actions={
            <Button variant="outline" onClick={() => navigate('/payments')}>
              <ArrowLeft className="mr-2 h-4 w-4" /> Back to Payments
            </Button>
          }
        />
        <p className="text-sm text-muted-foreground">The payment you are looking for does not exist or could not be loaded.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Payment Details"
        actions={
          <Button variant="outline" onClick={() => navigate('/payments')}>
            <ArrowLeft className="mr-2 h-4 w-4" /> Back to Payments
          </Button>
        }
      />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Payment Information</CardTitle>
        </CardHeader>
        <CardContent className="space-y-1">
          <DetailRow label="Order Number">{payment.order_number ?? payment.order_id}</DetailRow>
          <Separator />
          <DetailRow label="Provider"><span className="capitalize">{payment.provider}</span></DetailRow>
          <Separator />
          <DetailRow label="Status"><StatusBadge status={payment.status} /></DetailRow>
          <Separator />
          <DetailRow label="Amount">{formatMAD(payment.amount)}</DetailRow>
          <Separator />
          <DetailRow label="Currency">{payment.currency.toUpperCase()}</DetailRow>
          <Separator />
          <DetailRow label="Provider Payment ID">{payment.provider_payment_id ?? '—'}</DetailRow>
          <Separator />
          <DetailRow label="Created">{format(new Date(payment.created_at), 'MMM d, yyyy')}</DetailRow>
          <Separator />
          <DetailRow label="Updated">{format(new Date(payment.updated_at), 'MMM d, yyyy')}</DetailRow>
        </CardContent>
      </Card>
    </div>
  );
}

export default PaymentDetailPage;
