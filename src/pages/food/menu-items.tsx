import type { FoodType, MenuItem, AddonGroup, MenuCategory } from 'src/services/food';

import { useMemo, useState, useEffect, useCallback } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Chip from '@mui/material/Chip';
import Alert from '@mui/material/Alert';
import Table from '@mui/material/Table';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Switch from '@mui/material/Switch';
import Tooltip from '@mui/material/Tooltip';
import TableRow from '@mui/material/TableRow';
import Container from '@mui/material/Container';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TextField from '@mui/material/TextField';
import MenuItemMui from '@mui/material/MenuItem';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import Pagination from '@mui/material/Pagination';
import InputAdornment from '@mui/material/InputAdornment';
import TableContainer from '@mui/material/TableContainer';
import CircularProgress from '@mui/material/CircularProgress';

import { CONFIG } from 'src/config-global';
import { useStoreCode } from 'src/contexts/store-code-context';
import {
  formatRupees,
  getMenuItems,
  getAddonGroups,
  deleteMenuItem,
  saveOutletListing,
  getMenuCategories,
} from 'src/services/food';

import { Label } from 'src/components/label';
import { Iconify } from 'src/components/iconify';
import { Scrollbar } from 'src/components/scrollbar';
import { PermissionButton } from 'src/components/permission-button/permission-button';

import { MenuItemDialog } from './components/menu-item-dialog';
import { Thumb, FoodOnly, FoodTypeMark } from './components/food-common';
import { DeleteConfirmDialog } from '../dynamic/components/delete-confirm-dialog';

// ----------------------------------------------------------------------

const LIMIT = 25;

export default function Page() {
  return (
    <FoodOnly>
      <MenuItemsView />
    </FoodOnly>
  );
}

