import type { OutOfStockRow } from 'src/services/reports';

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
import { getOutOfStockReport } from 'src/services/reports';

import { Iconify } from 'src/components/iconify';

export default function Page() {
  const [storeCode, setStoreCode] = useState('');
  const [search, setSearch] = useState('');
  const [rows, setRows] = useState<OutOfStockRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchReport = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const response = await getOutOfStockReport({
        store_code: storeCode || undefined,
        search: search || undefined,
      });
      if (response.success) setRows(response.data);
    } catch (err: any) {
      setError(err.message || 'Failed to load the report');
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [storeCode, search]);

  useEffect(() => {
    fetchReport();
  }, [fetchReport]);

  const handleDownloadCsv = () => {
    const header = ['P-Code', 'Product Name', 'Store Code', 'Store Name', 'Our Price', 'MRP'];
    const csv = buildCsv(
      header,
      rows.map((row) => [
        row.p_code,
        row.product_name,
        row.store_code,
        row.store_name,
        row.our_price,
        row.product_mrp,
      ])
    );
    downloadCsv(csv, `out_of_stock_products_${todayIso()}.csv`);
  };

  return (
    <>
      <title>{`Out of Stock Products - ${CONFIG.appName}`}</title>
      <Container maxWidth="xl" sx={{ py: 4 }}>
        <Stack spacing={3}>
          <Typography variant="h4">Out of Stock Products</Typography>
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
                  label="Store Code (optional)"
                  value={storeCode}
                  onChange={(e) => setStoreCode(e.target.value)}
                  sx={{ minWidth: 180 }}
                />
                <TextField
                  label="Search Product"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  sx={{ minWidth: 200 }}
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
                    <TableCell>P-Code</TableCell>
                    <TableCell>Product Name</TableCell>
                    <TableCell>Store</TableCell>
                    <TableCell align="right">Our Price</TableCell>
                    <TableCell align="right">MRP</TableCell>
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
                          No out-of-stock products found
                        </Typography>
                      </TableCell>
                    </TableRow>
                  ) : (
                    rows.map((row, idx) => (
                      <TableRow key={`${row.p_code}-${row.store_code}-${idx}`}>
                        <TableCell>{row.p_code}</TableCell>
                        <TableCell>{row.product_name}</TableCell>
                        <TableCell>
                          {row.store_name} ({row.store_code})
                        </TableCell>
                        <TableCell align="right">{row.our_price}</TableCell>
                        <TableCell align="right">{row.product_mrp}</TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </TableContainer>
            {!loading && (
              <Box sx={{ p: 1.5 }}>
                <Typography variant="caption" color="text.secondary">
                  {rows.length} product{rows.length === 1 ? '' : 's'}
                </Typography>
              </Box>
            )}
          </Card>
        </Stack>
      </Container>
    </>
  );
}
