import type { ReactNode } from 'react';

import { usePermissions } from 'src/contexts/permissions-context';

import { AccessDeniedView } from 'src/sections/error/access-denied-view';

// ----------------------------------------------------------------------

type ReportGuardProps = {
  reportKey: string;
  children: ReactNode;
};

// Parallel to PermissionGuard, but for a single report inside the Reports
// section — see doc/admin_reports_section_plan.md §4. canAccessReport
// already checks the whole-section 'view' flag too, so this is the only
// guard a new report route needs.
export function ReportGuard({ reportKey, children }: ReportGuardProps) {
  const { canAccessReport } = usePermissions();

  if (!canAccessReport(reportKey)) {
    return <AccessDeniedView />;
  }

  return <>{children}</>;
}
