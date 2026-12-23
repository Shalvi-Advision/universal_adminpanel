import type { ReactNode } from 'react';

import { useState, useEffect, useContext, createContext } from 'react';

import { apiClient } from 'src/utils/api-client';
import { getSelectedProjectCode } from 'src/utils/project-code';

// ----------------------------------------------------------------------

// What the selected client sells, from its project config (business_type):
//   retail - grocery/ecommerce only (every existing client)
//   food   - a restaurant brand: the Food section replaces Ecommerce
//   hybrid - both
// null while loading. Anything unexpected counts as retail, so existing
// clients always see exactly what they saw before.
export type BusinessType = 'retail' | 'food' | 'hybrid';

type BusinessTypeContextType = {
  businessType: BusinessType | null;
  hasFood: boolean;
  hasRetail: boolean;
};

const BusinessTypeContext = createContext<BusinessTypeContextType>({
  businessType: null,
  hasFood: false,
  hasRetail: false,
});

export const useBusinessType = () => useContext(BusinessTypeContext);

type ProjectConfigResponse = {
  success: boolean;
  data?: { config?: { business_type?: string } };
};

function isSignedIn(): boolean {
  try {
    return Boolean(sessionStorage.getItem('authToken'));
  } catch {
    return false;
  }
}

// Mounted under the project-keyed subtree in app.tsx, so it re-reads the
// config whenever the selected client changes.
export function BusinessTypeProvider({ children }: { children: ReactNode }) {
  const [businessType, setBusinessType] = useState<BusinessType | null>(null);

  useEffect(() => {
    let cancelled = false;
    if (!getSelectedProjectCode() || !isSignedIn()) {
      setBusinessType('retail');
      return undefined;
    }
    apiClient
      .get<ProjectConfigResponse>('/api/project-config')
      .then((res) => {
        const value = res?.data?.config?.business_type;
        if (!cancelled) setBusinessType(value === 'food' || value === 'hybrid' ? value : 'retail');
      })
      .catch(() => {
        if (!cancelled) setBusinessType('retail');
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const value = {
    businessType,
    hasFood: businessType === 'food' || businessType === 'hybrid',
    hasRetail: businessType === 'retail' || businessType === 'hybrid',
  };

  return <BusinessTypeContext.Provider value={value}>{children}</BusinessTypeContext.Provider>;
}
