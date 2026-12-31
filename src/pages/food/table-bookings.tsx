import type { SelectChangeEvent } from '@mui/material/Select';
import type { FoodTable, TableBooking, TableBookingStatus } from 'src/services/food-bookings';

import { useState, useEffect, useCallback } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Alert from '@mui/material/Alert';
import Table from '@mui/material/Table';
import Stack from '@mui/material/Stack';
import Select from '@mui/material/Select';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import MenuItem from '@mui/material/MenuItem';
import TableRow from '@mui/material/TableRow';
import Container from '@mui/material/Container';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TextField from '@mui/material/TextField';
import InputLabel from '@mui/material/InputLabel';
import Typography from '@mui/material/Typography';
import FormControl from '@mui/material/FormControl';
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import TableContainer from '@mui/material/TableContainer';
import CircularProgress from '@mui/material/CircularProgress';

import { CONFIG } from 'src/config-global';
import { useStoreCode } from 'src/contexts/store-code-context';
import {
  getTables,
  getTableBookings,
  seatTableBooking,
  cancelTableBooking,
  noShowTableBooking,
  confirmTableBooking,
  completeTableBooking,
  TABLE_BOOKING_STATUS_LABEL,
} from 'src/services/food-bookings';

import { Label } from 'src/components/label';
import { Scrollbar } from 'src/components/scrollbar';
import { PermissionButton } from 'src/components/permission-button/permission-button';

import { FoodOnly } from './components/food-common';

// ----------------------------------------------------------------------

const STATUS_COLOR: Record<TableBookingStatus, 'default' | 'warning' | 'info' | 'success' | 'error'> = {
  pending: 'warning',
  confirmed: 'info',
  seated: 'info',
  completed: 'success',
  cancelled: 'error',
  no_show: 'error',
};

export default function Page() {
  return (
    <FoodOnly>
      <TableBookingsView />
    </FoodOnly>
  );
}

