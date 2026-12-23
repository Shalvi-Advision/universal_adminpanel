import type { FoodType, AddonGroup, AddonOption } from 'src/services/food';

import { useState, useEffect, useCallback } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Chip from '@mui/material/Chip';
import Alert from '@mui/material/Alert';
import Table from '@mui/material/Table';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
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
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import TableContainer from '@mui/material/TableContainer';
import CircularProgress from '@mui/material/CircularProgress';

import { CONFIG } from 'src/config-global';
import { formatRupees, getAddonGroups, createAddonGroup, deleteAddonGroup, updateAddonGroup } from 'src/services/food';

import { Iconify } from 'src/components/iconify';
import { Scrollbar } from 'src/components/scrollbar';
import { PermissionButton } from 'src/components/permission-button/permission-button';

import { FoodOnly, FoodTypeMark } from './components/food-common';
import { DeleteConfirmDialog } from '../dynamic/components/delete-confirm-dialog';

// ----------------------------------------------------------------------

/** "Required · pick 1", "Optional · up to 3", "Pick 1 to 2". */
export function addonRule(g: Pick<AddonGroup, 'min_select' | 'max_select'>) {
  if (g.min_select === 0) return `Optional · up to ${g.max_select}`;
  if (g.min_select === g.max_select) return `Required · pick ${g.min_select}`;
  return `Required · pick ${g.min_select} to ${g.max_select}`;
}

export default function Page() {
  return (
    <FoodOnly>
      <AddonGroupsView />
    </FoodOnly>
  );
}

