import type { OrderDetailsRow } from 'src/services/reports';

import { useState, useEffect, useCallback } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Alert from '@mui/material/Alert';
import Table from '@mui/material/Table';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import TableRow from '@mui/material/TableRow';
import Container from '@mui/material/Container';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import TableContainer from '@mui/material/TableContainer';
import CircularProgress from '@mui/material/CircularProgress';

import { buildCsv, downloadCsv } from 'src/utils/csv';
import { todayIso, daysAgoIso } from 'src/utils/date-range';

import { CONFIG } from 'src/config-global';
import { getOrderDetailsReport } from 'src/services/reports';

import { Iconify } from 'src/components/iconify';

// Mandatory columns per doc/admin_reports_section_plan.md §5 report 8 (Sr
// No. through Payment Status), plus the 5 recommended extras after.
const CSV_HEADER = [
  'Sr No',
  'Order No.',
  'Order Date',
  'Store',
  'Customer',
  'Address',
  'Mobile Number',
  'Delivery Date',
  'Order Amt',
  'TXN_ID',
  'Razorpay OrderID',
  'Order Status',
  'Payment Status',
  'Payment Mode',
  'Fulfillment Type',
  'Total Items',
  'Total Quantity',
  'Cancel Reason',
  'Actual Delivery Date',
];

export default function Page() {
  const [from, setFrom] = useState(daysAgoIso(30));
  const [to, setTo] = useState(todayIso());
  const [storeCode, setStoreCode] = useState('');
  const [orderStatus, setOrderStatus] = useState('');
  const [rows, setRows] = useState<OrderDetailsRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchReport = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const response = await getOrderDetailsReport({
        from,
        to,
        store_code: storeCode || undefined,
        order_status: orderStatus || undefined,
      });
      if (response.success) setRows(response.data);
    } catch (err: any) {
      setError(err.message || 'Failed to load the report');
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [from, to, storeCode, orderStatus]);

  useEffect(() => {
    fetchReport();
  }, [fetchReport]);

  const handleDownloadCsv = () => {
    const csv = buildCsv(
      CSV_HEADER,
      rows.map((row, idx) => [
        idx + 1,
        row.order_number,
        row.order_placed_at,
        `${row.store_name} (${row.store_code})`,
        row.customer_name,
        row.address,
        row.mobile_no,
        row.delivery_date,
        row.order_amount,
        row.txn_id,
        row.razorpay_order_id,
        row.order_status,
        row.payment_status,
        row.payment_mode,
        row.fulfillment_type,
        row.total_items,
        row.total_quantity,
        row.cancel_reason,
        row.actual_delivery_date,
      ])
    );
    downloadCsv(csv, `order_details_${from}_to_${to}.csv`);
  };

  return (
    <>
      <title>{`Order Details - ${CONFIG.appName}`}</title>
      <Container maxWidth="xl" sx={{ py: 4 }}>
        <Stack spacing={3}>
          <Typography variant="h4">Order Details</Typography>
          {error && (
            <Alert severity="error" onClose={() => setError('')}>
              {error}
            </Alert>
          )}
          <Card>
            <Stack
              direction={{ xs: 'column', sm: 'row' }}
              spacing={2}
              alignItems={{ xs: 'stretch', sm: 'center' }}
              justifyContent="space-between"
              sx={{ p: 2, flexWrap: 'wrap' }}
            >
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} flexWrap="wrap" useFlexGap>
                <TextField
                  label="From"
                  type="date"
                  value={from}
                  onChange={(e) => setFrom(e.target.value)}
                  InputLabelProps={{ shrink: true }}
                  sx={{ minWidth: 180 }}
                />
                <TextField
                  label="To"
                  type="date"
                  value={to}
                  onChange={(e) => setTo(e.target.value)}
                  InputLabelProps={{ shrink: true }}
                  sx={{ minWidth: 180 }}
                />
                <TextField
                  label="Store Code (optional)"
                  value={storeCode}
                  onChange={(e) => setStoreCode(e.target.value)}
                  sx={{ minWidth: 160 }}
                />
                <TextField
                  label="Order Status (optional)"
                  value={orderStatus}
                  onChange={(e) => setOrderStatus(e.target.value)}
                  sx={{ minWidth: 160 }}
                />
              </Stack>
              <Button
                variant="contained"
                startIcon={<Iconify icon={'solar:download-bold-duotone' as any} />}
                onClick={handleDownloadCsv}
                disabled={loading || rows.length === 0}
              >
                Download CSV
              </Button>
            </Stack>
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    {CSV_HEADER.map((label) => (
                      <TableCell key={label}>{label}</TableCell>
                    ))}
                  </TableRow>
                </TableHead>
                <TableBody>
                  {loading ? (
                    <TableRow>
                      <TableCell colSpan={CSV_HEADER.length} align="center" sx={{ py: 8 }}>
                        <CircularProgress />
                      </TableCell>
                    </TableRow>
                  ) : rows.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={CSV_HEADER.length} align="center" sx={{ py: 8 }}>
                        <Typography variant="body2" color="text.secondary">
                          No orders in this range
                        </Typography>
                      </TableCell>
                    </TableRow>
                  ) : (
                    rows.map((row, idx) => (
                      <TableRow key={row.order_number}>
                        <TableCell>{idx + 1}</TableCell>
                        <TableCell>{row.order_number}</TableCell>
                        <TableCell>{row.order_placed_at}</TableCell>
                        <TableCell>
                          {row.store_name} ({row.store_code})
                        </TableCell>
                        <TableCell>{row.customer_name}</TableCell>
                        <TableCell>{row.address || '—'}</TableCell>
                        <TableCell>{row.mobile_no}</TableCell>
                        <TableCell>{row.delivery_date}</TableCell>
                        <TableCell>{row.order_amount}</TableCell>
                        <TableCell>{row.txn_id || '—'}</TableCell>
                        <TableCell>{row.razorpay_order_id || '—'}</TableCell>
                        <TableCell>{row.order_status}</TableCell>
                        <TableCell>{row.payment_status}</TableCell>
                        <TableCell>{row.payment_mode}</TableCell>
                        <TableCell>{row.fulfillment_type}</TableCell>
                        <TableCell>{row.total_items}</TableCell>
                        <TableCell>{row.total_quantity}</TableCell>
                        <TableCell>{row.cancel_reason || '—'}</TableCell>
                        <TableCell>{row.actual_delivery_date || '—'}</TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </TableContainer>
            {!loading && (
              <Box sx={{ p: 1.5 }}>
                <Typography variant="caption" color="text.secondary">
                  {rows.length} order{rows.length === 1 ? '' : 's'}
                </Typography>
              </Box>
            )}
          </Card>
        </Stack>
      </Container>
    </>
  );
}
