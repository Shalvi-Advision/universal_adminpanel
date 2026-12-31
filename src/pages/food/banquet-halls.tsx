import type { BanquetHall, BanquetHallPayload } from 'src/services/food-bookings';

import { useState, useEffect, useCallback } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Alert from '@mui/material/Alert';
import Table from '@mui/material/Table';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import Switch from '@mui/material/Switch';
import TableRow from '@mui/material/TableRow';
import Container from '@mui/material/Container';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TextField from '@mui/material/TextField';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import TableContainer from '@mui/material/TableContainer';
import FormControlLabel from '@mui/material/FormControlLabel';
import CircularProgress from '@mui/material/CircularProgress';

import { CONFIG } from 'src/config-global';
import { useStoreCode } from 'src/contexts/store-code-context';
import { formatRupees, getBanquetHalls, createBanquetHall, deleteBanquetHall, updateBanquetHall } from 'src/services/food-bookings';

import { Label } from 'src/components/label';
import { Iconify } from 'src/components/iconify';
import { Scrollbar } from 'src/components/scrollbar';
import { ImageUpload } from 'src/components/image-upload';
import { PermissionButton } from 'src/components/permission-button/permission-button';

import { Thumb, FoodOnly } from './components/food-common';
import { DeleteConfirmDialog } from '../dynamic/components/delete-confirm-dialog';

// ----------------------------------------------------------------------

export default function Page() {
  return (
    <FoodOnly>
      <BanquetHallsView />
    </FoodOnly>
  );
}

