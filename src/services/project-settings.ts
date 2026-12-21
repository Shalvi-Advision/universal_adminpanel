import { apiClient } from 'src/utils/api-client';

// Branding/app config of the currently selected project. Field list mirrors
// EDITABLE_FIELDS in the backend's routes/admin/project-settings.js.
export interface ProjectSettingsConfig {
  app_name: string;
  logo_url: string;
  splash_logo_url: string;
  primary_color: string;
  secondary_color: string;
  accent_color: string;
  background_color: string;
  text_primary_color: string;
  text_secondary_color: string;
  success_color: string;
  warning_color: string;
  error_color: string;
  info_color: string;
  font_family: string;
  contact_email: string;
  contact_phone: string;
  min_app_version: string;
  latest_app_version: string;
  android_store_url: string;
  ios_store_url: string;
  force_update_message: string;

  // Splash screen — edited on the Mobile App > App Settings page.
  splash_logo_size: string;
  splash_background_color: string;
  splash_background_image_url: string;
  splash_tagline: string;
  splash_tagline_color: string;
  splash_animation: string;
  splash_duration_ms: string;
  splash_show_loader: string;

  // Home screen rollout switch — 'true' renders home from the server feed.
  home_feed_enabled: string;

  // Which pre-installed launcher icon is currently active
  // ('default' | 'festival' | 'premium'). Every variant ships inside the app
  // binary at build time; this only picks which one shows — no store update
  // needed to change it.
  active_app_icon: string;
}

export interface ProjectSettingsResponse {
  success: boolean;
  message?: string;
  data: {
    project_code: string;
    client_name: string;
    config: Partial<ProjectSettingsConfig> & Record<string, unknown>;
  };
}

export async function getProjectSettings(): Promise<ProjectSettingsResponse> {
  return apiClient.get<ProjectSettingsResponse>('/api/admin/project-settings');
}

export async function updateProjectSettings(
  config: Partial<ProjectSettingsConfig>
): Promise<ProjectSettingsResponse> {
  return apiClient.put<ProjectSettingsResponse>('/api/admin/project-settings', config);
}

// ----------------------------------------------------------------------
// Integrations. Split from the branding/config endpoints because these are
// super-admin only: a wrong payment key id breaks checkout for everyone.

export interface IntegrationValues {
  razorpay_key_id: string;
  currency: string;
  google_maps_api_key: string;
  // SHALVI PICKER (warehouse picking + rider delivery) integration.
  // 'true' | 'false' | '' — stored as a string like other toggle fields
  // here (see home_feed_enabled above).
  picker_integration_enabled: string;
  picker_webhook_url: string;
  // Does this tenant's fulfillment status come from an external ERP/SAP
  // system (so the Orders page shows Accepted By Store / In Packaging), or
  // does this admin panel run fulfillment end to end? 'true' | 'false' | ''.
  // Independent of picker_integration_enabled above.
  erp_integrated: string;
}

export interface IntegrationsResponse {
  success: boolean;
  message?: string;
  data: {
    project_code: string;
    integrations: Partial<IntegrationValues>;
    // Presence only — secret values are never returned by the API.
    secrets_set?: Record<string, boolean>;
  };
}

export async function getIntegrations(): Promise<IntegrationsResponse> {
  return apiClient.get<IntegrationsResponse>('/api/admin/project-settings/integrations');
}

export async function updateIntegrations(
  values: Partial<IntegrationValues>
): Promise<IntegrationsResponse> {
  return apiClient.put<IntegrationsResponse>('/api/admin/project-settings/integrations', values);
}

/**
 * Mints a new access key for the ERP partner order APIs, replacing any
 * previous one. The key comes back this once; only its hash is stored.
 */
export async function generateErpAccessKey(): Promise<{
  success: boolean;
  message?: string;
  data: { access_key: string };
}> {
  return apiClient.post('/api/admin/project-settings/erp-access-key', {});
}

/** Revokes the ERP partner access key. */
export async function revokeErpAccessKey(): Promise<{ success: boolean; message?: string }> {
  return apiClient.delete('/api/admin/project-settings/erp-access-key');
}

/** Write-only: nothing is echoed back. Sending '' clears a secret. */
export async function updateSecrets(
  secrets: Record<string, string>
): Promise<{ success: boolean; message?: string }> {
  return apiClient.put<{ success: boolean; message?: string }>(
    '/api/admin/project-settings/secrets',
    secrets
  );
}

// ----------------------------------------------------------------------
// Product CSV mapping. Lets a super admin point the product-master CSV
// sync (desktop app + this panel's own Bulk Update dialog) at a
// differently-shaped ERP export, instead of a code change. Mirrors
// DEFAULT_CSV_MAPPING / MAPPING_TARGET_FIELDS / MAPPING_TRANSFORMS in the
// backend's routes/admin/products.js.

export type CsvMappingTransform = 'direct' | 'prefix' | 'split_then_extract' | 'strip_leading_zeros';

export interface CsvMappingFieldDef {
  transform: CsvMappingTransform;
  column: string;
  // 'prefix' only: constant string prepended to the column's value.
  prefix?: string;
  // 'split_then_extract' only: split at the LAST occurrence of this
  // character before extracting the number + unit. Empty = no split, use
  // the whole cell (e.g. today's "700ML").
  delimiter?: string;
}

export type CsvMappingTargetField =
  | 'p_code'
  | 'product_name'
  | 'barcode'
  | 'brand_name'
  | 'store_code'
  | 'our_price'
  | 'product_mrp'
  | 'store_quantity'
  | 'pcode_status'
  | 'package_size_and_unit';

export type ProductCsvMapping = Partial<Record<CsvMappingTargetField, CsvMappingFieldDef>>;

export interface ProductCsvMappingResponse {
  success: boolean;
  message?: string;
  data: {
    project_code: string;
    // false when this tenant has no mapping of its own and `mapping` below
    // is just the built-in default shown for reference.
    is_custom: boolean;
    mapping: ProductCsvMapping;
    target_fields?: CsvMappingTargetField[];
    transforms?: CsvMappingTransform[];
  };
}

export async function getProductCsvMapping(): Promise<ProductCsvMappingResponse> {
  return apiClient.get<ProductCsvMappingResponse>('/api/admin/project-settings/product-csv-mapping');
}

/** Pass `null` to clear a custom mapping and fall back to the default. */
export async function updateProductCsvMapping(
  mapping: ProductCsvMapping | null
): Promise<ProductCsvMappingResponse> {
  return apiClient.put<ProductCsvMappingResponse>(
    '/api/admin/project-settings/product-csv-mapping',
    { mapping }
  );
}
