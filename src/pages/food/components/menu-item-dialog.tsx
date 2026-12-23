import type { StoreCode } from 'src/types/api';
import type { FoodType, MenuItem, AddonGroup, MenuCategory, OutletListing, MenuItemPayload } from 'src/services/food';

import { useState, useEffect } from 'react';

import Box from '@mui/material/Box';
import Grid from '@mui/material/Grid';
import Alert from '@mui/material/Alert';
import Table from '@mui/material/Table';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import Switch from '@mui/material/Switch';
import Divider from '@mui/material/Divider';
import Checkbox from '@mui/material/Checkbox';
import TableRow from '@mui/material/TableRow';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TextField from '@mui/material/TextField';
import MenuItemMui from '@mui/material/MenuItem';
import Typography from '@mui/material/Typography';
import DialogTitle from '@mui/material/DialogTitle';
import Autocomplete from '@mui/material/Autocomplete';
import ToggleButton from '@mui/material/ToggleButton';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import TableContainer from '@mui/material/TableContainer';
import FormControlLabel from '@mui/material/FormControlLabel';
import CircularProgress from '@mui/material/CircularProgress';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';

import { createMenuItem, updateMenuItem } from 'src/services/food';

import { ImageUpload } from 'src/components/image-upload';

import { FoodTypeMark } from './food-common';

// ----------------------------------------------------------------------

type Props = {
  open: boolean;
  item: MenuItem | null;
  categories: MenuCategory[];
  addonGroups: AddonGroup[];
  outlets: StoreCode[];
  onClose: () => void;
  onSaved: () => void;
};

type ListingRow = {
  sold: boolean;
  price: string;
  mrp: string;
  is_available: boolean;
  available_from: string;
  available_to: string;
};

const HH_MM = /^([01]\d|2[0-3]):[0-5]\d$/;

const emptyRow = (): ListingRow => ({
  sold: false,
  price: '',
  mrp: '',
  is_available: true,
  available_from: '',
  available_to: '',
});

