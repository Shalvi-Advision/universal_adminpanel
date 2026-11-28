import type { FirstOrderTrackingRow } from 'src/services/reports';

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
import { getFirstOrderTrackingReport } from 'src/services/reports';

import { Iconify } from 'src/components/iconify';

export default function Page() {
  const [from, setFrom] = useState(daysAgoIso(30));
  const [to, setTo] = useState(todayIso());
  const [storeCode, setStoreCode] = useState('');
  const [rows, setRows] = useState<FirstOrderTrackingRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchReport = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const response = await getFirstOrderTrackingReport({
        from,
        to,
        store_code: storeCode || undefined,
      });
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
    const header = ['Mobile', 'Customer Name', 'First Order Date', 'First Order Amount', 'Store'];
    const csv = buildCsv(
      header,
      rows.map((row) => [
        row.mobile_no,
        row.customer_name,
        row.first_order_date,
        row.first_order_amount,
        row.store_code,
      ])
    );
    downloadCsv(csv, `first_order_tracking_${from}_to_${to}.csv`);
  };

  return (
    <>
      <title>{`First Order Tracking - ${CONFIG.appName}`}</title>
      <Container maxWidth="xl" sx={{ py: 4 }}>
        <Stack spacing={3}>
          <Typography variant="h4">First Order Tracking</Typography>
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
                    <TableCell>Mobile</TableCell>
                    <TableCell>Customer Name</TableCell>
                    <TableCell>First Order Date</TableCell>
                    <TableCell align="right">First Order Amount</TableCell>
                    <TableCell>Store</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {loading ? (
                    <TableRow>
                      <TableCell colSpan={5} align="center" sx={{ py: 8 }}>
                        <CircularProgress />
                      </TableCell>
                    </TableRow>
                  ) : rows.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} align="center" sx={{ py: 8 }}>
                        <Typography variant="body2" color="text.secondary">
                          No first orders in this range
                        </Typography>
                      </TableCell>
                    </TableRow>
                  ) : (
                    rows.map((row) => (
                      <TableRow key={row.mobile_no}>
                        <TableCell>{row.mobile_no}</TableCell>
                        <TableCell>{row.customer_name}</TableCell>
                        <TableCell>{row.first_order_date}</TableCell>
                        <TableCell align="right">{row.first_order_amount}</TableCell>
                        <TableCell>{row.store_code}</TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </TableContainer>
            {!loading && (
              <Box sx={{ p: 1.5 }}>
                <Typography variant="caption" color="text.secondary">
                  {rows.length} customer{rows.length === 1 ? '' : 's'}
                </Typography>
              </Box>
            )}
          </Card>
        </Stack>
      </Container>
    </>
  );
}