function MenuItemsView() {
  const { storeCode, storeCodes } = useStoreCode();
  const outlet = storeCodes.find((s) => s.store_code === storeCode);

  const [items, setItems] = useState<MenuItem[]>([]);
  const [categories, setCategories] = useState<MenuCategory[]>([]);
  const [addonGroups, setAddonGroups] = useState<AddonGroup[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);

  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [foodType, setFoodType] = useState<FoodType | ''>('');
  const [stock, setStock] = useState<'' | 'true' | 'false'>('');

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<MenuItem | null>(null);
  const [deleting, setDeleting] = useState<MenuItem | null>(null);
  const [toggling, setToggling] = useState('');

  const categoryName = useMemo(
    () => Object.fromEntries(categories.map((c) => [c.menu_category_id, c.name])),
    [categories]
  );

  // Categories and add-on groups for filters and the edit dialog.
  const loadLookups = useCallback(async () => {
    try {
      const [cats, groups] = await Promise.all([getMenuCategories(), getAddonGroups()]);
      setCategories(cats.data);
      setAddonGroups(groups.data);
    } catch (err: any) {
      setError(err.message || 'Failed to load menu categories');
    }
  }, []);

  const loadItems = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const res = await getMenuItems({
        page,
        limit: LIMIT,
        search: search.trim() || undefined,
        menu_category_id: categoryId || undefined,
        food_type: foodType,
        // The stock filter is per outlet, so it needs one selected.
        ...(stock && storeCode ? { store_code: storeCode, available: stock } : {}),
      });
      setItems(res.data);
      setPages(res.pagination.pages || 1);
      setTotal(res.pagination.total);
    } catch (err: any) {
      setError(err.message || 'Failed to load menu items');
    } finally {
      setLoading(false);
    }
  }, [page, search, categoryId, foodType, stock, storeCode]);

  useEffect(() => {
    loadLookups();
  }, [loadLookups]);

  useEffect(() => {
    loadItems();
  }, [loadItems]);

  const toggleStock = async (item: MenuItem, available: boolean) => {
    if (!storeCode) return;
    try {
      setToggling(item.item_code);
      const res = await saveOutletListing(item.item_code, storeCode, { is_available: available });
      setItems((prev) => prev.map((i) => (i.item_code === item.item_code ? res.data : i)));
    } catch (err: any) {
      setError(err.message || 'Could not update availability');
    } finally {
      setToggling('');
    }
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    try {
      await deleteMenuItem(deleting.item_code);
      setDeleting(null);
      loadItems();
      loadLookups();
    } catch (err: any) {
      setDeleting(null);
      setError(err.message || 'Could not delete the menu item');
    }
  };

  const resetPage = () => setPage(1);

  return (
    <>
      <title>{`Menu Items - ${CONFIG.appName}`}</title>

      <Container maxWidth="xl">
        <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 3 }}>
          <Box>
            <Typography variant="h4">Menu Items</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
              {outlet
                ? `Prices and stock shown for ${outlet.store_code} · ${outlet.store_name}`
                : 'Select an outlet in the sidebar to see its prices and stock'}
            </Typography>
          </Box>
          <PermissionButton section="food" action="create">
            <Button
              variant="contained"
              startIcon={<Iconify icon="mingcute:add-line" />}
              onClick={() => {
                setEditing(null);
                setDialogOpen(true);
              }}
              disabled={categories.length === 0}
            >
              Add menu item
            </Button>
          </PermissionButton>
        </Stack>

        {error && (
          <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>
            {error}
          </Alert>
        )}

        <Card>
          <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} sx={{ p: 2.5 }}>
            <TextField
              fullWidth
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                resetPage();
              }}
              placeholder="Search by dish name, code or keyword..."
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position="start">
                      <Iconify icon="eva:search-fill" sx={{ color: 'text.disabled' }} />
                    </InputAdornment>
                  ),
                },
              }}
            />
            <TextField
              select
              label="Category"
              value={categoryId}
              onChange={(e) => {
                setCategoryId(e.target.value);
                resetPage();
              }}
              sx={{ minWidth: 200 }}
            >
              <MenuItemMui value="">All categories</MenuItemMui>
              {categories.map((c) => (
                <MenuItemMui key={c.menu_category_id} value={c.menu_category_id}>
                  {c.name} ({c.item_count ?? 0})
                </MenuItemMui>
              ))}
            </TextField>
            <TextField
              select
              label="Type"
              value={foodType}
              onChange={(e) => {
                setFoodType(e.target.value as FoodType | '');
                resetPage();
              }}
              sx={{ minWidth: 130 }}
            >
              <MenuItemMui value="">All</MenuItemMui>
              <MenuItemMui value="veg">Veg</MenuItemMui>
              <MenuItemMui value="egg">Egg</MenuItemMui>
              <MenuItemMui value="non_veg">Non-veg</MenuItemMui>
            </TextField>
            <TextField
              select
              label="Stock at outlet"
              value={stock}
              disabled={!storeCode}
              onChange={(e) => {
                setStock(e.target.value as '' | 'true' | 'false');
                resetPage();
              }}
              sx={{ minWidth: 160 }}
            >
              <MenuItemMui value="">All</MenuItemMui>
              <MenuItemMui value="true">In stock</MenuItemMui>
              <MenuItemMui value="false">Sold out</MenuItemMui>
            </TextField>
          </Stack>

          <Scrollbar>
            <TableContainer sx={{ overflow: 'unset' }}>
              <Table sx={{ minWidth: 960 }}>
                <TableHead>
                  <TableRow>
                    <TableCell>Dish</TableCell>
                    <TableCell>Category</TableCell>
                    <TableCell>Price</TableCell>
                    <TableCell>In stock</TableCell>
                    <TableCell>Outlets</TableCell>
                    <TableCell>Add-ons</TableCell>
                    <TableCell align="right">Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {loading ? (
                    <TableRow>
                      <TableCell colSpan={7} align="center" sx={{ py: 6 }}>
                        <CircularProgress size={28} />
                      </TableCell>
                    </TableRow>
                  ) : items.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} align="center" sx={{ py: 6, color: 'text.secondary' }}>
                        No menu items found
                      </TableCell>
                    </TableRow>
                  ) : (
                    items.map((item) => {
                      const listing = storeCode ? item.stores.find((s) => s.store_code === storeCode) : undefined;
                      const window =
                        listing?.available_from && listing?.available_to
                          ? `${listing.available_from}–${listing.available_to}`
                          : '';
                      return (
                        <TableRow key={item.item_code} hover>
                          <TableCell>
                            <Stack direction="row" spacing={1.5} alignItems="center">
                              <Thumb src={item.image} alt={item.name} />
                              <Box sx={{ minWidth: 0 }}>
                                <Stack direction="row" spacing={0.75} alignItems="center">
                                  <FoodTypeMark type={item.food_type} size={13} />
                                  <Typography variant="subtitle2" noWrap>
                                    {item.name}
                                  </Typography>
                                  {item.is_bestseller && (
                                    <Label color="warning" variant="soft">Bestseller</Label>
                                  )}
                                </Stack>
                                <Typography variant="caption" color="text.secondary">
                                  {item.item_code}
                                  {item.tags.length ? ` · ${item.tags.join(', ')}` : ''}
                                </Typography>
                              </Box>
                            </Stack>
                          </TableCell>
                          <TableCell>{categoryName[item.menu_category_id] ?? item.menu_category_id}</TableCell>
                          <TableCell>
                            {!storeCode ? (
                              <Typography variant="body2" color="text.disabled">
                                —
                              </Typography>
                            ) : listing ? (
                              <Box>
                                <Typography variant="subtitle2" component="span">
                                  {formatRupees(listing.price)}
                                </Typography>
                                {listing.mrp != null && listing.mrp > listing.price && (
                                  <Typography
                                    variant="caption"
                                    color="text.disabled"
                                    sx={{ ml: 0.75, textDecoration: 'line-through' }}
                                  >
                                    {formatRupees(listing.mrp)}
                                  </Typography>
                                )}
                                {window && (
                                  <Typography variant="caption" display="block" color="text.secondary">
                                    {window}
                                  </Typography>
                                )}
                              </Box>
                            ) : (
                              <Chip label="Not sold here" size="small" variant="outlined" />
                            )}
                          </TableCell>
                          <TableCell>
                            {listing ? (
                              <PermissionButton section="food" action="edit" fallback="disable">
                                <Switch
                                  size="small"
                                  checked={listing.is_available}
                                  disabled={toggling === item.item_code}
                                  onChange={(e) => toggleStock(item, e.target.checked)}
                                />
                              </PermissionButton>
                            ) : (
                              <Typography variant="body2" color="text.disabled">
                                —
                              </Typography>
                            )}
                          </TableCell>
                          <TableCell>
                            <Tooltip title={item.stores.map((s) => s.store_code).join(', ') || 'No outlets'}>
                              <Chip
                                size="small"
                                label={`${item.stores.length} / ${storeCodes.length || item.stores.length}`}
                                color={item.stores.length ? 'default' : 'error'}
                              />
                            </Tooltip>
                          </TableCell>
                          <TableCell>
                            {item.addon_group_ids.length ? (
                              <Tooltip
                                title={item.addon_group_ids
                                  .map((id) => addonGroups.find((g) => g.group_id === id)?.name ?? id)
                                  .join(', ')}
                              >
                                <Chip size="small" variant="outlined" label={item.addon_group_ids.length} />
                              </Tooltip>
                            ) : (
                              <Typography variant="body2" color="text.disabled">
                                —
                              </Typography>
                            )}
                          </TableCell>
                          <TableCell align="right">
                            <PermissionButton section="food" action="edit">
                              <IconButton
                                onClick={() => {
                                  setEditing(item);
                                  setDialogOpen(true);
                                }}
                              >
                                <Iconify icon="solar:pen-bold" />
                              </IconButton>
                            </PermissionButton>
                            <PermissionButton section="food" action="delete">
                              <IconButton color="error" onClick={() => setDeleting(item)}>
                                <Iconify icon="solar:trash-bin-trash-bold" />
                              </IconButton>
                            </PermissionButton>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </Scrollbar>

          <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ p: 2 }}>
            <Typography variant="body2" color="text.secondary">
              {total} item{total === 1 ? '' : 's'}
            </Typography>
            {pages > 1 && <Pagination count={pages} page={page} onChange={(_, p) => setPage(p)} color="primary" />}
          </Stack>
        </Card>
      </Container>

      <MenuItemDialog
        open={dialogOpen}
        item={editing}
        categories={categories}
        addonGroups={addonGroups}
        outlets={storeCodes}
        onClose={() => setDialogOpen(false)}
        onSaved={() => {
          setDialogOpen(false);
          loadItems();
          loadLookups();
        }}
      />

      <DeleteConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={confirmDelete}
        title="Delete menu item"
        message={`Delete "${deleting?.name}" from every outlet? This cannot be undone.`}
      />
    </>
  );
}