export function MenuItemDialog({ open, item, categories, addonGroups, outlets, onClose, onSaved }: Props) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [image, setImage] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [foodType, setFoodType] = useState<FoodType>('veg');
  const [bestseller, setBestseller] = useState(false);
  const [tags, setTags] = useState<string[]>([]);
  const [groupIds, setGroupIds] = useState<string[]>([]);
  const [keywords, setKeywords] = useState('');
  const [sequence, setSequence] = useState('0');
  const [rows, setRows] = useState<Record<string, ListingRow>>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    setName(item?.name ?? '');
    setDescription(item?.description ?? '');
    setImage(item?.image ?? '');
    setCategoryId(item?.menu_category_id ?? categories[0]?.menu_category_id ?? '');
    setFoodType(item?.food_type ?? 'veg');
    setBestseller(item?.is_bestseller ?? false);
    setTags(item?.tags ?? []);
    setGroupIds(item?.addon_group_ids ?? []);
    setKeywords(item?.search_keyword ?? '');
    setSequence(String(item?.sequence ?? 0));
    const next: Record<string, ListingRow> = {};
    outlets.forEach((o) => {
      const l = item?.stores.find((s) => s.store_code === o.store_code);
      next[o.store_code] = l
        ? {
            sold: true,
            price: String(l.price ?? ''),
            mrp: l.mrp == null ? '' : String(l.mrp),
            is_available: l.is_available !== false,
            available_from: l.available_from ?? '',
            available_to: l.available_to ?? '',
          }
        : // A new item is sold everywhere by default; fill in prices below.
          { ...emptyRow(), sold: !item };
    });
    setRows(next);
  }, [open, item, categories, outlets]);

  const setRow = (code: string, patch: Partial<ListingRow>) =>
    setRows((prev) => ({ ...prev, [code]: { ...prev[code], ...patch } }));

  /** Copy the first filled-in price to every outlet that is sold but has none. */
  const fillPrices = () => {
    const first = Object.values(rows).find((r) => r.sold && r.price !== '');
    if (!first) return;
    setRows((prev) =>
      Object.fromEntries(
        Object.entries(prev).map(([code, r]) => [
          code,
          r.sold && r.price === '' ? { ...r, price: first.price, mrp: r.mrp || first.mrp } : r,
        ])
      )
    );
  };

  const validate = (): string | null => {
    if (!name.trim()) return 'Name is required';
    if (!categoryId) return 'Choose a menu category';
    for (const [code, r] of Object.entries(rows)) {
      if (!r.sold) continue;
      const price = Number(r.price);
      if (r.price === '' || Number.isNaN(price) || price < 0) return `Enter a valid price for ${code}`;
      if (r.mrp !== '' && (Number.isNaN(Number(r.mrp)) || Number(r.mrp) < price))
        return `MRP at ${code} must be a number not below the price`;
      const hasFrom = r.available_from !== '';
      const hasTo = r.available_to !== '';
      if (hasFrom !== hasTo) return `Give both "from" and "to" times for ${code}, or neither`;
      if (hasFrom && (!HH_MM.test(r.available_from) || !HH_MM.test(r.available_to)))
        return `Times at ${code} must look like 07:30`;
    }
    return null;
  };

  const handleSave = async () => {
    const problem = validate();
    if (problem) {
      setError(problem);
      return;
    }
    const stores: OutletListing[] = Object.entries(rows)
      .filter(([, r]) => r.sold)
      .map(([store_code, r]) => ({
        store_code,
        price: Number(r.price),
        ...(r.mrp !== '' ? { mrp: Number(r.mrp) } : {}),
        is_available: r.is_available,
        ...(r.available_from ? { available_from: r.available_from, available_to: r.available_to } : {}),
      }));
    const payload: MenuItemPayload = {
      name: name.trim(),
      description: description.trim(),
      image,
      menu_category_id: categoryId,
      food_type: foodType,
      is_bestseller: bestseller,
      tags,
      addon_group_ids: groupIds,
      search_keyword: keywords.trim(),
      sequence: Number(sequence) || 0,
      stores,
    };
    try {
      setSaving(true);
      setError('');
      if (item) await updateMenuItem(item.item_code, payload);
      else await createMenuItem(payload);
      onSaved();
    } catch (err: any) {
      setError(err.message || 'Could not save the menu item');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onClose={saving ? undefined : onClose} maxWidth="md" fullWidth>
      <DialogTitle>{item ? `Edit ${item.name}` : 'Add menu item'}</DialogTitle>
      <DialogContent dividers>
        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        <Grid container spacing={2}>
          <Grid size={{ xs: 12, md: 8 }}>
            <Stack spacing={2}>
              <TextField label="Name" value={name} onChange={(e) => setName(e.target.value)} required fullWidth />
              <TextField
                label="Description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                multiline
                minRows={2}
                fullWidth
                slotProps={{ htmlInput: { maxLength: 500 } }}
              />
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                <TextField
                  select
                  label="Menu category"
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  required
                  fullWidth
                >
                  {categories.map((c) => (
                    <MenuItemMui key={c.menu_category_id} value={c.menu_category_id}>
                      {c.name}
                    </MenuItemMui>
                  ))}
                </TextField>
                <TextField
                  label="Sequence"
                  type="number"
                  value={sequence}
                  onChange={(e) => setSequence(e.target.value)}
                  sx={{ width: { sm: 140 } }}
                />
              </Stack>
              <Stack direction="row" spacing={2} alignItems="center" flexWrap="wrap" useFlexGap>
                <ToggleButtonGroup
                  exclusive
                  size="small"
                  value={foodType}
                  onChange={(_, v) => v && setFoodType(v)}
                >
                  {(['veg', 'egg', 'non_veg'] as FoodType[]).map((t) => (
                    <ToggleButton key={t} value={t} sx={{ gap: 1, px: 1.5 }}>
                      <FoodTypeMark type={t} size={14} />
                      {t === 'veg' ? 'Veg' : t === 'egg' ? 'Egg' : 'Non-veg'}
                    </ToggleButton>
                  ))}
                </ToggleButtonGroup>
                <FormControlLabel
                  control={<Switch checked={bestseller} onChange={(e) => setBestseller(e.target.checked)} />}
                  label="Bestseller"
                />
              </Stack>
              <Autocomplete
                multiple
                options={addonGroups.map((g) => g.group_id)}
                getOptionLabel={(id) => addonGroups.find((g) => g.group_id === id)?.name ?? id}
                value={groupIds}
                onChange={(_, v) => setGroupIds(v)}
                renderInput={(params) => (
                  <TextField {...params} label="Add-on groups" helperText="Choices the customer sees when adding this dish" />
                )}
              />
              <Autocomplete
                multiple
                freeSolo
                options={['Spicy', 'Jain', 'Chef special', 'New']}
                value={tags}
                onChange={(_, v) => setTags(v as string[])}
                renderInput={(params) => <TextField {...params} label="Tags" helperText="Type and press Enter" />}
              />
              <TextField
                label="Search keywords"
                value={keywords}
                onChange={(e) => setKeywords(e.target.value)}
                helperText="Other names customers search for, e.g. dosai, dose"
                fullWidth
              />
            </Stack>
          </Grid>
          <Grid size={{ xs: 12, md: 4 }}>
            <ImageUpload label="Dish photo" value={image} onChange={setImage} folder="food" />
          </Grid>
        </Grid>

        <Divider sx={{ my: 3 }} />

        <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 1 }}>
          <Box>
            <Typography variant="subtitle1">Outlets, price and availability</Typography>
            <Typography variant="body2" color="text.secondary">
              Tick the outlets that sell this dish. Time window is optional (e.g. lunch only 12:00–15:30).
            </Typography>
          </Box>
          <Button size="small" onClick={fillPrices}>
            Copy price to empty outlets
          </Button>
        </Stack>

        {outlets.length === 0 ? (
          <Alert severity="info">This client has no outlets yet.</Alert>
        ) : (
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell padding="checkbox">Sold</TableCell>
                  <TableCell>Outlet</TableCell>
                  <TableCell width={110}>Price ₹</TableCell>
                  <TableCell width={110}>MRP ₹</TableCell>
                  <TableCell width={90}>In stock</TableCell>
                  <TableCell width={110}>From</TableCell>
                  <TableCell width={110}>To</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {outlets.map((o) => {
                  const r = rows[o.store_code] ?? emptyRow();
                  return (
                    <TableRow key={o.store_code} sx={{ opacity: r.sold ? 1 : 0.55 }}>
                      <TableCell padding="checkbox">
                        <Checkbox checked={r.sold} onChange={(e) => setRow(o.store_code, { sold: e.target.checked })} />
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2" fontWeight={600}>
                          {o.store_code}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {o.store_name}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <TextField
                          size="small"
                          type="number"
                          value={r.price}
                          disabled={!r.sold}
                          onChange={(e) => setRow(o.store_code, { price: e.target.value })}
                        />
                      </TableCell>
                      <TableCell>
                        <TextField
                          size="small"
                          type="number"
                          value={r.mrp}
                          disabled={!r.sold}
                          placeholder="—"
                          onChange={(e) => setRow(o.store_code, { mrp: e.target.value })}
                        />
                      </TableCell>
                      <TableCell>
                        <Switch
                          size="small"
                          checked={r.is_available}
                          disabled={!r.sold}
                          onChange={(e) => setRow(o.store_code, { is_available: e.target.checked })}
                        />
                      </TableCell>
                      <TableCell>
                        <TextField
                          size="small"
                          placeholder="HH:mm"
                          value={r.available_from}
                          disabled={!r.sold}
                          onChange={(e) => setRow(o.store_code, { available_from: e.target.value.trim() })}
                        />
                      </TableCell>
                      <TableCell>
                        <TextField
                          size="small"
                          placeholder="HH:mm"
                          value={r.available_to}
                          disabled={!r.sold}
                          onChange={(e) => setRow(o.store_code, { available_to: e.target.value.trim() })}
                        />
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={saving}>
          Cancel
        </Button>
        <Button
          variant="contained"
          onClick={handleSave}
          disabled={saving}
          startIcon={saving ? <CircularProgress size={16} color="inherit" /> : undefined}
        >
          {item ? 'Save changes' : 'Add item'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
