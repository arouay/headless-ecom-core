import { useDashboard } from '@/hooks/use-dashboard';
import type { DashboardStats, DashboardOrder, RevenueDataPoint } from '@/types/dashboard';
import { PageHeader } from '@/components/shared/page-header';
import { StatusBadge } from '@/components/shared/status-badge';
import { LoadingSpinner } from '@/components/shared/loading-spinner';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import { DollarSign, ShoppingCart, Users, Package } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { format } from 'date-fns';

const formatMAD = (value: number) =>
  new Intl.NumberFormat('fr-MA', { style: 'currency', currency: 'MAD' }).format(value);

function StatsCards({ stats }: { stats: DashboardStats }) {
  const cards = [
    { title: 'Total Revenue', value: formatMAD(stats.total_revenue), icon: DollarSign },
    { title: 'Total Orders', value: stats.total_orders.toLocaleString(), icon: ShoppingCart },
    { title: 'Total Customers', value: stats.total_customers.toLocaleString(), icon: Users },
    { title: 'Total Products', value: stats.total_products.toLocaleString(), icon: Package },
  ];

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      {cards.map((card) => (
        <Card key={card.title}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{card.title}</CardTitle>
            <card.icon className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{card.value}</div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

function RevenueChart({ data }: { data: RevenueDataPoint[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Revenue Overview</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="h-[350px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
              <XAxis
                dataKey="date"
                tickFormatter={(val) => format(new Date(val), 'MMM d')}
                className="text-xs"
              />
              <YAxis tickFormatter={(val) => formatMAD(val)} className="text-xs" />
              <Tooltip
                formatter={(value) => [formatMAD(Number(value)), 'Revenue']}
                labelFormatter={(label) => format(new Date(label), 'MMM d, yyyy')}
              />
              <Bar dataKey="revenue" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}

function RecentOrdersTable({ orders }: { orders: DashboardOrder[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Recent Orders</CardTitle>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Order</TableHead>
              <TableHead>Customer</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Total</TableHead>
              <TableHead>Date</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {orders.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="h-24 text-center text-muted-foreground">
                  No recent orders
                </TableCell>
              </TableRow>
            ) : (
              orders.map((order) => (
                <TableRow key={order.id}>
                  <TableCell className="font-medium">{order.order_number}</TableCell>
                  <TableCell>{order.customer_email}</TableCell>
                  <TableCell><StatusBadge status={order.status} /></TableCell>
                  <TableCell className="text-right">{formatMAD(order.grand_total)}</TableCell>
                  <TableCell>{format(new Date(order.placed_at), 'MMM d, yyyy')}</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}

function DashboardPage() {
  const { data, isLoading, error } = useDashboard();

  if (isLoading) return <LoadingSpinner />;

  if (error) {
    return (
      <div className="flex items-center justify-center py-12">
        <p className="text-sm text-destructive">Failed to load dashboard data. Please try again.</p>
      </div>
    );
  }

  const stats = data as DashboardStats;

  return (
    <div className="space-y-6">
      <PageHeader title="Dashboard" description="Overview of your store performance" />
      <StatsCards stats={stats} />
      <div className="grid gap-6 lg:grid-cols-1">
        <RevenueChart data={stats.revenue_by_day} />
      </div>
      <RecentOrdersTable orders={stats.recent_orders} />
    </div>
  );
}

export default DashboardPage;