function BanquetHallsView() {
  const { storeCode, storeCodes } = useStoreCode();
  const [rows, setRows] = useState<BanquetHall[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState<BanquetHall | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleting, setDeleting] = useState<BanquetHall | null>(null);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      setRows((await getBanquetHalls({ store_code: storeCode ?? undefined, limit: 200 })).data);
    } catch (err: any) {
      setError(err.message || 'Failed to load banquet halls');
    } finally {
      setLoading(false);
    }
  }, [storeCode]);

  useEffect(() => {
    load();
  }, [load]);

  const confirmDelete = async () => {
    if (!deleting) return;
    try {
      await deleteBanquetHall(deleting.hall_id);
      setDeleting(null);
      load();
    } catch (err: any) {
      setDeleting(null);
      setError(err.message || 'Could not delete the banquet hall');
    }
  };

  const outlet = storeCodes.find((s) => s.store_code === storeCode);

  return (
    <>
      <title>{`Banquet Halls - ${CONFIG.appName}`}</title>

      <Container maxWidth="lg">
        <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 3 }}>
          <Box>
            <Typography variant="h4">Banquet Halls</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
              {outlet
                ? `Event spaces at ${outlet.store_code} · ${outlet.store_name}`
                : 'Select an outlet in the sidebar to manage its banquet halls'}
            </Typography>
          </Box>
          <PermissionButton section="food" action="create">
            <Button
              variant="contained"
              startIcon={<Iconify icon="mingcute:add-line" />}
              disabled={!storeCode}
              onClick={() => {
                setEditing(null);
                setDialogOpen(true);
              }}
            >
              Add hall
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
              <Table sx={{ minWidth: 720 }}>
                <TableHead>
                  <TableRow>
                    <TableCell>Hall</TableCell>
                    <TableCell align="center">Capacity</TableCell>
                    <TableCell align="right">Base price</TableCell>
                    <TableCell align="center">Active</TableCell>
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
                        {storeCode ? 'No banquet halls yet' : 'Select an outlet to see its halls'}
                      </TableCell>
                    </TableRow>
                  ) : (
                    rows.map((row) => (
                      <TableRow key={row.hall_id} hover>
                        <TableCell>
                          <Stack direction="row" spacing={1.5} alignItems="center">
                            <Thumb src={row.images?.[0]} alt={row.hall_name} size={40} />
                            <Box>
                              <Typography variant="subtitle2">{row.hall_name}</Typography>
                              <Typography variant="caption" color="text.secondary">
                                {row.hall_id}
                              </Typography>
                            </Box>
                          </Stack>
                        </TableCell>
                        <TableCell align="center">
                          {row.capacity_min ?? '—'}
                          {row.capacity_max ? ` - ${row.capacity_max}` : ''}
                        </TableCell>
                        <TableCell align="right">{formatRupees(row.base_price)}</TableCell>
                        <TableCell align="center">
                          <Label color={row.is_active ? 'success' : 'default'} variant="soft">
                            {row.is_active ? 'Active' : 'Inactive'}
                          </Label>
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

      <HallDialog
        open={dialogOpen}
        hall={editing}
        defaultStoreCode={storeCode}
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
        title="Delete banquet hall"
        message={`Delete "${deleting?.hall_name}"? This is blocked while it has active bookings.`}
      />
    </>
  );
}

function HallDialog({
  open,
  hall,
  defaultStoreCode,
  onClose,
  onSaved,
}: {
  open: boolean;
  hall: BanquetHall | null;
  defaultStoreCode: string | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [image, setImage] = useState('');
  const [capacityMin, setCapacityMin] = useState('');
  const [capacityMax, setCapacityMax] = useState('');
  const [basePrice, setBasePrice] = useState('');
  const [amenities, setAmenities] = useState('');
  const [active, setActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    setName(hall?.hall_name ?? '');
    setDescription(hall?.description ?? '');
    setImage(hall?.images?.[0] ?? '');
    setCapacityMin(hall?.capacity_min != null ? String(hall.capacity_min) : '');
    setCapacityMax(hall?.capacity_max != null ? String(hall.capacity_max) : '');
    setBasePrice(hall?.base_price != null ? String(hall.base_price) : '');
    setAmenities((hall?.amenities ?? []).join(', '));
    setActive(hall?.is_active ?? true);
  }, [open, hall]);

  const save = async () => {
    if (!name.trim()) {
      setError('Hall name is required');
      return;
    }
    if (!hall && !defaultStoreCode) {
      setError('Select an outlet first');
      return;
    }
    const payload: Partial<BanquetHallPayload> = {
      hall_name: name.trim(),
      description: description.trim(),
      images: image ? [image] : [],
      capacity_min: capacityMin ? Number(capacityMin) : undefined,
      capacity_max: capacityMax ? Number(capacityMax) : undefined,
      base_price: basePrice ? Number(basePrice) : undefined,
      amenities: amenities
        .split(',')
        .map((a) => a.trim())
        .filter(Boolean),
      is_active: active,
    };
    try {
      setSaving(true);
      setError('');
      if (hall) await updateBanquetHall(hall.hall_id, payload);
      else await createBanquetHall({ ...payload, store_code: defaultStoreCode! } as BanquetHallPayload);
      onSaved();
    } catch (err: any) {
      setError(err.message || 'Could not save the banquet hall');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onClose={saving ? undefined : onClose} maxWidth="sm" fullWidth>
      <DialogTitle>{hall ? `Edit ${hall.hall_name}` : 'Add banquet hall'}</DialogTitle>
      <DialogContent dividers>
        <Stack spacing={2}>
          {error && <Alert severity="error">{error}</Alert>}
          <TextField label="Hall name" value={name} onChange={(e) => setName(e.target.value)} required fullWidth />
          <TextField
            label="Description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            multiline
            minRows={2}
            fullWidth
          />
          <Stack direction="row" spacing={2}>
            <TextField label="Min capacity" type="number" value={capacityMin} onChange={(e) => setCapacityMin(e.target.value)} fullWidth />
            <TextField label="Max capacity" type="number" value={capacityMax} onChange={(e) => setCapacityMax(e.target.value)} fullWidth />
          </Stack>
          <TextField
            label="Base price (starting point shown before a real quote)"
            type="number"
            value={basePrice}
            onChange={(e) => setBasePrice(e.target.value)}
            fullWidth
          />
          <TextField
            label="Amenities (comma separated)"
            placeholder="AC, Projector, Stage, Catering"
            value={amenities}
            onChange={(e) => setAmenities(e.target.value)}
            fullWidth
          />
          <ImageUpload label="Cover image" value={image} onChange={setImage} folder="food" />
          <FormControlLabel
            control={<Switch checked={active} onChange={(e) => setActive(e.target.checked)} />}
            label="Active"
          />
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={saving}>
          Cancel
        </Button>
        <Button variant="contained" onClick={save} disabled={saving}>
          {hall ? 'Save changes' : 'Add hall'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
