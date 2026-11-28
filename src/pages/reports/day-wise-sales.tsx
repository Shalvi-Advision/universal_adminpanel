import type { DayWiseSalesRow } from 'src/services/reports';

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

import { todayIso } from 'src/utils/date-range';
import { buildCsv, downloadCsv } from 'src/utils/csv';

import { CONFIG } from 'src/config-global';
import { getDayWiseSalesReport } from 'src/services/reports';

import { Iconify } from 'src/components/iconify';

export default function Page() {
  const [monthValue, setMonthValue] = useState(todayIso().slice(0, 7)); // "YYYY-MM"
  const [storeCode, setStoreCode] = useState('');
  const [rows, setRows] = useState<DayWiseSalesRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [year, month] = monthValue.split('-');

  const fetchReport = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const response = await getDayWiseSalesReport({ month, year, store_code: storeCode || undefined });
      if (response.success) setRows(response.data);
    } catch (err: any) {
      setError(err.message || 'Failed to load the report');
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [month, year, storeCode]);

  useEffect(() => {
    fetchReport();
  }, [fetchReport]);

  const handleDownloadCsv = () => {
    const header = ['Date', 'Store Code', 'Order Count', 'Total Sales'];
    const csv = buildCsv(
      header,
      rows.map((row) => [row.date, row.store_code, row.order_count, row.total_sales])
    );
    downloadCsv(csv, `day_wise_sales_${monthValue}.csv`);
  };

  return (
    <>
      <title>{`Day-wise Sales - ${CONFIG.appName}`}</title>
      <Container maxWidth="xl" sx={{ py: 4 }}>
        <Stack spacing={3}>
          <Box>
            <Typography variant="h4">Day-wise Sales — All Stores</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
              One row per date per store for the selected month.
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
                  label="Month"
                  type="month"
                  value={monthValue}
                  onChange={(e) => setMonthValue(e.target.value)}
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
                    <TableCell>Date</TableCell>
                    <TableCell>Store Code</TableCell>
                    <TableCell align="right">Order Count</TableCell>
                    <TableCell align="right">Total Sales</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {loading ? (
                    <TableRow>
                      <TableCell colSpan={4} align="center" sx={{ py: 8 }}>
                        <CircularProgress />
                      </TableCell>
                    </TableRow>
                  ) : rows.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={4} align="center" sx={{ py: 8 }}>
                        <Typography variant="body2" color="text.secondary">
                          No sales in this month
                        </Typography>
                      </TableCell>
                    </TableRow>
                  ) : (
                    rows.map((row, idx) => (
                      <TableRow key={`${row.date}-${row.store_code}-${idx}`}>
                        <TableCell>{row.date}</TableCell>
                        <TableCell>{row.store_code}</TableCell>
                        <TableCell align="right">{row.order_count}</TableCell>
                        <TableCell align="right">{row.total_sales}</TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </TableContainer>
            {!loading && (
              <Box sx={{ p: 1.5 }}>
                <Typography variant="caption" color="text.secondary">
                  {rows.length} row{rows.length === 1 ? '' : 's'}
                </Typography>
              </Box>
            )}
          </Card>
        </Stack>
      </Container>
    </>
  );
}
