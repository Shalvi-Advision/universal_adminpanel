export type PermissionAction = 'view' | 'create' | 'edit' | 'delete';

export type PermissionSection =
  | 'dashboard'
  | 'users'
  | 'orders'
  | 'notifications'
  | 'ecommerce'
  | 'outlet'
  | 'dynamicSection'
  | 'offers'
  | 'digitalCart'
  | 'reports'
  | 'loyalty'
  | 'promoPage'
  | 'paymentRecovery'
  | 'food';

export type SectionPermissions = {
  view?: boolean;
  create?: boolean;
  edit?: boolean;
  delete?: boolean;
  // Per-item sub-permissions, meaningful only for the 'reports' section
  // today — one boolean per individual report (e.g. 'registeredCustomers'),
  // layered on top of the section-level 'view' flag above. Every other
  // section simply never sets this.
  items?: Record<string, boolean>;
};

export type UserPermissions = {
  [key in PermissionSection]?: SectionPermissions;
};
