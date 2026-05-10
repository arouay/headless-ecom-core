import { lazy, Suspense } from 'react';
import { createBrowserRouter, Navigate } from 'react-router-dom';
import { AppLayout } from '@/components/layout/app-layout';
import { AuthGuard } from './auth-guard';
import { RoleGuard } from './role-guard';
import { LoadingSpinner } from '@/components/shared/loading-spinner';

// Lazy-loaded pages
const Login = lazy(() => import('@/pages/auth/login'));
const Dashboard = lazy(() => import('@/pages/dashboard/index'));
const Products = lazy(() => import('@/pages/products/index'));
const ProductCreate = lazy(() => import('@/pages/products/create'));
const ProductEdit = lazy(() => import('@/pages/products/edit'));
const Categories = lazy(() => import('@/pages/categories/index'));
const Brands = lazy(() => import('@/pages/brands/index'));
const Orders = lazy(() => import('@/pages/orders/index'));
const OrderDetail = lazy(() => import('@/pages/orders/detail'));
const Customers = lazy(() => import('@/pages/customers/index'));
const CustomerDetail = lazy(() => import('@/pages/customers/detail'));
const Inventory = lazy(() => import('@/pages/inventory/index'));
const Pricing = lazy(() => import('@/pages/pricing/index'));
const PricingEntries = lazy(() => import('@/pages/pricing/entries'));
const Shipping = lazy(() => import('@/pages/shipping/index'));
const Promotions = lazy(() => import('@/pages/promotions/index'));
const Campaigns = lazy(() => import('@/pages/campaigns/index'));
const Reviews = lazy(() => import('@/pages/reviews/index'));
const Payments = lazy(() => import('@/pages/payments/index'));
const PaymentDetail = lazy(() => import('@/pages/payments/detail'));
const Webhooks = lazy(() => import('@/pages/webhooks/index'));
const Notifications = lazy(() => import('@/pages/notifications/index'));
const Markets = lazy(() => import('@/pages/markets/index'));
const Announcements = lazy(() => import('@/pages/announcements/index'));
const AdminUsers = lazy(() => import('@/pages/admin-users/index'));

function SuspenseWrapper({ children }: { children: React.ReactNode }) {
  return <Suspense fallback={<LoadingSpinner />}>{children}</Suspense>;
}

export const router = createBrowserRouter([
  {
    path: '/login',
    element: <SuspenseWrapper><Login /></SuspenseWrapper>,
  },
  {
    element: <AuthGuard />,
    children: [
      {
        element: <AppLayout />,
        children: [
          { index: true, element: <SuspenseWrapper><Dashboard /></SuspenseWrapper> },
          { path: 'products', element: <SuspenseWrapper><Products /></SuspenseWrapper> },
          { path: 'products/create', element: <SuspenseWrapper><ProductCreate /></SuspenseWrapper> },
          { path: 'products/:id/edit', element: <SuspenseWrapper><ProductEdit /></SuspenseWrapper> },
          { path: 'categories', element: <SuspenseWrapper><Categories /></SuspenseWrapper> },
          { path: 'brands', element: <SuspenseWrapper><Brands /></SuspenseWrapper> },
          { path: 'orders', element: <SuspenseWrapper><Orders /></SuspenseWrapper> },
          { path: 'orders/:id', element: <SuspenseWrapper><OrderDetail /></SuspenseWrapper> },
          { path: 'customers', element: <SuspenseWrapper><Customers /></SuspenseWrapper> },
          { path: 'customers/:id', element: <SuspenseWrapper><CustomerDetail /></SuspenseWrapper> },
          { path: 'inventory', element: <SuspenseWrapper><Inventory /></SuspenseWrapper> },
          { path: 'pricing', element: <SuspenseWrapper><Pricing /></SuspenseWrapper> },
          { path: 'pricing/:id/entries', element: <SuspenseWrapper><PricingEntries /></SuspenseWrapper> },
          { path: 'shipping', element: <SuspenseWrapper><Shipping /></SuspenseWrapper> },
          { path: 'promotions', element: <SuspenseWrapper><Promotions /></SuspenseWrapper> },
          { path: 'campaigns', element: <SuspenseWrapper><Campaigns /></SuspenseWrapper> },
          { path: 'reviews', element: <SuspenseWrapper><Reviews /></SuspenseWrapper> },
          { path: 'payments', element: <SuspenseWrapper><Payments /></SuspenseWrapper> },
          { path: 'payments/:id', element: <SuspenseWrapper><PaymentDetail /></SuspenseWrapper> },
          { path: 'webhooks', element: <SuspenseWrapper><Webhooks /></SuspenseWrapper> },
          { path: 'notifications', element: <SuspenseWrapper><Notifications /></SuspenseWrapper> },
          { path: 'markets', element: <SuspenseWrapper><Markets /></SuspenseWrapper> },
          { path: 'announcements', element: <SuspenseWrapper><Announcements /></SuspenseWrapper> },
          {
            element: <RoleGuard allowedRoles={['super_admin']} />,
            children: [
              { path: 'admin-users', element: <SuspenseWrapper><AdminUsers /></SuspenseWrapper> },
            ],
          },
          { path: '*', element: <Navigate to="/" replace /> },
        ],
      },
    ],
  },
]);
