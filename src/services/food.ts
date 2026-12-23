import { apiClient } from 'src/utils/api-client';

// Admin API for the food vertical (backend routes/admin/food). Only food
// clients can use it, and only the food administrator for now; everyone
// else gets a 403 from the backend.

export type FoodType = 'veg' | 'non_veg' | 'egg';

export interface OutletListing {
  store_code: string;
  price: number;
  mrp?: number | null;
  is_available: boolean;
  available_from?: string;
  available_to?: string;
}

export interface MenuItem {
  _id?: string;
  item_code: string;
  name: string;
  description?: string;
  image?: string;
  menu_category_id: string;
  food_type: FoodType;
  is_bestseller: boolean;
  tags: string[];
  addon_group_ids: string[];
  search_keyword?: string;
  sequence: number;
  stores: OutletListing[];
}

export type MenuItemPayload = Omit<MenuItem, '_id' | 'item_code'> & { item_code?: string };

export interface MenuCategory {
  _id?: string;
  menu_category_id: string;
  name: string;
  description?: string;
  image_link?: string;
  sequence: number;
  is_visible: boolean;
  item_count?: number;
}

export type MenuCategoryPayload = Pick<MenuCategory, 'name' | 'description' | 'image_link' | 'sequence' | 'is_visible'>;

export interface AddonOption {
  _id?: string;
  name: string;
  price: number;
  food_type: FoodType;
  is_available: boolean;
}

export interface AddonGroup {
  _id?: string;
  group_id: string;
  name: string;
  min_select: number;
  max_select: number;
  options: AddonOption[];
  item_count?: number;
}

export type AddonGroupPayload = Pick<AddonGroup, 'name' | 'min_select' | 'max_select' | 'options'>;

export interface Cuisine {
  _id?: string;
  cuisine_id: string;
  name: string;
  image_link?: string;
  sequence: number;
  is_visible: boolean;
}

export type CuisinePayload = Pick<Cuisine, 'name' | 'image_link' | 'sequence' | 'is_visible'>;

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

// ---- Menu items

export const getMenuItems = (params: {
  page?: number;
  limit?: number;
  search?: string;
  menu_category_id?: string;
  food_type?: FoodType | '';
  store_code?: string;
  available?: 'true' | 'false' | '';
}) => apiClient.get<PagedResponse<MenuItem>>(`${BASE}/menu-items${query(params)}`);

export const createMenuItem = (data: MenuItemPayload) =>
  apiClient.post<OneResponse<MenuItem>>(`${BASE}/menu-items`, data);

export const updateMenuItem = (itemCode: string, data: Partial<MenuItemPayload>) =>
  apiClient.put<OneResponse<MenuItem>>(`${BASE}/menu-items/${itemCode}`, data);

export const deleteMenuItem = (itemCode: string) =>
  apiClient.delete<OneResponse<null>>(`${BASE}/menu-items/${itemCode}`);

/** Create or update one outlet's price/availability for an item. */
export const saveOutletListing = (itemCode: string, storeCode: string, data: Partial<OutletListing>) =>
  apiClient.put<OneResponse<MenuItem>>(`${BASE}/menu-items/${itemCode}/stores/${storeCode}`, data);

// ---- Menu categories

export const getMenuCategories = (params: { search?: string; store_code?: string } = {}) =>
  apiClient.get<ListResponse<MenuCategory>>(`${BASE}/menu-categories${query(params)}`);

export const createMenuCategory = (data: MenuCategoryPayload) =>
  apiClient.post<OneResponse<MenuCategory>>(`${BASE}/menu-categories`, data);

export const updateMenuCategory = (id: string, data: Partial<MenuCategoryPayload>) =>
  apiClient.put<OneResponse<MenuCategory>>(`${BASE}/menu-categories/${id}`, data);

export const deleteMenuCategory = (id: string) =>
  apiClient.delete<OneResponse<null>>(`${BASE}/menu-categories/${id}`);

// ---- Add-on groups

export const getAddonGroups = (params: { search?: string } = {}) =>
  apiClient.get<ListResponse<AddonGroup>>(`${BASE}/addon-groups${query(params)}`);

export const createAddonGroup = (data: AddonGroupPayload) =>
  apiClient.post<OneResponse<AddonGroup>>(`${BASE}/addon-groups`, data);

export const updateAddonGroup = (id: string, data: Partial<AddonGroupPayload>) =>
  apiClient.put<OneResponse<AddonGroup>>(`${BASE}/addon-groups/${id}`, data);

export const deleteAddonGroup = (id: string) =>
  apiClient.delete<OneResponse<null>>(`${BASE}/addon-groups/${id}`);

// ---- Cuisines

export const getCuisines = (params: { search?: string } = {}) =>
  apiClient.get<ListResponse<Cuisine>>(`${BASE}/cuisines${query(params)}`);

export const createCuisine = (data: CuisinePayload) =>
  apiClient.post<OneResponse<Cuisine>>(`${BASE}/cuisines`, data);

export const updateCuisine = (id: string, data: Partial<CuisinePayload>) =>
  apiClient.put<OneResponse<Cuisine>>(`${BASE}/cuisines/${id}`, data);

export const deleteCuisine = (id: string) => apiClient.delete<OneResponse<null>>(`${BASE}/cuisines/${id}`);

// ---- Helpers

export const FOOD_TYPE_LABEL: Record<FoodType, string> = { veg: 'Veg', non_veg: 'Non-veg', egg: 'Egg' };
export const FOOD_TYPE_COLOR: Record<FoodType, string> = { veg: '#0F8A3B', non_veg: '#C62828', egg: '#E0A100' };

export const formatRupees = (value?: number | null) =>
  value == null ? '—' : `₹${Number.isInteger(value) ? value : value.toFixed(2)}`;
