import type { ActivityLog } from 'src/types/activity-log';

import { useState, useEffect, useCallback } from 'react';

import Card from '@mui/material/Card';
import Chip from '@mui/material/Chip';
import Alert from '@mui/material/Alert';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import MenuItem from '@mui/material/MenuItem';
import TableRow from '@mui/material/TableRow';
import TextField from '@mui/material/TextField';
import Container from '@mui/material/Container';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import Typography from '@mui/material/Typography';
import Pagination from '@mui/material/Pagination';
import TableContainer from '@mui/material/TableContainer';
import CircularProgress from '@mui/material/CircularProgress';

import { CONFIG } from 'src/config-global';
import { getActivityLogs } from 'src/services/activity-logs';

import { Scrollbar } from 'src/components/scrollbar';

// ----------------------------------------------------------------------

const METHODS = ['POST', 'PUT', 'PATCH', 'DELETE'];

const formatDateTime = (iso: string) =>
  new Date(iso).toLocaleString('en-IN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

const statusColor = (status: number): 'success' | 'warning' | 'error' | 'default' => {
  if (status >= 200 && status < 300) return 'success';
  if (status >= 400 && status < 500) return 'warning';
  if (status >= 500) return 'error';
  return 'default';
};

export default function Page() {
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState('');
  const [method, setMethod] = useState('');

  const fetchLogs = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const res = await getActivityLogs({
        page,
        limit: 30,
        search: search || undefined,
        method: method || undefined,
      });
      if (res.success) {
        setLogs(res.data);
        setTotalPages(res.pagination.totalPages || 1);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to load activity logs');
    } finally {
      setLoading(false);
    }
  }, [page, search, method]);

  useEffect(() => { fetchLogs(); }, [fetchLogs]);

  const adminLabel = (log: ActivityLog) => log.admin?.name || log.admin?.mobile || 'Unknown';

  return (
    <>
      <title>{`Activity Logs - ${CONFIG.appName}`}</title>
      <Container maxWidth="xl" sx={{ py: 4 }}>
        <Stack spacing={3}>
          <Typography variant="h4">Activity Logs</Typography>
          <Typography variant="body2" color="text.secondary">
            Every create/update/delete action taken by any admin across every project — super admin only.
          </Typography>

          {error && <Alert severity="error" onClose={() => setError('')}>{error}</Alert>}

          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <TextField
              label="Search by admin name or mobile"
              size="small"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              sx={{ minWidth: 280 }}
            />
            <TextField
              select
              label="Method"
              size="small"
              value={method}
              onChange={(e) => { setMethod(e.target.value); setPage(1); }}
              sx={{ minWidth: 160 }}
            >
              <MenuItem value="">All methods</MenuItem>
              {METHODS.map((m) => (
                <MenuItem key={m} value={m}>{m}</MenuItem>
              ))}
            </TextField>
          </Stack>

          <Card>
            <Scrollbar>
              <TableContainer>
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableCell>When</TableCell>
                      <TableCell>Admin</TableCell>
                      <TableCell>Project</TableCell>
                      <TableCell>Action</TableCell>
                      <TableCell>Status</TableCell>
                      <TableCell>IP</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {loading ? (
                      <TableRow><TableCell colSpan={6} align="center" sx={{ py: 8 }}><CircularProgress /></TableCell></TableRow>
                    ) : logs.length === 0 ? (
                      <TableRow><TableCell colSpan={6} align="center" sx={{ py: 8 }}>
                        <Typography variant="body2" color="text.secondary">No activity logged yet</Typography>
                      </TableCell></TableRow>
                    ) : (
                      logs.map((log) => (
                        <TableRow key={log._id} hover>
                          <TableCell>{formatDateTime(log.createdAt)}</TableCell>
                          <TableCell>
                            <Stack spacing={0}>
                              <Typography variant="body2">{adminLabel(log)}</Typography>
                              {log.admin?.isSuperAdmin && (
                                <Chip size="small" variant="outlined" color="primary" label="Super admin" sx={{ width: 'fit-content', mt: 0.5 }} />
                              )}
                            </Stack>
                          </TableCell>
                          <TableCell>{log.project_code || '—'}</TableCell>
                          <TableCell>
                            <Chip size="small" variant="outlined" label={`${log.method} ${log.path}`} />
                          </TableCell>
                          <TableCell>
                            <Chip size="small" color={statusColor(log.statusCode)} label={log.statusCode} />
                          </TableCell>
                          <TableCell>{log.ip || '—'}</TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </TableContainer>
            </Scrollbar>
          </Card>

          {totalPages > 1 && (
            <Stack alignItems="center">
              <Pagination count={totalPages} page={page} onChange={(_, p) => setPage(p)} color="primary" />
            </Stack>
          )}
        </Stack>
      </Container>
    </>
  );
}
