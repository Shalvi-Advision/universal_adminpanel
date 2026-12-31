import type { FoodTable, FoodTablePayload } from 'src/services/food-bookings';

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
import { getTables, createTable, deleteTable, updateTable } from 'src/services/food-bookings';

import { Label } from 'src/components/label';
import { Iconify } from 'src/components/iconify';
import { Scrollbar } from 'src/components/scrollbar';
import { PermissionButton } from 'src/components/permission-button/permission-button';

import { FoodOnly } from './components/food-common';
import { DeleteConfirmDialog } from '../dynamic/components/delete-confirm-dialog';

// ----------------------------------------------------------------------

export default function Page() {
  return (
    <FoodOnly>
      <TablesView />
    </FoodOnly>
  );
}

function TablesView() {
  const { storeCode, storeCodes } = useStoreCode();
  const [rows, setRows] = useState<FoodTable[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState<FoodTable | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleting, setDeleting] = useState<FoodTable | null>(null);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      setRows((await getTables({ store_code: storeCode ?? undefined, limit: 200 })).data);
    } catch (err: any) {
      setError(err.message || 'Failed to load tables');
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
      await deleteTable(deleting._id);
      setDeleting(null);
      load();
    } catch (err: any) {
      setDeleting(null);
      setError(err.message || 'Could not delete the table');
    }
  };

  const outlet = storeCodes.find((s) => s.store_code === storeCode);

  return (
    <>
      <title>{`Tables - ${CONFIG.appName}`}</title>

      <Container maxWidth="lg">
        <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 3 }}>
          <Box>
            <Typography variant="h4">Tables</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
              {outlet
                ? `Tables at ${outlet.store_code} · ${outlet.store_name}`
                : 'Select an outlet in the sidebar to manage its tables'}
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
              Add table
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
              <Table sx={{ minWidth: 560 }}>
                <TableHead>
                  <TableRow>
                    <TableCell>Table</TableCell>
                    <TableCell align="center">Capacity</TableCell>
                    <TableCell>Zone</TableCell>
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
                        {storeCode ? 'No tables yet' : 'Select an outlet to see its tables'}
                      </TableCell>
                    </TableRow>
                  ) : (
                    rows.map((row) => (
                      <TableRow key={row._id} hover>
                        <TableCell>
                          <Typography variant="subtitle2">{row.table_number}</Typography>
                          <Typography variant="caption" color="text.secondary">
                            {row.store_code}
                          </Typography>
                        </TableCell>
                        <TableCell align="center">{row.capacity}</TableCell>
                        <TableCell>{row.zone || '—'}</TableCell>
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

      <TableDialog
        open={dialogOpen}
        table={editing}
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
        title="Delete table"
        message={`Delete table "${deleting?.table_number}"? This cannot be undone.`}
      />
    </>
  );
}

function TableDialog({
  open,
  table,
  defaultStoreCode,
  onClose,
  onSaved,
}: {
  open: boolean;
  table: FoodTable | null;
  defaultStoreCode: string | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [tableNumber, setTableNumber] = useState('');
  const [capacity, setCapacity] = useState('4');
  const [zone, setZone] = useState('');
  const [active, setActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    setTableNumber(table?.table_number ?? '');
    setCapacity(String(table?.capacity ?? 4));
    setZone(table?.zone ?? '');
    setActive(table?.is_active ?? true);
  }, [open, table]);

  const save = async () => {
    if (!tableNumber.trim()) {
      setError('Table number is required');
      return;
    }
    if (!table && !defaultStoreCode) {
      setError('Select an outlet first');
      return;
    }
    const payload: Partial<FoodTablePayload> = {
      table_number: tableNumber.trim(),
      capacity: Number(capacity) || 1,
      zone: zone.trim(),
      is_active: active,
    };
    try {
      setSaving(true);
      setError('');
      if (table) await updateTable(table._id, payload);
      else await createTable({ ...payload, store_code: defaultStoreCode! } as FoodTablePayload);
      onSaved();
    } catch (err: any) {
      setError(err.message || 'Could not save the table');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onClose={saving ? undefined : onClose} maxWidth="sm" fullWidth>
      <DialogTitle>{table ? `Edit ${table.table_number}` : 'Add table'}</DialogTitle>
      <DialogContent dividers>
        <Stack spacing={2}>
          {error && <Alert severity="error">{error}</Alert>}
          <TextField label="Table number" value={tableNumber} onChange={(e) => setTableNumber(e.target.value)} required fullWidth />
          <Stack direction="row" spacing={2}>
            <TextField
              label="Capacity"
              type="number"
              value={capacity}
              onChange={(e) => setCapacity(e.target.value)}
              sx={{ width: 160 }}
            />
            <TextField label="Zone" placeholder="Indoor / Outdoor / AC" value={zone} onChange={(e) => setZone(e.target.value)} fullWidth />
          </Stack>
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
          {table ? 'Save changes' : 'Add table'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
