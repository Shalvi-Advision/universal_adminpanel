import { apiClient } from 'src/utils/api-client';

// Admin API for the food vertical's table & banquet hall bookings (backend
// routes/admin/food/{tables,table-bookings,banquet-halls,banquet-bookings}.js).
// Kept separate from src/services/food.ts, which stays scoped to the menu
// catalog. Only food clients can use this, and only the food administrator
// for now; everyone else gets a 403 from the backend.

export interface FoodTable {
  _id: string;
  store_code: string;
  table_number: string;
  capacity: number;
  zone?: string;
  is_active: boolean;
}

export type FoodTablePayload = Pick<FoodTable, 'store_code' | 'table_number' | 'capacity' | 'zone' | 'is_active'>;

export type TableBookingStatus = 'pending' | 'confirmed' | 'seated' | 'completed' | 'cancelled' | 'no_show';

export interface TableBooking {
  _id: string;
  booking_code: string;
  store_code: string;
  mobile_no: string;
  customer_info: { name?: string; email?: string };
  party_size: number;
  booking_date: string;
  booking_time: string;
  duration_min: number;
  status: TableBookingStatus;
  assigned_tables: string[];
  special_requests?: string;
  source: 'app' | 'admin';
  cancel_reason?: string;
  createdAt: string;
}

export interface BanquetHall {
  _id: string;
  hall_id: string;
  store_code: string;
  hall_name: string;
  description?: string;
  images: string[];
  capacity_min?: number;
  capacity_max?: number;
  base_price?: number;
  amenities: string[];
  is_active: boolean;
}

export type BanquetHallPayload = Pick<
  BanquetHall,
  'hall_name' | 'description' | 'images' | 'capacity_min' | 'capacity_max' | 'base_price' | 'amenities' | 'is_active'
> & { store_code?: string };

export type BanquetBookingStatus = 'enquiry' | 'quoted' | 'advance_pending' | 'confirmed' | 'cancelled' | 'completed';

export interface BanquetBooking {
  _id: string;
  booking_code: string;
  store_code: string;
  hall_id: string;
  mobile_no: string;
  customer_info: { name?: string; email?: string };
  event_type?: string;
  event_date: string;
  slot: 'day' | 'evening' | 'full_day';
  guest_count: number;
  status: BanquetBookingStatus;
  quoted_amount?: number;
  advance_amount?: number;
  advance_paid_amount: number;
  admin_notes?: string;
  special_requests?: string;
  cancel_reason?: string;
  createdAt: string;
}

type ListResponse<T> = { success: boolean; data: T[]; count?: number };
type PagedResponse<T> = ListResponse<T> & {
  pagination: { page: number; limit: number; total: number; pages: number };
};
type OneResponse<T> = { success: boolean; message?: string; data: T };

const BASE = '/api/admin/food';

const query = (params: Record<string, string | number | undefined>) => {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== '') q.append(k, String(v));
  });
  const s = q.toString();
  return s ? `?${s}` : '';
};

// ---- Tables

export const getTables = (params: { store_code?: string; page?: number; limit?: number } = {}) =>
  apiClient.get<PagedResponse<FoodTable>>(`${BASE}/tables${query(params)}`);

export const createTable = (data: FoodTablePayload) => apiClient.post<OneResponse<FoodTable>>(`${BASE}/tables`, data);

export const updateTable = (id: string, data: Partial<FoodTablePayload>) =>
  apiClient.put<OneResponse<FoodTable>>(`${BASE}/tables/${id}`, data);

export const deleteTable = (id: string) => apiClient.delete<OneResponse<null>>(`${BASE}/tables/${id}`);

// ---- Table bookings

export const getTableBookings = (
  params: { store_code?: string; booking_date?: string; status?: string; page?: number; limit?: number } = {}
) => apiClient.get<PagedResponse<TableBooking>>(`${BASE}/table-bookings${query(params)}`);

export const confirmTableBooking = (bookingCode: string, assignedTables: string[]) =>
  apiClient.patch<OneResponse<TableBooking>>(`${BASE}/table-bookings/${bookingCode}/confirm`, {
    assigned_tables: assignedTables,
  });

