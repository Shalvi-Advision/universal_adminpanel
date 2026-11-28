import type { RepeatCustomerRow } from 'src/services/reports';

import { useMemo, useState, useEffect, useCallback } from 'react';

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
import { getRepeatCustomerRateReport } from 'src/services/reports';

import { Iconify } from 'src/components/iconify';

export default function Page() {
  const [from, setFrom] = useState(daysAgoIso(30));
  const [to, setTo] = useState(todayIso());
  const [rows, setRows] = useState<RepeatCustomerRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchReport = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const response = await getRepeatCustomerRateReport({ from, to });
      if (response.success) setRows(response.data);
    } catch (err: any) {
      setError(err.message || 'Failed to load the report');
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [from, to]);

  useEffect(() => {
    fetchReport();
  }, [fetchReport]);

  // Computed client-side from the same rows — not sent by the backend, and
  // not part of the CSV, which stays one row per customer.
  const summary = useMemo(() => {
    const total = rows.length;
    const repeat = rows.filter((r) => r.is_repeat).length;
    const rate = total > 0 ? ((repeat / total) * 100).toFixed(1) : '0.0';
    return { total, repeat, rate };
  }, [rows]);

  const handleDownloadCsv = () => {
    const header = ['Mobile', 'Order Count', 'Total Spend', 'First Order', 'Last Order', 'Repeat Customer'];
    const csv = buildCsv(
      header,
      rows.map((row) => [
        row.mobile_no,
        row.order_count,
        row.total_spend,
        row.first_order_date,
        row.last_order_date,
        row.is_repeat,
      ])
    );
    downloadCsv(csv, `repeat_customer_rate_${from}_to_${to}.csv`);
  };

  return (
    <>
      <title>{`Repeat Customer / Order Rate - ${CONFIG.appName}`}</title>
      <Container maxWidth="xl" sx={{ py: 4 }}>
        <Stack spacing={3}>
          <Typography variant="h4">Repeat Customer / Order Rate</Typography>
          {error && (
            <Alert severity="error" onClose={() => setError('')}>
              {error}
            </Alert>
          )}
          {!loading && (
            <Stack direction="row" spacing={2}>
              <Chip label={`${summary.total} customers`} variant="outlined" />
              <Chip label={`${summary.repeat} repeat`} color="info" variant="outlined" />
              <Chip label={`${summary.rate}% repeat rate`} color="primary" />
            </Stack>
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
                    <TableCell align="right">Order Count</TableCell>
                    <TableCell align="right">Total Spend</TableCell>
                    <TableCell>First Order</TableCell>
                    <TableCell>Last Order</TableCell>
                    <TableCell>Repeat</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {loading ? (
                    <TableRow>
                      <TableCell colSpan={6} align="center" sx={{ py: 8 }}>
                        <CircularProgress />
                      </TableCell>
                    </TableRow>
                  ) : rows.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} align="center" sx={{ py: 8 }}>
                        <Typography variant="body2" color="text.secondary">
                          No orders in this range
                        </Typography>
                      </TableCell>
                    </TableRow>
                  ) : (
                    rows.map((row) => (
                      <TableRow key={row.mobile_no}>
                        <TableCell>{row.mobile_no}</TableCell>
                        <TableCell align="right">{row.order_count}</TableCell>
                        <TableCell align="right">{row.total_spend}</TableCell>
                        <TableCell>{row.first_order_date}</TableCell>
                        <TableCell>{row.last_order_date}</TableCell>
                        <TableCell>
                          {row.is_repeat ? (
                            <Chip label="Repeat" color="info" size="small" />
                          ) : (
                            <Chip label="One-time" size="small" variant="outlined" />
                          )}
                        </TableCell>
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
