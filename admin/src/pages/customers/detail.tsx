import { useParams, useNavigate } from 'react-router-dom';
import { useCustomer, useUpdateCustomer } from '@/hooks/use-customers';
import type { Customer } from '@/types/customer';
import { PageHeader } from '@/components/shared/page-header';
import { LoadingSpinner } from '@/components/shared/loading-spinner';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { ArrowLeft, ShoppingCart, DollarSign } from 'lucide-react';
import { format } from 'date-fns';

const formatMAD = (amount: number) =>
  new Intl.NumberFormat('fr-MA', { style: 'currency', currency: 'MAD' }).format(amount);

function CustomerDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data, isLoading, isError } = useCustomer(id!);
  const updateCustomer = useUpdateCustomer();

  if (isLoading) return <LoadingSpinner />;

  if (isError || !data) {
    return (
      <div className="space-y-6">
        <PageHeader title="Customer Not Found" description="The customer could not be loaded." />
        <Button variant="outline" onClick={() => navigate('/customers')}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Customers
        </Button>
      </div>
    );
  }

  const customer = data as Customer;

  const handleToggle = (field: 'is_active' | 'email_verified', value: boolean) => {
    if (!id) return;
    updateCustomer.mutate({ id, data: { [field]: value } });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${customer.first_name} ${customer.last_name}`}
        description={customer.email}
        actions={
          <Button variant="outline" onClick={() => navigate('/customers')}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Customers
          </Button>
        }
      />

      {/* Stats */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardContent className="flex items-center gap-4 pt-6">
            <div className="rounded-lg bg-primary/10 p-3">
              <ShoppingCart className="h-6 w-6 text-primary" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Total Orders</p>
              <p className="text-2xl font-semibold">{customer.order_count ?? 0}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-4 pt-6">
            <div className="rounded-lg bg-primary/10 p-3">
              <DollarSign className="h-6 w-6 text-primary" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Total Spent</p>
              <p className="text-2xl font-semibold">{formatMAD(customer.total_spent ?? 0)}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Customer Info */}
      <Card>
        <CardHeader>
          <CardTitle>Customer Information</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <p className="text-sm text-muted-foreground">First Name</p>
              <p className="text-sm font-medium">{customer.first_name}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Last Name</p>
              <p className="text-sm font-medium">{customer.last_name}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Email</p>
              <p className="text-sm font-medium">{customer.email}</p>
            </div>
            {customer.phone && (
              <div>
                <p className="text-sm text-muted-foreground">Phone</p>
                <p className="text-sm font-medium">{customer.phone}</p>
              </div>
            )}
            <div>
              <p className="text-sm text-muted-foreground">Member Since</p>
              <p className="text-sm font-medium">{format(new Date(customer.created_at), 'MMM d, yyyy')}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Last Updated</p>
              <p className="text-sm font-medium">{format(new Date(customer.updated_at), 'MMM d, yyyy')}</p>
            </div>
          </div>

          <Separator />

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <Label>Active</Label>
                <p className="text-sm text-muted-foreground">Allow customer to log in and place orders</p>
              </div>
              <Switch
                checked={customer.is_active}
                onCheckedChange={(val) => handleToggle('is_active', val)}
                disabled={updateCustomer.isPending}
              />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <Label>Email Verified</Label>
                <p className="text-sm text-muted-foreground">Mark customer email as verified</p>
              </div>
              <Switch
                checked={customer.email_verified}
                onCheckedChange={(val) => handleToggle('email_verified', val)}
                disabled={updateCustomer.isPending}
              />
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default CustomerDetailPage;
