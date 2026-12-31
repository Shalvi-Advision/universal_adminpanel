import type { RouteObject } from 'react-router';

import { Suspense } from 'react';
import { Outlet } from 'react-router-dom';
import { varAlpha } from 'minimal-shared/utils';

import Box from '@mui/material/Box';
import LinearProgress, { linearProgressClasses } from '@mui/material/LinearProgress';

import {
  ReportGuard,
  ImageCdnGuard,
  ProtectedRoute,
  PermissionGuard,
  SuperAdminGuard,
} from 'src/routes/components';

import { lazyWithRetry } from 'src/utils/lazy-with-retry';

import { AuthLayout } from 'src/layouts/auth';
import { DashboardLayout } from 'src/layouts/dashboard';
import { RetailOnly } from 'src/pages/food/components/food-common';

// ----------------------------------------------------------------------

export const DashboardPage = lazyWithRetry(() => import('src/pages/dashboard'));
export const SignInPage = lazyWithRetry(() => import('src/pages/sign-in'));
export const UsersPage = lazyWithRetry(() => import('src/pages/users'));
export const OrdersPage = lazyWithRetry(() => import('src/pages/orders'));
export const PaymentRecoveryPage = lazyWithRetry(() => import('src/pages/payment-recovery'));
export const NotificationsPage = lazyWithRetry(() => import('src/pages/notifications'));
export const EcommerceDepartmentsPage = lazyWithRetry(
  () => import('src/pages/ecommerce/departments')
);
export const EcommerceCategoriesPage = lazyWithRetry(
  () => import('src/pages/ecommerce/categories')
);
export const EcommerceSubcategoriesPage = lazyWithRetry(
  () => import('src/pages/ecommerce/subcategories')
);
export const EcommerceProductsPage = lazyWithRetry(() => import('src/pages/ecommerce/products'));
export const FoodMenuItemsPage = lazyWithRetry(() => import('src/pages/food/menu-items'));
export const FoodMenuCategoriesPage = lazyWithRetry(() => import('src/pages/food/menu-categories'));
export const FoodAddonGroupsPage = lazyWithRetry(() => import('src/pages/food/addon-groups'));
export const FoodCuisinesPage = lazyWithRetry(() => import('src/pages/food/cuisines'));
export const FoodTablesPage = lazyWithRetry(() => import('src/pages/food/tables'));
export const FoodTableBookingsPage = lazyWithRetry(() => import('src/pages/food/table-bookings'));
export const FoodBanquetHallsPage = lazyWithRetry(() => import('src/pages/food/banquet-halls'));
export const FoodBanquetBookingsPage = lazyWithRetry(() => import('src/pages/food/banquet-bookings'));
export const OutletPincodesPage = lazyWithRetry(() => import('src/pages/outlet/pincodes'));
export const OutletStoresPage = lazyWithRetry(() => import('src/pages/outlet/stores'));
export const OutletPaymentModesPage = lazyWithRetry(() => import('src/pages/outlet/payment-modes'));
export const OutletDeliverySlotsPage = lazyWithRetry(
  () => import('src/pages/outlet/delivery-slots')
);
export const OutletDeliveryFeesPage = lazyWithRetry(() => import('src/pages/outlet/delivery-fees'));
export const ReportsProcurementPage = lazyWithRetry(() => import('src/pages/reports/procurement'));
export const ReportsRegisteredCustomersPage = lazyWithRetry(
  () => import('src/pages/reports/registered-customers')
);
export const ReportsFirstOrderTrackingPage = lazyWithRetry(
  () => import('src/pages/reports/first-order-tracking')
);
export const ReportsCustomerOrderTrackingPage = lazyWithRetry(
  () => import('src/pages/reports/customer-order-tracking')
);
export const ReportsCancelledOrdersPage = lazyWithRetry(
  () => import('src/pages/reports/cancelled-orders')
);
export const ReportsModifiedOrdersPage = lazyWithRetry(
  () => import('src/pages/reports/modified-orders')
);
export const ReportsRepeatCustomerRatePage = lazyWithRetry(
  () => import('src/pages/reports/repeat-customer-rate')
);
export const ReportsOutOfStockProductsPage = lazyWithRetry(
  () => import('src/pages/reports/out-of-stock-products')
);
export const ReportsOrderDetailsPage = lazyWithRetry(() => import('src/pages/reports/order-details'));
export const ReportsProductWiseSalePage = lazyWithRetry(
  () => import('src/pages/reports/product-wise-sale')
);
export const ReportsDayWiseSalesPage = lazyWithRetry(() => import('src/pages/reports/day-wise-sales'));
export const ReportsMonthWiseSalesPage = lazyWithRetry(
  () => import('src/pages/reports/month-wise-sales')
);
export const ReportsStoreWiseSalesPage = lazyWithRetry(
  () => import('src/pages/reports/store-wise-sales')
);
export const LoyaltyDashboardPage = lazyWithRetry(() => import('src/pages/loyalty/dashboard'));
export const LoyaltyRulesPage = lazyWithRetry(() => import('src/pages/loyalty/rules'));
export const LoyaltyRewardsPage = lazyWithRetry(() => import('src/pages/loyalty/rewards'));
export const LoyaltyTiersPage = lazyWithRetry(() => import('src/pages/loyalty/tiers'));
export const LoyaltyCardSettingsPage = lazyWithRetry(() => import('src/pages/loyalty/card-settings'));
export const LoyaltyCampaignsPage = lazyWithRetry(() => import('src/pages/loyalty/campaigns'));
export const LoyaltyChallengesPage = lazyWithRetry(() => import('src/pages/loyalty/challenges'));
export const LoyaltyCustomersPage = lazyWithRetry(() => import('src/pages/loyalty/customers'));
export const LoyaltyReferralsPage = lazyWithRetry(() => import('src/pages/loyalty/referrals'));
export const LoyaltyAuditLogsPage = lazyWithRetry(() => import('src/pages/loyalty/audit-logs'));
export const DynamicBestSellersPage = lazyWithRetry(() => import('src/pages/dynamic/best-sellers'));
export const DynamicTopSellersPage = lazyWithRetry(() => import('src/pages/dynamic/top-sellers'));
export const DynamicAdvertisementsPage = lazyWithRetry(
  () => import('src/pages/dynamic/advertisements')
);
export const DynamicPopularCategoriesPage = lazyWithRetry(
  () => import('src/pages/dynamic/popular-categories')
);
export const DynamicBannersPage = lazyWithRetry(() => import('src/pages/dynamic/banners'));
export const DynamicSeasonalCategoriesPage = lazyWithRetry(
  () => import('src/pages/dynamic/seasonal-categories')
);
export const OffersPage = lazyWithRetry(() => import('src/pages/offers'));
export const AdminPermissionsPage = lazyWithRetry(() => import('src/pages/admin-permissions'));
export const ManageSubscriptionsPage = lazyWithRetry(
  () => import('src/pages/manage-subscriptions')
);
export const BrandingPage = lazyWithRetry(() => import('src/pages/branding'));
export const SplashScreenPage = lazyWithRetry(() => import('src/pages/screens/splash'));
export const OnboardingScreenPage = lazyWithRetry(() => import('src/pages/screens/onboarding'));
export const HomeScreenPage = lazyWithRetry(() => import('src/pages/screens/home'));
export const ContentScreenPage = lazyWithRetry(() => import('src/pages/screens/content'));
export const AppConfigPage = lazyWithRetry(() => import('src/pages/app-config'));
export const IntegrationsPage = lazyWithRetry(() => import('src/pages/integrations'));
export const ImageCdnPage = lazyWithRetry(() => import('src/pages/image-cdn'));
export const ActivityLogsPage = lazyWithRetry(() => import('src/pages/activity-logs'));
export const DigitalCartPage = lazyWithRetry(() => import('src/pages/digital-cart'));
export const DigitalCartUiPage = lazyWithRetry(() => import('src/pages/digital-cart-ui'));
export const PromoPagePage = lazyWithRetry(() => import('src/pages/promo-page'));
export const PublicPromoPage = lazyWithRetry(() => import('src/pages/public-promo-page'));
export const PublicDeleteAccountPage = lazyWithRetry(() => import('src/pages/public-delete-account'));
export const Page404 = lazyWithRetry(() => import('src/pages/page-not-found'));

