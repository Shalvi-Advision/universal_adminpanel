import type { SelectChangeEvent } from '@mui/material/Select';
import type { BanquetBooking, BanquetBookingStatus } from 'src/services/food-bookings';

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
  formatRupees,
  getBanquetBookings,
  quoteBanquetBooking,
  cancelBanquetBooking,
  confirmBanquetBooking,
  completeBanquetBooking,
  updateBanquetBookingNotes,
  BANQUET_BOOKING_STATUS_LABEL,
} from 'src/services/food-bookings';

import { Label } from 'src/components/label';
import { Scrollbar } from 'src/components/scrollbar';
import { PermissionButton } from 'src/components/permission-button/permission-button';

import { FoodOnly } from './components/food-common';

// ----------------------------------------------------------------------

const STATUS_COLOR: Record<BanquetBookingStatus, 'default' | 'warning' | 'info' | 'success' | 'error'> = {
  enquiry: 'default',
  quoted: 'warning',
  advance_pending: 'warning',
  confirmed: 'info',
  completed: 'success',
  cancelled: 'error',
};

export default function Page() {
  return (
    <FoodOnly>
      <BanquetBookingsView />
    </FoodOnly>
  );
}

function BanquetBookingsView() {
  const { storeCode, storeCodes } = useStoreCode();
  const [rows, setRows] = useState<BanquetBooking[]>([]);
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [quoting, setQuoting] = useState<BanquetBooking | null>(null);
  const [cancelling, setCancelling] = useState<BanquetBooking | null>(null);
  const [editingNotes, setEditingNotes] = useState<BanquetBooking | null>(null);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      setRows((await getBanquetBookings({ store_code: storeCode ?? undefined, status: status || undefined, limit: 200 })).data);
    } catch (err: any) {
      setError(err.message || 'Failed to load banquet bookings');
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
      <title>{`Banquet Bookings - ${CONFIG.appName}`}</title>

      <Container maxWidth="xl">
        <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 3 }} flexWrap="wrap" gap={2}>
          <Box>
            <Typography variant="h4">Banquet Bookings</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
              {outlet ? `Event enquiries at ${outlet.store_code} · ${outlet.store_name}` : 'Event enquiries across every outlet'}
            </Typography>
          </Box>
          <FormControl size="small" sx={{ minWidth: 180 }}>
            <InputLabel>Status</InputLabel>
            <Select label="Status" value={status} onChange={(e: SelectChangeEvent) => setStatus(e.target.value)}>
              <MenuItem value="">All</MenuItem>
              {Object.entries(BANQUET_BOOKING_STATUS_LABEL).map(([value, label]) => (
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
              <Table sx={{ minWidth: 1000 }}>
                <TableHead>
                  <TableRow>
                    <TableCell>Booking</TableCell>
                    <TableCell>Customer</TableCell>
                    <TableCell>Event</TableCell>
                    <TableCell align="center">Guests</TableCell>
                    <TableCell align="right">Quoted / Advance</TableCell>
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
                        No enquiries yet
                      </TableCell>
                    </TableRow>
                  ) : (
                    rows.map((row) => (
                      <TableRow key={row._id} hover>
                        <TableCell>
                          <Typography variant="subtitle2">{row.booking_code}</Typography>
                          <Typography variant="caption" color="text.secondary">
                            {row.store_code} · {row.hall_id}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2">{row.customer_info?.name || '—'}</Typography>
                          <Typography variant="caption" color="text.secondary">
                            {row.mobile_no}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2">{row.event_type || '—'}</Typography>
                          <Typography variant="caption" color="text.secondary">
                            {new Date(row.event_date).toLocaleDateString()} · {row.slot}
                          </Typography>
                        </TableCell>
                        <TableCell align="center">{row.guest_count}</TableCell>
                        <TableCell align="right">
                          {formatRupees(row.quoted_amount)} / {formatRupees(row.advance_amount)}
                          {row.advance_paid_amount > 0 && (
                            <Typography variant="caption" color="success.main" display="block">
                              Paid {formatRupees(row.advance_paid_amount)}
                            </Typography>
                          )}
                        </TableCell>
                        <TableCell align="center">
                          <Label color={STATUS_COLOR[row.status]} variant="soft">
                            {BANQUET_BOOKING_STATUS_LABEL[row.status]}
                          </Label>
                        </TableCell>
                        <TableCell align="right">
                          <PermissionButton section="food" action="edit">
                            <Stack direction="row" spacing={0.5} justifyContent="flex-end" flexWrap="wrap">
                              {['enquiry', 'quoted'].includes(row.status) && (
                                <Button size="small" variant="outlined" onClick={() => setQuoting(row)}>
                                  {row.status === 'enquiry' ? 'Quote' : 'Re-quote'}
                                </Button>
                              )}
                              {['advance_pending', 'quoted'].includes(row.status) && (
                                <Button
                                  size="small"
                                  variant="outlined"
                                  color="success"
                                  onClick={() => act(() => confirmBanquetBooking(row.booking_code, row.advance_amount))}
                                >
                                  Mark advance paid
                                </Button>
                              )}
                              {row.status === 'confirmed' && (
                                <Button size="small" variant="outlined" color="success" onClick={() => act(() => completeBanquetBooking(row.booking_code))}>
                                  Complete
                                </Button>
                              )}
                              <Button size="small" onClick={() => setEditingNotes(row)}>
                                Notes
                              </Button>
                              {!['completed', 'cancelled'].includes(row.status) && (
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

      <QuoteDialog
        booking={quoting}
        onClose={() => setQuoting(null)}
        onSaved={() => {
          setQuoting(null);
          load();
        }}
      />

      <NotesDialog
        booking={editingNotes}
        onClose={() => setEditingNotes(null)}
        onSaved={() => {
          setEditingNotes(null);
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

function QuoteDialog({
  booking,
  onClose,
  onSaved,
}: {
  booking: BanquetBooking | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [quotedAmount, setQuotedAmount] = useState('');
  const [advanceAmount, setAdvanceAmount] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setError('');
    setQuotedAmount(booking?.quoted_amount != null ? String(booking.quoted_amount) : '');
    setAdvanceAmount(booking?.advance_amount != null ? String(booking.advance_amount) : '');
    setNotes(booking?.admin_notes ?? '');
  }, [booking]);

  const save = async () => {
    if (!booking) return;
    const quoted = Number(quotedAmount);
    const advance = Number(advanceAmount);
    if (!quoted || quoted <= 0) {
      setError('Quoted amount is required');
      return;
    }
    if (!Number.isFinite(advance) || advance < 0 || advance > quoted) {
      setError('Advance amount must be between 0 and the quoted amount');
      return;
    }
    try {
      setSaving(true);
      setError('');
      await quoteBanquetBooking(booking.booking_code, { quoted_amount: quoted, advance_amount: advance, admin_notes: notes });
      onSaved();
    } catch (err: any) {
      setError(err.message || 'Could not save the quote');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={Boolean(booking)} onClose={saving ? undefined : onClose} maxWidth="xs" fullWidth>
      <DialogTitle>Quote booking {booking?.booking_code}</DialogTitle>
      <DialogContent dividers>
        <Stack spacing={2}>
          {error && <Alert severity="error">{error}</Alert>}
          <Typography variant="body2" color="text.secondary">
            {booking?.event_type} for {booking?.guest_count} guests on {booking ? new Date(booking.event_date).toLocaleDateString() : ''}
          </Typography>
          <TextField label="Quoted amount" type="number" value={quotedAmount} onChange={(e) => setQuotedAmount(e.target.value)} fullWidth />
          <TextField label="Advance required" type="number" value={advanceAmount} onChange={(e) => setAdvanceAmount(e.target.value)} fullWidth />
          <TextField label="Notes (internal)" value={notes} onChange={(e) => setNotes(e.target.value)} fullWidth multiline minRows={2} />
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={saving}>
          Cancel
        </Button>
        <Button variant="contained" onClick={save} disabled={saving}>
          Send quote
        </Button>
      </DialogActions>
    </Dialog>
  );
}

function NotesDialog({
  booking,
  onClose,
  onSaved,
}: {
  booking: BanquetBooking | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setNotes(booking?.admin_notes ?? '');
  }, [booking]);

  const save = async () => {
    if (!booking) return;
    try {
      setSaving(true);
      await updateBanquetBookingNotes(booking.booking_code, notes);
      onSaved();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={Boolean(booking)} onClose={saving ? undefined : onClose} maxWidth="xs" fullWidth>
      <DialogTitle>Notes for {booking?.booking_code}</DialogTitle>
      <DialogContent dividers>
        <TextField
          label="Internal notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          fullWidth
          multiline
          minRows={3}
          sx={{ mt: 1 }}
        />
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={saving}>
          Cancel
        </Button>
        <Button variant="contained" onClick={save} disabled={saving}>
          Save notes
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
  booking: BanquetBooking | null;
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
      await cancelBanquetBooking(booking.booking_code, reason || undefined);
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