function TableBookingsView() {
  const { storeCode, storeCodes } = useStoreCode();
  const [rows, setRows] = useState<TableBooking[]>([]);
  const [tables, setTables] = useState<FoodTable[]>([]);
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [confirming, setConfirming] = useState<TableBooking | null>(null);
  const [cancelling, setCancelling] = useState<TableBooking | null>(null);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const [bookingsRes, tablesRes] = await Promise.all([
        getTableBookings({ store_code: storeCode ?? undefined, status: status || undefined, limit: 200 }),
        storeCode ? getTables({ store_code: storeCode, limit: 200 }) : Promise.resolve({ data: [] as FoodTable[] }),
      ]);
      setRows(bookingsRes.data);
      setTables(tablesRes.data);
    } catch (err: any) {
      setError(err.message || 'Failed to load table bookings');
    } finally {
      setLoading(false);
    }
  }, [storeCode, status]);

  useEffect(() => {
    load();
  }, [load]);

  const act = async (fn: () => Promise<any>) => {
    try {
      await fn();
      load();
    } catch (err: any) {
      setError(err.message || 'Could not update the booking');
    }
  };

  const outlet = storeCodes.find((s) => s.store_code === storeCode);

  return (
    <>
      <title>{`Table Bookings - ${CONFIG.appName}`}</title>

      <Container maxWidth="xl">
        <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 3 }} flexWrap="wrap" gap={2}>
          <Box>
            <Typography variant="h4">Table Bookings</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
              {outlet ? `Reservations at ${outlet.store_code} · ${outlet.store_name}` : 'Reservations across every outlet'}
            </Typography>
          </Box>
          <FormControl size="small" sx={{ minWidth: 180 }}>
            <InputLabel>Status</InputLabel>
            <Select label="Status" value={status} onChange={(e: SelectChangeEvent) => setStatus(e.target.value)}>
              <MenuItem value="">All</MenuItem>
              {Object.entries(TABLE_BOOKING_STATUS_LABEL).map(([value, label]) => (
                <MenuItem key={value} value={value}>
                  {label}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </Stack>

        {error && (
          <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>
            {error}
          </Alert>
        )}

        <Card>
          <Scrollbar>
            <TableContainer sx={{ overflow: 'unset' }}>
              <Table sx={{ minWidth: 900 }}>
                <TableHead>
                  <TableRow>
                    <TableCell>Booking</TableCell>
                    <TableCell>Customer</TableCell>
                    <TableCell align="center">Party</TableCell>
                    <TableCell>Date &amp; time</TableCell>
                    <TableCell>Table(s)</TableCell>
                    <TableCell align="center">Status</TableCell>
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
                  ) : rows.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} align="center" sx={{ py: 6, color: 'text.secondary' }}>
                        No bookings yet
                      </TableCell>
                    </TableRow>
                  ) : (
                    rows.map((row) => (
                      <TableRow key={row._id} hover>
                        <TableCell>
                          <Typography variant="subtitle2">{row.booking_code}</Typography>
                          <Typography variant="caption" color="text.secondary">
                            {row.store_code} · {row.source === 'admin' ? 'Walk-in' : 'App'}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2">{row.customer_info?.name || '—'}</Typography>
                          <Typography variant="caption" color="text.secondary">
                            {row.mobile_no}
                          </Typography>
                        </TableCell>
                        <TableCell align="center">{row.party_size}</TableCell>
                        <TableCell>
                          {new Date(row.booking_date).toLocaleDateString()} at {row.booking_time}
                        </TableCell>
                        <TableCell>{row.assigned_tables.join(', ') || '—'}</TableCell>
                        <TableCell align="center">
                          <Label color={STATUS_COLOR[row.status]} variant="soft">
                            {TABLE_BOOKING_STATUS_LABEL[row.status]}
                          </Label>
                        </TableCell>
                        <TableCell align="right">
                          <PermissionButton section="food" action="edit">
                            <Stack direction="row" spacing={0.5} justifyContent="flex-end" flexWrap="wrap">
                              {row.status === 'pending' && (
                                <Button size="small" variant="outlined" onClick={() => setConfirming(row)}>
                                  Confirm
                                </Button>
                              )}
                              {row.status === 'confirmed' && (
                                <>
                                  <Button size="small" variant="outlined" onClick={() => act(() => seatTableBooking(row.booking_code))}>
                                    Seat
                                  </Button>
                                  <Button size="small" color="warning" onClick={() => act(() => noShowTableBooking(row.booking_code))}>
                                    No-show
                                  </Button>
                                </>
                              )}
                              {(row.status === 'confirmed' || row.status === 'seated') && (
                                <Button size="small" variant="outlined" color="success" onClick={() => act(() => completeTableBooking(row.booking_code))}>
                                  Complete
                                </Button>
                              )}
                              {!['completed', 'cancelled', 'no_show'].includes(row.status) && (
                                <Button size="small" color="error" onClick={() => setCancelling(row)}>
                                  Cancel
                                </Button>
                              )}
                            </Stack>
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

      <ConfirmDialog
        booking={confirming}
        tables={tables}
        onClose={() => setConfirming(null)}
        onConfirmed={() => {
          setConfirming(null);
          load();
        }}
      />

      <CancelDialog
        booking={cancelling}
        onClose={() => setCancelling(null)}
        onCancelled={() => {
          setCancelling(null);
          load();
        }}
      />
    </>
  );
}

function ConfirmDialog({
  booking,
  tables,
  onClose,
  onConfirmed,
}: {
  booking: TableBooking | null;
  tables: FoodTable[];
  onClose: () => void;
  onConfirmed: () => void;
}) {
  const [selected, setSelected] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (booking) setSelected([]);
    setError('');
  }, [booking]);

  const confirm = async () => {
    if (!booking) return;
    if (selected.length === 0) {
      setError('Assign at least one table');
      return;
    }
    try {
      setSaving(true);
      setError('');
      await confirmTableBooking(booking.booking_code, selected);
      onConfirmed();
    } catch (err: any) {
      setError(err.message || 'Could not confirm the booking');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={Boolean(booking)} onClose={saving ? undefined : onClose} maxWidth="xs" fullWidth>
      <DialogTitle>Confirm booking {booking?.booking_code}</DialogTitle>
      <DialogContent dividers>
        <Stack spacing={2}>
          {error && <Alert severity="error">{error}</Alert>}
          <Typography variant="body2" color="text.secondary">
            Party of {booking?.party_size} on {booking ? new Date(booking.booking_date).toLocaleDateString() : ''} at {booking?.booking_time}
          </Typography>
          <FormControl fullWidth>
            <InputLabel>Assign table(s)</InputLabel>
            <Select
              multiple
              label="Assign table(s)"
              value={selected}
              onChange={(e) => setSelected(typeof e.target.value === 'string' ? e.target.value.split(',') : e.target.value)}
              renderValue={(value) => (value as string[]).join(', ')}
            >
              {tables.map((t) => (
                <MenuItem key={t._id} value={t.table_number}>
                  {t.table_number} (seats {t.capacity}{t.zone ? `, ${t.zone}` : ''})
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={saving}>
          Cancel
        </Button>
        <Button variant="contained" onClick={confirm} disabled={saving}>
          Confirm booking
        </Button>
      </DialogActions>
    </Dialog>
  );
}

function CancelDialog({
  booking,
  onClose,
  onCancelled,
}: {
  booking: TableBooking | null;
  onClose: () => void;
  onCancelled: () => void;
}) {
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setReason('');
  }, [booking]);

  const cancel = async () => {
    if (!booking) return;
    try {
      setSaving(true);
      await cancelTableBooking(booking.booking_code, reason || undefined);
      onCancelled();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={Boolean(booking)} onClose={saving ? undefined : onClose} maxWidth="xs" fullWidth>
      <DialogTitle>Cancel booking {booking?.booking_code}</DialogTitle>
      <DialogContent dividers>
        <TextField
          label="Reason (optional)"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          fullWidth
          multiline
          minRows={2}
          sx={{ mt: 1 }}
        />
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={saving}>
          Back
        </Button>
        <Button variant="contained" color="error" onClick={cancel} disabled={saving}>
          Cancel booking
        </Button>
      </DialogActions>
    </Dialog>
  );
}
