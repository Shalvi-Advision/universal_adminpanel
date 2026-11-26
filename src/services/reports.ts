import { apiClient } from 'src/utils/api-client';

// One row of the procurement report — how much of a product to buy in for
// restocking, based on everything ordered on a given day.
export interface ProcurementReportRow {
  sr_no: number;
  p_code: string;
  product_name: string;
  pack_size: string;
  ordered_qty: number;
  total_required_qty: string;
}

export interface ProcurementReportResponse {
  success: boolean;
  date: string;
  order_count: number;
  product_count: number;
  data: ProcurementReportRow[];
}

// GET /api/admin/reports/procurement?date=YYYY-MM-DD
export async function getProcurementReport(date: string): Promise<ProcurementReportResponse> {
  const params = new URLSearchParams({ date });
  return apiClient.get<ProcurementReportResponse>(
    `/api/admin/reports/procurement?${params.toString()}`
  );
}

// ----------------------------------------------------------------------
// The 11 new reports — see doc/admin_reports_section_plan.md §5 for the
// exact backend query/column spec each of these is built against. All
// return the full filtered result set as JSON (not paginated); the page
// builds the CSV client-side via src/utils/csv.ts.

export interface ReportResponse<T> {
  success: boolean;
  data: T[];
}

const toQuery = (params: Record<string, string | undefined>) => {
  const qs = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value) qs.set(key, value);
  }
  return qs.toString();
};

export interface RegisteredCustomerRow {
  mobile: string;
  name: string;
  email: string;
  created_at: string;
  is_blocked: boolean;
}
export async function getRegisteredCustomersReport(params: {
  from: string;
  to: string;
  search?: string;
}): Promise<ReportResponse<RegisteredCustomerRow>> {
  return apiClient.get(`/api/admin/reports/registered-customers?${toQuery(params)}`);
}

export interface FirstOrderTrackingRow {
  mobile_no: string;
  customer_name: string;
  first_order_date: string;
  first_order_amount: number;
  store_code: string;
}
export async function getFirstOrderTrackingReport(params: {
  from: string;
  to: string;
  store_code?: string;
}): Promise<ReportResponse<FirstOrderTrackingRow>> {
  return apiClient.get(`/api/admin/reports/first-order-tracking?${toQuery(params)}`);
}

export interface CustomerOrderRow {
  order_number: string;
  order_placed_at: string;
  order_status: string;
  total_amount: number;
  store_code: string;
  payment_status: string;
}
export async function getCustomerOrderTrackingReport(params: {
  mobile: string;
}): Promise<ReportResponse<CustomerOrderRow>> {
  return apiClient.get(`/api/admin/reports/customer-orders?${toQuery(params)}`);
}

export interface CancelledOrderRow {
  order_number: string;
  mobile_no: string;
  customer_name: string;
  store_code: string;
  cancelled_at: string;
  total_amount: number;
  cancel_reason: string;
}
export async function getCancelledOrdersReport(params: {
  from: string;
  to: string;
  store_code?: string;
}): Promise<ReportResponse<CancelledOrderRow>> {
  return apiClient.get(`/api/admin/reports/cancelled-orders?${toQuery(params)}`);
}

export interface ModifiedOrderRow {
  order_number: string;
  mobile_no: string;
  store_code: string;
  p_code: string;
  product_name: string;
  original_quantity: number;
  quantity: number;
  removed: boolean;
  edited_by_name: string;
  edited_at: string;
}
export async function getModifiedOrdersReport(params: {
  from: string;
  to: string;
  store_code?: string;
}): Promise<ReportResponse<ModifiedOrderRow>> {
  return apiClient.get(`/api/admin/reports/modified-orders?${toQuery(params)}`);
}

export interface RepeatCustomerRow {
  mobile_no: string;
  order_count: number;
  total_spend: number;
  first_order_date: string;
  last_order_date: string;
  is_repeat: boolean;
}
export async function getRepeatCustomerRateReport(params: {
  from: string;
  to: string;
}): Promise<ReportResponse<RepeatCustomerRow>> {
  return apiClient.get(`/api/admin/reports/repeat-customers?${toQuery(params)}`);
}

export interface OutOfStockRow {
  p_code: string;
  product_name: string;
  store_code: string;
  store_name: string;
  our_price: number;
  product_mrp: number;
}
export async function getOutOfStockReport(params: {
  store_code?: string;
  search?: string;
}): Promise<ReportResponse<OutOfStockRow>> {
  return apiClient.get(`/api/admin/reports/out-of-stock?${toQuery(params)}`);
}

// All 18 columns per doc/admin_reports_section_plan.md §5 report 8 — the 13
// mandatory columns plus the 5 recommended extras.
export interface OrderDetailsRow {
  order_number: string;
  order_placed_at: string;
  store_code: string;
  store_name: string;
  customer_name: string;
  address: string;
  mobile_no: string;
  delivery_date: string;
  order_amount: number;
  txn_id: string;
  razorpay_order_id: string;
  order_status: string;
  payment_status: string;
  payment_mode: string;
  fulfillment_type: string;
  total_items: number;
  total_quantity: number;
  cancel_reason: string;
  actual_delivery_date: string;
}
export async function getOrderDetailsReport(params: {
  from: string;
  to: string;
  store_code?: string;
  order_status?: string;
}): Promise<ReportResponse<OrderDetailsRow>> {
  return apiClient.get(`/api/admin/reports/order-details?${toQuery(params)}`);
}

export interface ProductWiseSaleRow {
  p_code: string;
  product_name: string;
  total_qty_sold: number;
  total_revenue: number;
}
export async function getProductWiseSaleReport(params: {
  from: string;
  to: string;
  store_code?: string;
}): Promise<ReportResponse<ProductWiseSaleRow>> {
  return apiClient.get(`/api/admin/reports/product-wise-sale?${toQuery(params)}`);
}

export interface DayWiseSalesRow {
  date: string;
  store_code: string;
  order_count: number;
  total_sales: number;
}
export async function getDayWiseSalesReport(params: {
  month: string;
  year: string;
  store_code?: string;
}): Promise<ReportResponse<DayWiseSalesRow>> {
  return apiClient.get(`/api/admin/reports/sales-day-wise?${toQuery(params)}`);
}

export interface MonthWiseSalesRow {
  month: string;
  order_count: number;
  total_sales: number;
}
export async function getMonthWiseSalesReport(params: {
  year: string;
}): Promise<ReportResponse<MonthWiseSalesRow>> {
  return apiClient.get(`/api/admin/reports/sales-month-wise?${toQuery(params)}`);
}

export interface StoreWiseSalesRow {
  store_code: string;
  store_name: string;
  order_count: number;
  total_sales: number;
  avg_order_value: number;
}
export async function getStoreWiseSalesReport(params: {
  from: string;
  to: string;
}): Promise<ReportResponse<StoreWiseSalesRow>> {
  return apiClient.get(`/api/admin/reports/store-wise-sales?${toQuery(params)}`);
}