const renderFallback = () => (
  <Box
    sx={{
      display: 'flex',
      flex: '1 1 auto',
      alignItems: 'center',
      justifyContent: 'center',
    }}
  >
    <LinearProgress
      sx={{
        width: 1,
        maxWidth: 320,
        bgcolor: (theme) => varAlpha(theme.vars.palette.text.primaryChannel, 0.16),
        [`& .${linearProgressClasses.bar}`]: { bgcolor: 'text.primary' },
      }}
    />
  </Box>
);

export const routesSection: RouteObject[] = [
  {
    index: true,
    element: (
      <AuthLayout>
        <SignInPage />
      </AuthLayout>
    ),
  },
  {
    path: 'sign-in',
    element: (
      <AuthLayout>
        <SignInPage />
      </AuthLayout>
    ),
  },
  {
    element: (
      <ProtectedRoute>
        <DashboardLayout>
          <Suspense fallback={renderFallback()}>
            <Outlet />
          </Suspense>
        </DashboardLayout>
      </ProtectedRoute>
    ),
    children: [
      {
        path: 'dashboard',
        element: (
          <PermissionGuard section="dashboard">
            <DashboardPage />
          </PermissionGuard>
        ),
      },
      {
        path: 'users',
        element: (
          <PermissionGuard section="users">
            <UsersPage />
          </PermissionGuard>
        ),
      },
      {
        path: 'orders',
        element: (
          <PermissionGuard section="orders">
            <OrdersPage />
          </PermissionGuard>
        ),
      },
      {
        path: 'payment-recovery',
        element: (
          <PermissionGuard section="paymentRecovery">
            <PaymentRecoveryPage />
          </PermissionGuard>
        ),
      },
      {
        path: 'notifications',
        element: (
          <PermissionGuard section="notifications">
            <NotificationsPage />
          </PermissionGuard>
        ),
      },
      {
        path: 'offers',
        element: (
          <PermissionGuard section="offers">
            <OffersPage />
          </PermissionGuard>
        ),
      },
      {
        path: 'ecommerce/departments',
        element: (
          <PermissionGuard section="ecommerce">
            <RetailOnly>
              <EcommerceDepartmentsPage />
            </RetailOnly>
          </PermissionGuard>
        ),
      },
      {
        path: 'ecommerce/categories',
        element: (
          <PermissionGuard section="ecommerce">
            <RetailOnly>
              <EcommerceCategoriesPage />
            </RetailOnly>
          </PermissionGuard>
        ),
      },
      {
        path: 'ecommerce/subcategories',
        element: (
          <PermissionGuard section="ecommerce">
            <RetailOnly>
              <EcommerceSubcategoriesPage />
            </RetailOnly>
          </PermissionGuard>
        ),
      },
      {
        path: 'ecommerce/products',
        element: (
          <PermissionGuard section="ecommerce">
            <RetailOnly>
              <EcommerceProductsPage />
            </RetailOnly>
          </PermissionGuard>
        ),
      },
      {
        path: 'food/menu-items',
        element: (
          <PermissionGuard section="food">
            <FoodMenuItemsPage />
          </PermissionGuard>
        ),
      },
      {
        path: 'food/menu-categories',
        element: (
          <PermissionGuard section="food">
            <FoodMenuCategoriesPage />
          </PermissionGuard>
        ),
      },
      {
        path: 'food/addon-groups',
        element: (
          <PermissionGuard section="food">
            <FoodAddonGroupsPage />
          </PermissionGuard>
        ),
      },
      {
        path: 'food/cuisines',
        element: (
          <PermissionGuard section="food">
            <FoodCuisinesPage />
          </PermissionGuard>
        ),
      },
      {
        path: 'food/tables',
        element: (
          <PermissionGuard section="food">
            <FoodTablesPage />
          </PermissionGuard>
        ),
      },
      {
        path: 'food/table-bookings',
        element: (
          <PermissionGuard section="food">
            <FoodTableBookingsPage />
          </PermissionGuard>
        ),
      },
      {
        path: 'food/banquet-halls',
        element: (
          <PermissionGuard section="food">
            <FoodBanquetHallsPage />
          </PermissionGuard>
        ),
      },
      {
        path: 'food/banquet-bookings',
        element: (
          <PermissionGuard section="food">
            <FoodBanquetBookingsPage />
          </PermissionGuard>
        ),
      },
      {
        path: 'outlet/pincodes',
        element: (
          <PermissionGuard section="outlet">
            <OutletPincodesPage />
          </PermissionGuard>
        ),
      },
      {
        path: 'outlet/stores',
        element: (
          <PermissionGuard section="outlet">
            <OutletStoresPage />
          </PermissionGuard>
        ),
      },
      {
        path: 'outlet/payment-modes',
        element: (
          <PermissionGuard section="outlet">
            <OutletPaymentModesPage />
          </PermissionGuard>
        ),
      },
      {
        path: 'outlet/delivery-slots',
        element: (
          <PermissionGuard section="outlet">
            <OutletDeliverySlotsPage />
          </PermissionGuard>
        ),
      },
      {
        path: 'outlet/delivery-fees',
        element: (
          <PermissionGuard section="outlet">
            <OutletDeliveryFeesPage />
          </PermissionGuard>
        ),
      },
      {
        path: 'reports/procurement',
        element: (
          <ReportGuard reportKey="procurement">
            <ReportsProcurementPage />
          </ReportGuard>
        ),
      },
      {
        path: 'reports/registered-customers',
        element: (
          <ReportGuard reportKey="registeredCustomers">
            <ReportsRegisteredCustomersPage />
          </ReportGuard>
        ),
      },
      {
        path: 'reports/first-order-tracking',
        element: (
          <ReportGuard reportKey="firstOrderTracking">
            <ReportsFirstOrderTrackingPage />
          </ReportGuard>
        ),
      },
      {
        path: 'reports/customer-order-tracking',
        element: (
          <ReportGuard reportKey="customerOrderTracking">
            <ReportsCustomerOrderTrackingPage />
          </ReportGuard>
        ),
      },
      {
        path: 'reports/cancelled-orders',
        element: (
          <ReportGuard reportKey="cancelledOrders">
            <ReportsCancelledOrdersPage />
          </ReportGuard>
        ),
      },
      {
        path: 'reports/modified-orders',
        element: (
          <ReportGuard reportKey="modifiedOrders">
            <ReportsModifiedOrdersPage />
          </ReportGuard>
        ),
      },
      {
        path: 'reports/repeat-customer-rate',
        element: (
          <ReportGuard reportKey="repeatCustomerRate">
            <ReportsRepeatCustomerRatePage />
          </ReportGuard>
        ),
      },
      {
        path: 'reports/out-of-stock-products',
        element: (
          <ReportGuard reportKey="outOfStockProducts">
            <ReportsOutOfStockProductsPage />
          </ReportGuard>
        ),
      },
      {
        path: 'reports/order-details',
        element: (
          <ReportGuard reportKey="orderDetails">
            <ReportsOrderDetailsPage />
          </ReportGuard>
        ),
      },
      {
        path: 'reports/product-wise-sale',
        element: (
          <ReportGuard reportKey="productWiseSale">
            <ReportsProductWiseSalePage />
          </ReportGuard>
        ),
      },
      {
        path: 'reports/day-wise-sales',
        element: (
          <ReportGuard reportKey="dayWiseSales">
            <ReportsDayWiseSalesPage />
          </ReportGuard>
        ),
      },
      {
        path: 'reports/month-wise-sales',
        element: (
          <ReportGuard reportKey="monthWiseSales">
            <ReportsMonthWiseSalesPage />
          </ReportGuard>
        ),
      },
      {
        path: 'reports/store-wise-sales',
        element: (
          <ReportGuard reportKey="storeWiseSales">
            <ReportsStoreWiseSalesPage />
          </ReportGuard>
        ),
      },
      {
        path: 'loyalty/dashboard',
        element: (
          <PermissionGuard section="loyalty">
            <LoyaltyDashboardPage />
          </PermissionGuard>
        ),
      },
      {
        path: 'loyalty/rules',
        element: (
          <PermissionGuard section="loyalty">
            <LoyaltyRulesPage />
          </PermissionGuard>
        ),
      },
      {
        path: 'loyalty/rewards',
        element: (
          <PermissionGuard section="loyalty">
            <LoyaltyRewardsPage />
          </PermissionGuard>
        ),
      },
      {
        path: 'loyalty/tiers',
        element: (
          <PermissionGuard section="loyalty">
            <LoyaltyTiersPage />
          </PermissionGuard>
        ),
      },
      {
        path: 'loyalty/card-settings',
        element: (
          <PermissionGuard section="loyalty">
            <LoyaltyCardSettingsPage />
          </PermissionGuard>
        ),
      },
      {
        path: 'loyalty/campaigns',
        element: (
          <PermissionGuard section="loyalty">
            <LoyaltyCampaignsPage />
          </PermissionGuard>
        ),
      },
      {
        path: 'loyalty/challenges',
        element: (
          <PermissionGuard section="loyalty">
            <LoyaltyChallengesPage />
          </PermissionGuard>
        ),
      },
      {
        path: 'loyalty/customers',
        element: (
          <PermissionGuard section="loyalty">
            <LoyaltyCustomersPage />
          </PermissionGuard>
        ),
      },
      {
        path: 'loyalty/referrals',
        element: (
          <PermissionGuard section="loyalty">
            <LoyaltyReferralsPage />
          </PermissionGuard>
        ),
      },
      {
        path: 'loyalty/audit-logs',
        element: (
          <PermissionGuard section="loyalty">
            <LoyaltyAuditLogsPage />
          </PermissionGuard>
        ),
      },
      {
        path: 'dynamic/best-sellers',
        element: (
          <PermissionGuard section="dynamicSection">
            <DynamicBestSellersPage />
          </PermissionGuard>
        ),
      },
      {
        path: 'dynamic/top-sellers',
        element: (
          <PermissionGuard section="dynamicSection">
            <DynamicTopSellersPage />
          </PermissionGuard>
        ),
      },
      {
        path: 'dynamic/advertisements',
        element: (
          <PermissionGuard section="dynamicSection">
            <DynamicAdvertisementsPage />
          </PermissionGuard>
        ),
      },
      {
        path: 'dynamic/popular-categories',
        element: (
          <PermissionGuard section="dynamicSection">
            <DynamicPopularCategoriesPage />
          </PermissionGuard>
        ),
      },
      {
        path: 'dynamic/banners',
        element: (
          <PermissionGuard section="dynamicSection">
            <DynamicBannersPage />
          </PermissionGuard>
        ),
      },
      {
        path: 'dynamic/seasonal-categories',
        element: (
          <PermissionGuard section="dynamicSection">
            <DynamicSeasonalCategoriesPage />
          </PermissionGuard>
        ),
      },
      {
        path: 'branding',
        element: (
          <PermissionGuard section="dynamicSection">
            <BrandingPage />
          </PermissionGuard>
        ),
      },
      {
        path: 'screens/splash',
        element: (
          <PermissionGuard section="dynamicSection">
            <SplashScreenPage />
          </PermissionGuard>
        ),
      },
      {
        path: 'screens/home',
        element: (
          <PermissionGuard section="dynamicSection">
            <HomeScreenPage />
          </PermissionGuard>
        ),
      },
      {
        path: 'screens/onboarding',
        element: (
          <PermissionGuard section="dynamicSection">
            <OnboardingScreenPage />
          </PermissionGuard>
        ),
      },
      {
        path: 'screens/content',
        element: (
          <PermissionGuard section="dynamicSection">
            <ContentScreenPage />
          </PermissionGuard>
        ),
      },
      {
        path: 'app-config',
        element: (
          <PermissionGuard section="dynamicSection">
            <AppConfigPage />
          </PermissionGuard>
        ),
      },
      // Integrations is super-admin only; the backend enforces it too.
      {
        path: 'integrations',
        element: (
          <SuperAdminGuard>
            <IntegrationsPage />
          </SuperAdminGuard>
        ),
      },
      {
        path: 'digital-cart',
        element: (
          <PermissionGuard section="digitalCart">
            <DigitalCartPage />
          </PermissionGuard>
        ),
      },
      {
        path: 'digital-cart/ui',
        element: (
          <PermissionGuard section="digitalCart">
            <DigitalCartUiPage />
          </PermissionGuard>
        ),
      },
      {
        path: 'promo-page',
        element: (
          <PermissionGuard section="promoPage">
            <PromoPagePage />
          </PermissionGuard>
        ),
      },
      {
        path: 'admin-permissions',
        element: (
          <SuperAdminGuard>
            <AdminPermissionsPage />
          </SuperAdminGuard>
        ),
      },
      {
        path: 'manage-subscriptions',
        element: (
          <SuperAdminGuard>
            <ManageSubscriptionsPage />
          </SuperAdminGuard>
        ),
      },
      // Gated on imageCdnAccess, not isSuperAdmin — most super admins should
      // not see this either. The backend's requireImageCdnAccess enforces
      // the same thing.
      {
        path: 'image-cdn',
        element: (
          <ImageCdnGuard>
            <ImageCdnPage />
          </ImageCdnGuard>
        ),
      },
      {
        path: 'activity-logs',
        element: (
          <SuperAdminGuard>
            <ActivityLogsPage />
          </SuperAdminGuard>
        ),
      },
    ],
  },
  {
    path: '404',
    element: <Page404 />,
  },
  // Public, unauthenticated account-deletion info page (Google Play Data
  // Safety requirement) — must come before the ':projectCode' catch-all
  // below so 'delete-account' isn't swallowed as a project code.
  {
    path: 'delete-account/:projectCode',
    element: <PublicDeleteAccountPage />,
  },
  // Public, unauthenticated promo/download landing page — must stay a
  // top-level sibling (not inside ProtectedRoute/DashboardLayout/AuthLayout)
  // and last among real routes so it only matches when nothing else does.
  {
    path: ':projectCode',
    element: <PublicPromoPage />,
  },
  { path: '*', element: <Page404 /> },
];
