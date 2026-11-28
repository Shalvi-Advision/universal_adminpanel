import type { ModifiedOrderRow } from 'src/services/reports';

import { useState, useEffect, useCallback } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Chip from '@mui/material/Chip';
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
import { getModifiedOrdersReport } from 'src/services/reports';

import { Iconify } from 'src/components/iconify';

export default function Page() {
  const [from, setFrom] = useState(daysAgoIso(30));
  const [to, setTo] = useState(todayIso());
  const [storeCode, setStoreCode] = useState('');
  const [rows, setRows] = useState<ModifiedOrderRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchReport = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const response = await getModifiedOrdersReport({ from, to, store_code: storeCode || undefined });
      if (response.success) setRows(response.data);
    } catch (err: any) {
      setError(err.message || 'Failed to load the report');
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [from, to, storeCode]);

  useEffect(() => {
    fetchReport();
  }, [fetchReport]);

  const handleDownloadCsv = () => {
    const header = [
      'Order No.',
      'Mobile',
      'Store',
      'P-Code',
      'Product Name',
      'Original Qty',
      'Current Qty',
      'Removed',
      'Edited By',
      'Edited At',
    ];
    const csv = buildCsv(
      header,
      rows.map((row) => [
        row.order_number,
        row.mobile_no,
        row.store_code,
        row.p_code,
        row.product_name,
        row.original_quantity,
        row.quantity,
        row.removed,
        row.edited_by_name,
        row.edited_at,
      ])
    );
    downloadCsv(csv, `modified_orders_${from}_to_${to}.csv`);
  };

  return (
    <>
      <title>{`Modified Orders - ${CONFIG.appName}`}</title>
      <Container maxWidth="xl" sx={{ py: 4 }}>
        <Stack spacing={3}>
          <Box>
            <Typography variant="h4">Modified Orders</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
              One row per edited line item — an order can appear more than once if several of its
              items were changed.
            </Typography>
          </Box>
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
              sx={{ p: 2 }}
            >
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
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
                  sx={{ minWidth: 180 }}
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
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Order No.</TableCell>
                    <TableCell>Mobile</TableCell>
                    <TableCell>Store</TableCell>
                    <TableCell>Product</TableCell>
                    <TableCell align="right">Original Qty</TableCell>
                    <TableCell align="right">Current Qty</TableCell>
                    <TableCell>Removed</TableCell>
                    <TableCell>Edited By</TableCell>
                    <TableCell>Edited At</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {loading ? (
                    <TableRow>
                      <TableCell colSpan={9} align="center" sx={{ py: 8 }}>
                        <CircularProgress />
                      </TableCell>
                    </TableRow>
                  ) : rows.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={9} align="center" sx={{ py: 8 }}>
                        <Typography variant="body2" color="text.secondary">
                          No modified order items in this range
                        </Typography>
                      </TableCell>
                    </TableRow>
                  ) : (
                    rows.map((row, idx) => (
                      <TableRow key={`${row.order_number}-${row.p_code}-${idx}`}>
                        <TableCell>{row.order_number}</TableCell>
                        <TableCell>{row.mobile_no}</TableCell>
                        <TableCell>{row.store_code}</TableCell>
                        <TableCell>
                          {row.product_name} ({row.p_code})
                        </TableCell>
                        <TableCell align="right">{row.original_quantity}</TableCell>
                        <TableCell align="right">{row.quantity}</TableCell>
                        <TableCell>
                          {row.removed ? <Chip label="Removed" color="error" size="small" /> : '—'}
                        </TableCell>
                        <TableCell>{row.edited_by_name}</TableCell>
                        <TableCell>{row.edited_at}</TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </TableContainer>
            {!loading && (
              <Box sx={{ p: 1.5 }}>
                <Typography variant="caption" color="text.secondary">
                  {rows.length} edited item{rows.length === 1 ? '' : 's'}
                </Typography>
              </Box>
            )}
          </Card>
        </Stack>
      </Container>
    </>
  );
}
