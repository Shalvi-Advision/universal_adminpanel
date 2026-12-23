import type { Breakpoint } from '@mui/material/styles';

import { useMemo } from 'react';
import { merge } from 'es-toolkit';
import { useBoolean } from 'minimal-shared/hooks';

import Box from '@mui/material/Box';
import Alert from '@mui/material/Alert';
import { useTheme } from '@mui/material/styles';

import { usePermissions } from 'src/contexts/permissions-context';
import { useBusinessType } from 'src/contexts/business-type-context';

import { NavMobile, NavDesktop } from './nav';
import { layoutClasses } from '../core/classes';
import { _account } from '../nav-config-account';
import { dashboardLayoutVars } from './css-vars';
import { navData } from '../nav-config-dashboard';
import { MainSection } from '../core/main-section';
import { Searchbar } from '../components/searchbar';
import { MenuButton } from '../components/menu-button';
import { HeaderSection } from '../core/header-section';
import { LayoutSection } from '../core/layout-section';
import { AccountPopover } from '../components/account-popover';
import { ProjectSelector } from '../components/project-selector';
import { SubscriptionLock } from '../components/subscription-lock';
import { SubscriptionBadge } from '../components/subscription-badge';
import { NotificationsPopover } from '../components/notifications-popover';

import type { MainSectionProps } from '../core/main-section';
import type { HeaderSectionProps } from '../core/header-section';
import type { LayoutSectionProps } from '../core/layout-section';

// ----------------------------------------------------------------------

type LayoutBaseProps = Pick<LayoutSectionProps, 'sx' | 'children' | 'cssVars'>;

export type DashboardLayoutProps = LayoutBaseProps & {
  layoutQuery?: Breakpoint;
  slotProps?: {
    header?: HeaderSectionProps;
    main?: MainSectionProps;
  };
};

export function DashboardLayout({
  sx,
  cssVars,
  children,
  slotProps,
  layoutQuery = 'lg',
}: DashboardLayoutProps) {
  const theme = useTheme();
  const { canAccessSection, canAccessReport, isSuperAdmin, hasImageCdnAccess } = usePermissions();
  const { hasFood, hasRetail } = useBusinessType();

  const filteredNavData = useMemo(() => {
    // Recursive: a superAdminOnly or permission-gated entry nested under a
    // group has to be filtered too, otherwise restricted pages stay visible in
    // the sidebar as soon as they move under one.
    const filter = (items: typeof navData): typeof navData =>
      items
        .filter((item) => {
          // Ecommerce for grocery clients, Food for restaurant clients
          // (both for hybrid). Hidden while the client's type loads.
          if (item.vertical === 'retail' && !hasRetail) return false;
          if (item.vertical === 'food' && !hasFood) return false;
          if (item.superAdminOnly) return isSuperAdmin;
          if (item.imageCdnAccessOnly) return hasImageCdnAccess;
          // Per-report gate (Reports section children) — checked before the
          // parent's permissionSection so each report can be shown/hidden
          // independently; canAccessReport already re-checks 'reports.view'.
          if (item.reportKey) return canAccessReport(item.reportKey);
          if (item.permissionSection) return canAccessSection(item.permissionSection);
          return true;
        })
        .map((item) => (item.children ? { ...item, children: filter(item.children) } : item));

    return filter(navData);
  }, [canAccessSection, canAccessReport, isSuperAdmin, hasImageCdnAccess, hasFood, hasRetail]);

  const { value: open, onFalse: onClose, onTrue: onOpen } = useBoolean();

  const renderHeader = () => {
    const headerSlotProps: HeaderSectionProps['slotProps'] = {
      container: {
        maxWidth: false,
      },
    };

    const headerSlots: HeaderSectionProps['slots'] = {
      topArea: (
        <Alert severity="info" sx={{ display: 'none', borderRadius: 0 }}>
          This is an info Alert.
        </Alert>
      ),
      leftArea: (
        <>
          {/** @slot Nav mobile */}
          <MenuButton
            onClick={onOpen}
            sx={{ mr: 1, ml: -1, [theme.breakpoints.up(layoutQuery)]: { display: 'none' } }}
          />
          <NavMobile data={filteredNavData} open={open} onClose={onClose} />
        </>
      ),
      rightArea: (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: { xs: 0.5, sm: 1 } }}>
          {/** @slot Project switcher */}
          <ProjectSelector />

          {/** @slot Subscription badge */}
          <SubscriptionBadge />

          {/** @slot Searchbar */}
          <Searchbar />

          {/** @slot Notifications popover */}
          <NotificationsPopover />

          {/** @slot Account drawer */}
          <AccountPopover data={_account} />
        </Box>
      ),
    };

    return (
      <HeaderSection
        disableElevation
        layoutQuery={layoutQuery}
        {...slotProps?.header}
        slots={{ ...headerSlots, ...slotProps?.header?.slots }}
        slotProps={merge(headerSlotProps, slotProps?.header?.slotProps ?? {})}
        sx={slotProps?.header?.sx}
      />
    );
  };

  const renderFooter = () => null;

  const renderMain = () => (
    <MainSection {...slotProps?.main}>
      <SubscriptionLock>{children}</SubscriptionLock>
    </MainSection>
  );

  return (
    <LayoutSection
      /** **************************************
       * @Header
       *************************************** */
      headerSection={renderHeader()}
      /** **************************************
       * @Sidebar
       *************************************** */
      sidebarSection={<NavDesktop data={filteredNavData} layoutQuery={layoutQuery} />}
      /** **************************************
       * @Footer
       *************************************** */
      footerSection={renderFooter()}
      /** **************************************
       * @Styles
       *************************************** */
      cssVars={{ ...dashboardLayoutVars(theme), ...cssVars }}
      sx={[
        {
          [`& .${layoutClasses.sidebarContainer}`]: {
            [theme.breakpoints.up(layoutQuery)]: {
              pl: 'var(--layout-nav-vertical-width)',
              transition: theme.transitions.create(['padding-left'], {
                easing: 'var(--layout-transition-easing)',
                duration: 'var(--layout-transition-duration)',
              }),
            },
          },
        },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    >
      {renderMain()}
    </LayoutSection>
  );
}
