import type { ReactNode } from 'react';
import type { PermissionAction, PermissionSection, UserPermissions } from 'src/types/permissions';

import { useMemo, useContext, useCallback, createContext } from 'react';

import { getUserData } from 'src/services/auth';

// ----------------------------------------------------------------------

interface PermissionsContextType {
  permissions: UserPermissions;
  isSuperAdmin: boolean;
  // NOT implied by isSuperAdmin — the backend flag it mirrors
  // (User.imageCdnAccess) is deliberately excluded from every other
  // permission bypass, so most super admins should still see this as false.
  hasImageCdnAccess: boolean;
  hasPermission: (section: PermissionSection, action: PermissionAction) => boolean;
  canAccessSection: (section: PermissionSection) => boolean;
  // Per-report RBAC, layered on top of canAccessSection('reports') — see
  // doc/admin_reports_section_plan.md §4. True only when BOTH the whole
  // Reports section is visible to this admin AND this specific report key
  // has been granted to them.
  canAccessReport: (reportKey: string) => boolean;
}

const PermissionsContext = createContext<PermissionsContextType>({
  permissions: {},
  isSuperAdmin: false,
  hasImageCdnAccess: false,
  hasPermission: () => false,
  canAccessSection: () => false,
  canAccessReport: () => false,
});

export const usePermissions = () => {
  const context = useContext(PermissionsContext);
  if (!context) {
    throw new Error('usePermissions must be used within PermissionsProvider');
  }
  return context;
};

interface PermissionsProviderProps {
  children: ReactNode;
}

export function PermissionsProvider({ children }: PermissionsProviderProps) {
  const userData = getUserData();
  const isSuperAdmin = userData?.isSuperAdmin ?? false;
  const hasImageCdnAccess = userData?.imageCdnAccess ?? false;
  const permissions: UserPermissions = userData?.permissions ?? {};

  const hasPermission = useCallback(
    (section: PermissionSection, action: PermissionAction): boolean => {
      if (isSuperAdmin) return true;
      return permissions[section]?.[action] === true;
    },
    [isSuperAdmin, permissions]
  );

  const canAccessSection = useCallback(
    (section: PermissionSection): boolean => hasPermission(section, 'view'),
    [hasPermission]
  );

  const canAccessReport = useCallback(
    (reportKey: string): boolean => {
      if (isSuperAdmin) return true;
      if (!hasPermission('reports', 'view')) return false;
      return permissions.reports?.items?.[reportKey] === true;
    },
    [isSuperAdmin, hasPermission, permissions]
  );

  const value = useMemo(
    () => ({
      permissions,
      isSuperAdmin,
      hasImageCdnAccess,
      hasPermission,
      canAccessSection,
      canAccessReport,
    }),
    [permissions, isSuperAdmin, hasImageCdnAccess, hasPermission, canAccessSection, canAccessReport]
  );

  return <PermissionsContext.Provider value={value}>{children}</PermissionsContext.Provider>;
}
