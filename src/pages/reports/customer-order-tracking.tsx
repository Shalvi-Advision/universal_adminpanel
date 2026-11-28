import type { CustomerOrderRow } from 'src/services/reports';

import { useState, useCallback } from 'react';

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

import { CONFIG } from 'src/config-global';
import { getCustomerOrderTrackingReport } from 'src/services/reports';

import { Iconify } from 'src/components/iconify';

export default function Page() {
  const [mobile, setMobile] = useState('');
  const [rows, setRows] = useState<CustomerOrderRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [error, setError] = useState('');

  const fetchReport = useCallback(async () => {
    if (!/^\d{10}$/.test(mobile.trim())) {
      setError('Enter a valid 10-digit mobile number');
      return;
    }
    try {
      setLoading(true);
      setError('');
      const response = await getCustomerOrderTrackingReport({ mobile: mobile.trim() });
      if (response.success) setRows(response.data);
      setSearched(true);
    } catch (err: any) {
      setError(err.message || 'Failed to load the report');
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [mobile]);

  const handleDownloadCsv = () => {
    const header = ['Order No.', 'Order Date', 'Order Status', 'Total Amount', 'Store', 'Payment Status'];
    const csv = buildCsv(
      header,
      rows.map((row) => [
        row.order_number,
        row.order_placed_at,
        row.order_status,
        row.total_amount,
        row.store_code,
        row.payment_status,
      ])
    );
    downloadCsv(csv, `customer_order_tracking_${mobile.trim()}.csv`);
  };

  return (
    <>
      <title>{`Order Tracking — Customer-wise - ${CONFIG.appName}`}</title>
      <Container maxWidth="xl" sx={{ py: 4 }}>
        <Stack spacing={3}>
          <Typography variant="h4">Order Tracking — Customer-wise</Typography>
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
                  label="Customer Mobile"
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && fetchReport()}
                  sx={{ minWidth: 220 }}
                />
                <Button variant="outlined" onClick={fetchReport} disabled={loading}>
                  Search
                </Button>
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
                    <TableCell>Order Date</TableCell>
                    <TableCell>Order Status</TableCell>
                    <TableCell align="right">Total Amount</TableCell>
                    <TableCell>Store</TableCell>
                    <TableCell>Payment Status</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {loading ? (
                    <TableRow>
                      <TableCell colSpan={6} align="center" sx={{ py: 8 }}>
                        <CircularProgress />
                      </TableCell>
                    </TableRow>
                  ) : !searched ? (
                    <TableRow>
                      <TableCell colSpan={6} align="center" sx={{ py: 8 }}>
                        <Typography variant="body2" color="text.secondary">
                          Enter a mobile number and search
                        </Typography>
                      </TableCell>
                    </TableRow>
                  ) : rows.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} align="center" sx={{ py: 8 }}>
                        <Typography variant="body2" color="text.secondary">
                          No orders found for this customer
                        </Typography>
                      </TableCell>
                    </TableRow>
                  ) : (
                    rows.map((row) => (
                      <TableRow key={row.order_number}>
                        <TableCell>{row.order_number}</TableCell>
                        <TableCell>{row.order_placed_at}</TableCell>
                        <TableCell>
                          <Chip label={row.order_status} size="small" variant="outlined" />
                        </TableCell>
                        <TableCell align="right">{row.total_amount}</TableCell>
                        <TableCell>{row.store_code}</TableCell>
                        <TableCell>{row.payment_status}</TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </TableContainer>
            {!loading && searched && (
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