export const seatTableBooking = (bookingCode: string) =>
  apiClient.patch<OneResponse<TableBooking>>(`${BASE}/table-bookings/${bookingCode}/seat`, {});

export const completeTableBooking = (bookingCode: string) =>
  apiClient.patch<OneResponse<TableBooking>>(`${BASE}/table-bookings/${bookingCode}/complete`, {});

export const noShowTableBooking = (bookingCode: string) =>
  apiClient.patch<OneResponse<TableBooking>>(`${BASE}/table-bookings/${bookingCode}/no-show`, {});

export const cancelTableBooking = (bookingCode: string, cancelReason?: string) =>
  apiClient.patch<OneResponse<TableBooking>>(`${BASE}/table-bookings/${bookingCode}/cancel`, {
    cancel_reason: cancelReason,
  });

// ---- Banquet halls

export const getBanquetHalls = (params: { store_code?: string; page?: number; limit?: number } = {}) =>
  apiClient.get<PagedResponse<BanquetHall>>(`${BASE}/banquet-halls${query(params)}`);

export const createBanquetHall = (data: BanquetHallPayload) =>
  apiClient.post<OneResponse<BanquetHall>>(`${BASE}/banquet-halls`, data);

export const updateBanquetHall = (hallId: string, data: Partial<BanquetHallPayload>) =>
  apiClient.put<OneResponse<BanquetHall>>(`${BASE}/banquet-halls/${hallId}`, data);

export const deleteBanquetHall = (hallId: string) =>
  apiClient.delete<OneResponse<null>>(`${BASE}/banquet-halls/${hallId}`);

// ---- Banquet bookings

export const getBanquetBookings = (params: { store_code?: string; status?: string; page?: number; limit?: number } = {}) =>
  apiClient.get<PagedResponse<BanquetBooking>>(`${BASE}/banquet-bookings${query(params)}`);

export const quoteBanquetBooking = (bookingCode: string, data: { quoted_amount: number; advance_amount: number; admin_notes?: string }) =>
  apiClient.patch<OneResponse<BanquetBooking>>(`${BASE}/banquet-bookings/${bookingCode}/quote`, data);

export const confirmBanquetBooking = (bookingCode: string, advancePaidAmount?: number) =>
  apiClient.patch<OneResponse<BanquetBooking>>(`${BASE}/banquet-bookings/${bookingCode}/confirm`, {
    advance_paid_amount: advancePaidAmount,
  });

export const completeBanquetBooking = (bookingCode: string) =>
  apiClient.patch<OneResponse<BanquetBooking>>(`${BASE}/banquet-bookings/${bookingCode}/complete`, {});

export const cancelBanquetBooking = (bookingCode: string, cancelReason?: string) =>
  apiClient.patch<OneResponse<BanquetBooking>>(`${BASE}/banquet-bookings/${bookingCode}/cancel`, {
    cancel_reason: cancelReason,
  });

export const updateBanquetBookingNotes = (bookingCode: string, adminNotes: string) =>
  apiClient.patch<OneResponse<BanquetBooking>>(`${BASE}/banquet-bookings/${bookingCode}/notes`, {
    admin_notes: adminNotes,
  });

// ---- Helpers

export const TABLE_BOOKING_STATUS_LABEL: Record<TableBookingStatus, string> = {
  pending: 'Pending',
  confirmed: 'Confirmed',
  seated: 'Seated',
  completed: 'Completed',
  cancelled: 'Cancelled',
  no_show: 'No-show',
};

export const BANQUET_BOOKING_STATUS_LABEL: Record<BanquetBookingStatus, string> = {
  enquiry: 'Enquiry',
  quoted: 'Quoted',
  advance_pending: 'Awaiting advance',
  confirmed: 'Confirmed',
  cancelled: 'Cancelled',
  completed: 'Completed',
};

export const formatRupees = (value?: number | null) =>
  value == null ? '—' : `₹${Number.isInteger(value) ? value : value.toFixed(2)}`;