function AddonGroupsView() {
  const [rows, setRows] = useState<AddonGroup[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState<AddonGroup | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleting, setDeleting] = useState<AddonGroup | null>(null);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      setRows((await getAddonGroups()).data);
    } catch (err: any) {
      setError(err.message || 'Failed to load add-on groups');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const confirmDelete = async () => {
    if (!deleting) return;
    try {
      await deleteAddonGroup(deleting.group_id);
      setDeleting(null);
      load();
    } catch (err: any) {
      setDeleting(null);
      setError(err.message || 'Could not delete the add-on group');
    }
  };

  return (
    <>
      <title>{`Add-on Groups - ${CONFIG.appName}`}</title>

      <Container maxWidth="xl">
        <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 3 }}>
          <Box>
            <Typography variant="h4">Add-on Groups</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
              Choices a customer makes when adding a dish, e.g. extra chutney, cup size, sugar.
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
            >
              Add group
            </Button>
          </PermissionButton>
        </Stack>

        {error && (
          <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>
            {error}
          </Alert>
        )}

        <Card>
          <Scrollbar>
            <TableContainer sx={{ overflow: 'unset' }}>
              <Table sx={{ minWidth: 820 }}>
                <TableHead>
                  <TableRow>
                    <TableCell>Group</TableCell>
                    <TableCell>Rule</TableCell>
                    <TableCell>Options</TableCell>
                    <TableCell align="center">Used by</TableCell>
                    <TableCell align="right">Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {loading ? (
                    <TableRow>
                      <TableCell colSpan={5} align="center" sx={{ py: 6 }}>
                        <CircularProgress size={28} />
                      </TableCell>
                    </TableRow>
                  ) : rows.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} align="center" sx={{ py: 6, color: 'text.secondary' }}>
                        No add-on groups yet
                      </TableCell>
                    </TableRow>
                  ) : (
                    rows.map((row) => (
                      <TableRow key={row.group_id} hover>
                        <TableCell>
                          <Typography variant="subtitle2">{row.name}</Typography>
                          <Typography variant="caption" color="text.secondary">
                            {row.group_id}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Chip
                            size="small"
                            label={addonRule(row)}
                            color={row.min_select > 0 ? 'warning' : 'default'}
                            variant="outlined"
                          />
                        </TableCell>
                        <TableCell>
                          <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap>
                            {row.options.map((o) => (
                              <Chip
                                key={o._id ?? o.name}
                                size="small"
                                sx={{ opacity: o.is_available ? 1 : 0.45 }}
                                label={o.price > 0 ? `${o.name} +${formatRupees(o.price)}` : o.name}
                              />
                            ))}
                          </Stack>
                        </TableCell>
                        <TableCell align="center">
                          <Tooltip title="Number of menu items using this group">
                            <span>{row.item_count ?? 0} items</span>
                          </Tooltip>
                        </TableCell>
                        <TableCell align="right">
                          <PermissionButton section="food" action="edit">
                            <IconButton
                              onClick={() => {
                                setEditing(row);
                                setDialogOpen(true);
                              }}
                            >
                              <Iconify icon="solar:pen-bold" />
                            </IconButton>
                          </PermissionButton>
                          <PermissionButton section="food" action="delete">
                            <IconButton color="error" onClick={() => setDeleting(row)}>
                              <Iconify icon="solar:trash-bin-trash-bold" />
                            </IconButton>
                          </PermissionButton>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </Scrollbar>
        </Card>
      </Container>

      <AddonGroupDialog
        open={dialogOpen}
        group={editing}
        onClose={() => setDialogOpen(false)}
        onSaved={() => {
          setDialogOpen(false);
          load();
        }}
      />

      <DeleteConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={confirmDelete}
        title="Delete add-on group"
        message={
          deleting?.item_count
            ? `"${deleting?.name}" is used by ${deleting.item_count} item(s). Remove it from them first.`
            : `Delete "${deleting?.name}"? This cannot be undone.`
        }
      />
    </>
  );
}

const newOption = (): AddonOption => ({ name: '', price: 0, food_type: 'veg', is_available: true });

function AddonGroupDialog({
  open,
  group,
  onClose,
  onSaved,
}: {
  open: boolean;
  group: AddonGroup | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [name, setName] = useState('');
  const [minSelect, setMinSelect] = useState('0');
  const [maxSelect, setMaxSelect] = useState('1');
  const [options, setOptions] = useState<AddonOption[]>([newOption()]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    setName(group?.name ?? '');
    setMinSelect(String(group?.min_select ?? 0));
    setMaxSelect(String(group?.max_select ?? 1));
    setOptions(group?.options.length ? group.options.map((o) => ({ ...o })) : [newOption()]);
  }, [open, group]);

  const setOption = (i: number, patch: Partial<AddonOption>) =>
    setOptions((prev) => prev.map((o, idx) => (idx === i ? { ...o, ...patch } : o)));

  const save = async () => {
    const min = Number(minSelect);
    const max = Number(maxSelect);
    const cleaned = options.filter((o) => o.name.trim());
    if (!name.trim()) return setError('Name is required');
    if (cleaned.length === 0) return setError('Add at least one option');
    if (!Number.isInteger(min) || !Number.isInteger(max) || min < 0 || max < 1 || min > max)
      return setError('Minimum and maximum must be whole numbers, with maximum at least 1 and not below minimum');
    if (max > cleaned.length) return setError(`Maximum (${max}) can't be more than the number of options (${cleaned.length})`);
    if (cleaned.some((o) => Number.isNaN(Number(o.price)) || Number(o.price) < 0))
      return setError('Option prices must be 0 or more');

    try {
      setSaving(true);
      setError('');
      const payload = {
        name: name.trim(),
        min_select: min,
        max_select: max,
        options: cleaned.map((o) => ({ ...o, name: o.name.trim(), price: Number(o.price) })),
      };
      if (group) await updateAddonGroup(group.group_id, payload);
      else await createAddonGroup(payload);
      onSaved();
    } catch (err: any) {
      setError(err.message || 'Could not save the add-on group');
    } finally {
      setSaving(false);
    }
    return undefined;
  };

  return (
    <Dialog open={open} onClose={saving ? undefined : onClose} maxWidth="md" fullWidth>
      <DialogTitle>{group ? `Edit ${group.name}` : 'Add add-on group'}</DialogTitle>
      <DialogContent dividers>
        <Stack spacing={2}>
          {error && <Alert severity="error">{error}</Alert>}
          <TextField
            label="Group name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Extra chutney & sambar"
            required
            fullWidth
          />
          <Stack direction="row" spacing={2} alignItems="center">
            <TextField
              label="Minimum picks"
              type="number"
              value={minSelect}
              onChange={(e) => setMinSelect(e.target.value)}
              helperText="0 = optional"
              sx={{ width: 160 }}
            />
            <TextField
              label="Maximum picks"
              type="number"
              value={maxSelect}
              onChange={(e) => setMaxSelect(e.target.value)}
              helperText="1 = choose one"
              sx={{ width: 160 }}
            />
            <Chip label={addonRule({ min_select: Number(minSelect) || 0, max_select: Number(maxSelect) || 1 })} />
          </Stack>

          <Typography variant="subtitle2" sx={{ pt: 1 }}>
            Options
          </Typography>
          {options.map((o, i) => (
            <Stack key={i} direction="row" spacing={1.5} alignItems="center">
              <TextField
                size="small"
                label="Option"
                value={o.name}
                onChange={(e) => setOption(i, { name: e.target.value })}
                sx={{ flex: 1 }}
              />
              <TextField
                size="small"
                label="Extra ₹"
                type="number"
                value={o.price}
                onChange={(e) => setOption(i, { price: e.target.value as unknown as number })}
                sx={{ width: 110 }}
              />
              <TextField
                select
                size="small"
                label="Type"
                value={o.food_type}
                onChange={(e) => setOption(i, { food_type: e.target.value as FoodType })}
                sx={{ width: 130 }}
              >
                {(['veg', 'egg', 'non_veg'] as FoodType[]).map((t) => (
                  <MenuItemMui key={t} value={t}>
                    <Stack direction="row" spacing={1} alignItems="center">
                      <FoodTypeMark type={t} size={13} />
                      <span>{t === 'veg' ? 'Veg' : t === 'egg' ? 'Egg' : 'Non-veg'}</span>
                    </Stack>
                  </MenuItemMui>
                ))}
              </TextField>
              <Tooltip title="Available">
                <Switch
                  size="small"
                  checked={o.is_available}
                  onChange={(e) => setOption(i, { is_available: e.target.checked })}
                />
              </Tooltip>
              <IconButton
                color="error"
                disabled={options.length === 1}
                onClick={() => setOptions((prev) => prev.filter((_, idx) => idx !== i))}
              >
                <Iconify icon="solar:trash-bin-trash-bold" />
              </IconButton>
            </Stack>
          ))}
          <Box>
            <Button startIcon={<Iconify icon="mingcute:add-line" />} onClick={() => setOptions((p) => [...p, newOption()])}>
              Add option
            </Button>
          </Box>
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={saving}>
          Cancel
        </Button>
        <Button variant="contained" onClick={save} disabled={saving}>
          {group ? 'Save changes' : 'Add group'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
