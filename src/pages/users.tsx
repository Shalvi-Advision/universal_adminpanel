import type { User } from 'src/types/api';

import { useState, useEffect, useCallback } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Chip from '@mui/material/Chip';
import Badge from '@mui/material/Badge';
import Alert from '@mui/material/Alert';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import Avatar from '@mui/material/Avatar';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import Tooltip from '@mui/material/Tooltip';
import TableRow from '@mui/material/TableRow';
import TextField from '@mui/material/TextField';
import Container from '@mui/material/Container';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import TableContainer from '@mui/material/TableContainer';
import TablePagination from '@mui/material/TablePagination';
import CircularProgress from '@mui/material/CircularProgress';

import { CONFIG } from 'src/config-global';
import { getUserData } from 'src/services/auth';
import { usePermissions } from 'src/contexts/permissions-context';
import { blockUser, deleteUser, getAllUsers, unblockUser, changeUserRole } from 'src/services/users';

import { Iconify } from 'src/components/iconify';
import { Scrollbar } from 'src/components/scrollbar';

import { UserDetailDialog } from 'src/sections/users/user-detail-dialog';

// ----------------------------------------------------------------------

export default function Page() {
  const { isSuperAdmin } = usePermissions();
  // Destructive actions are never offered against the signed-in account
  // itself - the API refuses them anyway, so hiding them avoids a dead button.
  const currentUserId = getUserData()?.id;

  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>('');
  const [success, setSuccess] = useState<string>('');

  // Pagination - the list routinely runs into the thousands, so the API's
  // own page/limit must be used rather than fetching one large page.
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(20);
  const [totalCount, setTotalCount] = useState(0);
  const [search, setSearch] = useState('');

  // Role change dialog
  const [roleDialogOpen, setRoleDialogOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [changingRole, setChangingRole] = useState(false);

  // Customer drill-down dialog
  const [detailDialogOpen, setDetailDialogOpen] = useState(false);
  const [detailUserId, setDetailUserId] = useState<string | null>(null);

  // Block / unblock dialog (super admin only)
  const [blockDialogOpen, setBlockDialogOpen] = useState(false);
  const [blockReason, setBlockReason] = useState('');
  const [blocking, setBlocking] = useState(false);

  // Delete dialog (super admin only)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const fetchUsers = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const response = await getAllUsers({
        page: page + 1,
        limit: rowsPerPage,
        search: search || undefined,
      });
      if (response.success) {
        setUsers(response.data);
        setTotalCount(response.pagination.total);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to load users');
    } finally {
      setLoading(false);
    }
  }, [page, rowsPerPage, search]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const handleChangePage = (_event: unknown, newPage: number) => {
    setPage(newPage);
  };

  const handleChangeRowsPerPage = (event: React.ChangeEvent<HTMLInputElement>) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  const handleSearchChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setSearch(event.target.value);
    setPage(0);
  };

  const handleOpenRoleDialog = (user: User) => {
    setSelectedUser(user);
    setRoleDialogOpen(true);
  };

  const handleOpenDetail = (user: User) => {
    const id = user._id || user.id;
    if (!id) return;
    setDetailUserId(id);
    setDetailDialogOpen(true);
  };

  const handleOpenBlockDialog = (user: User) => {
    setSelectedUser(user);
    setBlockReason('');
    setBlockDialogOpen(true);
  };

  const handleOpenDeleteDialog = (user: User) => {
    setSelectedUser(user);
    setDeleteDialogOpen(true);
  };

  const handleToggleBlock = async () => {
    const id = selectedUser?._id || selectedUser?.id;
    if (!id) return;
    const wasBlocked = !!selectedUser?.isBlocked;
    const label = selectedUser?.name || selectedUser?.mobile || 'User';

    try {
      setBlocking(true);
      setError('');
      if (wasBlocked) {
        await unblockUser(id);
      } else {
        await blockUser(id, blockReason.trim() || undefined);
      }
      setSuccess(`${label} has been ${wasBlocked ? 'unblocked' : 'blocked'}`);
      setBlockDialogOpen(false);
      fetchUsers();
    } catch (err: any) {
      setError(err.message || `Failed to ${wasBlocked ? 'unblock' : 'block'} user`);
    } finally {
      setBlocking(false);
    }
  };

  const handleDeleteUser = async () => {
    const id = selectedUser?._id || selectedUser?.id;
    if (!id) return;
    const label = selectedUser?.name || selectedUser?.mobile || 'User';

    try {
      setDeleting(true);
      setError('');
      await deleteUser(id);
      setSuccess(`${label} has been deleted`);
      setDeleteDialogOpen(false);
      fetchUsers();
    } catch (err: any) {
      setError(err.message || 'Failed to delete user');
    } finally {
      setDeleting(false);
    }
  };

  const handleChangeRole = async () => {
    if (!selectedUser?._id) return;
    const newRole = selectedUser.role === 'admin' ? 'user' : 'admin';

    try {
      setChangingRole(true);
      setError('');
      await changeUserRole(selectedUser._id, newRole);
      setSuccess(`${selectedUser.name || selectedUser.mobile} role changed to ${newRole.toUpperCase()}`);
      setRoleDialogOpen(false);
      fetchUsers();
    } catch (err: any) {
      setError(err.message || 'Failed to change role');
    } finally {
      setChangingRole(false);
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const formatRelativeTime = (dateString?: string) => {
    if (!dateString) return '-';
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return formatDate(dateString);
  };

  return (
    <>
      <title>{`Users - ${CONFIG.appName}`}</title>

      <Container maxWidth="lg" sx={{ py: 4 }}>
        <Stack spacing={3}>
          <Typography variant="h4">Users</Typography>

          <TextField
            placeholder="Search by name, mobile, or email"
            value={search}
            onChange={handleSearchChange}
            size="small"
            sx={{ maxWidth: 360 }}
          />

          {error && (
            <Alert severity="error" onClose={() => setError('')}>
              {error}
            </Alert>
          )}
          {success && (
            <Alert severity="success" onClose={() => setSuccess('')}>
              {success}
            </Alert>
          )}

          <Card>
            <Scrollbar>
              <TableContainer>
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableCell>Name</TableCell>
                      <TableCell>Mobile</TableCell>
                      <TableCell>Role</TableCell>
                      <TableCell>Verified</TableCell>
                      <TableCell align="center">Push</TableCell>
                      <TableCell>Platform</TableCell>
                      <TableCell>Last Active</TableCell>
                      <TableCell align="center">Notifications</TableCell>
                      <TableCell>Created At</TableCell>
                      <TableCell align="right">Actions</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {loading ? (
                      <TableRow>
                        <TableCell colSpan={10} align="center" sx={{ py: 8 }}>
                          <CircularProgress />
                        </TableCell>
                      </TableRow>
                    ) : users.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={10} align="center" sx={{ py: 8 }}>
                          <Typography variant="body2" color="text.secondary">
                            No users found
                          </Typography>
                        </TableCell>
                      </TableRow>
                    ) : (
                      users.map((user) => (
                        <TableRow key={user._id || user.id}>
                          <TableCell>
                            <Stack direction="row" alignItems="center" spacing={1.5}>
                              <Avatar alt={user.name || 'User'}>
                                {user.name ? user.name.charAt(0).toUpperCase() : 'U'}
                              </Avatar>
                              <Box>
                                <Typography variant="subtitle2">{user.name || 'N/A'}</Typography>
                                <Typography variant="body2" color="text.secondary">
                                  {user.email || 'N/A'}
                                </Typography>
                              </Box>
                            </Stack>
                          </TableCell>
                          <TableCell>{user.mobile || 'N/A'}</TableCell>
                          <TableCell>
                            <Chip
                              label={user.role ? user.role.toUpperCase() : 'USER'}
                              color={user.role === 'admin' ? 'primary' : 'default'}
                              size="small"
                            />
                          </TableCell>
                          <TableCell>
                            {user.isBlocked ? (
                              <Tooltip title={user.blockedReason || 'Blocked - cannot sign in'}>
                                <Chip label="Blocked" color="error" size="small" />
                              </Tooltip>
                            ) : (
                              <Chip
                                variant="outlined"
                                label={user.isVerified ? 'Verified' : 'Pending'}
                                color={user.isVerified ? 'success' : 'warning'}
                                size="small"
                              />
                            )}
                          </TableCell>
                          <TableCell align="center">
                            <Tooltip title={user.pushEnabled ? 'Push notifications enabled' : 'Push notifications not enabled'}>
                              <Chip
                                label={user.pushEnabled ? '\u2713' : '\u2717'}
                                color={user.pushEnabled ? 'success' : 'default'}
                                size="small"
                                sx={{ minWidth: 32 }}
                              />
                            </Tooltip>
                          </TableCell>
                          <TableCell>
                            {user.platform ? (
                              <Chip
                                label={user.platform}
                                variant="outlined"
                                size="small"
                                color={user.platform === 'web' ? 'info' : user.platform === 'android' ? 'success' : 'warning'}
                              />
                            ) : (
                              <Typography variant="body2" color="text.secondary">-</Typography>
                            )}
                          </TableCell>
                          <TableCell>
                            <Tooltip title={user.lastActiveAt || 'Never active'}>
                              <Typography variant="body2" color={user.lastActiveAt ? 'text.primary' : 'text.secondary'}>
                                {formatRelativeTime(user.lastActiveAt)}
                              </Typography>
                            </Tooltip>
                          </TableCell>
                          <TableCell align="center">
                            <Tooltip title={`Total: ${user.notificationCount || 0}, Unread: ${user.unreadNotificationCount || 0}`}>
                              <Badge badgeContent={user.unreadNotificationCount || 0} color="error" max={99}>
                                <Chip
                                  label={user.notificationCount || 0}
                                  variant="outlined"
                                  size="small"
                                />
                              </Badge>
                            </Tooltip>
                          </TableCell>
                          <TableCell>
                            {user.createdAt ? formatDate(user.createdAt) : '-'}
                          </TableCell>
                          <TableCell align="right">
                            <Stack direction="row" justifyContent="flex-end" spacing={0.5}>
                              <Tooltip title="View customer details">
                                <IconButton size="small" onClick={() => handleOpenDetail(user)}>
                                  <Iconify icon={'solar:eye-bold-duotone' as any} width={20} />
                                </IconButton>
                              </Tooltip>
                              {isSuperAdmin && (
                                <Tooltip title={user.role === 'admin' ? 'Demote to User' : 'Promote to Admin'}>
                                  <IconButton
                                    size="small"
                                    onClick={() => handleOpenRoleDialog(user)}
                                    color={user.role === 'admin' ? 'warning' : 'primary'}
                                  >
                                    <Iconify
                                      icon={user.role === 'admin'
                                        ? ('solar:shield-minus-bold-duotone' as any)
                                        : ('solar:shield-plus-bold-duotone' as any)}
                                      width={20}
                                    />
                                  </IconButton>
                                </Tooltip>
                              )}
                              {/* Blocking and deleting are super-admin-only, and
                                  never offered on a super admin or on yourself. */}
                              {isSuperAdmin &&
                                !user.isSuperAdmin &&
                                (user._id || user.id) !== currentUserId && (
                                  <>
                                    <Tooltip title={user.isBlocked ? 'Unblock user' : 'Block user'}>
                                      <IconButton
                                        size="small"
                                        onClick={() => handleOpenBlockDialog(user)}
                                        color={user.isBlocked ? 'success' : 'warning'}
                                      >
                                        <Iconify
                                          icon={user.isBlocked
                                            ? ('solar:lock-unlocked-bold-duotone' as any)
                                            : ('solar:lock-bold-duotone' as any)}
                                          width={20}
                                        />
                                      </IconButton>
                                    </Tooltip>
                                    <Tooltip title="Delete user">
                                      <IconButton
                                        size="small"
                                        onClick={() => handleOpenDeleteDialog(user)}
                                        color="error"
                                      >
                                        <Iconify icon={'solar:trash-bin-trash-bold-duotone' as any} width={20} />
                                      </IconButton>
                                    </Tooltip>
                                  </>
                                )}
                            </Stack>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </TableContainer>
            </Scrollbar>
            <TablePagination
              component="div"
              count={totalCount}
              page={page}
              onPageChange={handleChangePage}
              rowsPerPage={rowsPerPage}
              onRowsPerPageChange={handleChangeRowsPerPage}
              rowsPerPageOptions={[20, 50, 100]}
            />
          </Card>
        </Stack>

        {/* Role Change Confirmation Dialog */}
        <Dialog open={roleDialogOpen} onClose={() => setRoleDialogOpen(false)} maxWidth="xs" fullWidth>
          <DialogTitle>
            {selectedUser?.role === 'admin' ? 'Demote to User' : 'Promote to Admin'}
          </DialogTitle>
          <DialogContent>
            <Stack spacing={2} sx={{ pt: 1 }}>
              <Stack direction="row" alignItems="center" spacing={2}>
                <Avatar sx={{ bgcolor: selectedUser?.role === 'admin' ? 'primary.main' : 'grey.400' }}>
                  {(selectedUser?.name || 'U')[0].toUpperCase()}
                </Avatar>
                <Box>
                  <Typography variant="subtitle1">{selectedUser?.name || 'N/A'}</Typography>
                  <Typography variant="body2" color="text.secondary">{selectedUser?.mobile}</Typography>
                </Box>
              </Stack>

              <Stack direction="row" alignItems="center" spacing={1} sx={{ mt: 1 }}>
                <Chip
                  label={selectedUser?.role?.toUpperCase() || 'USER'}
                  color={selectedUser?.role === 'admin' ? 'primary' : 'default'}
                  size="small"
                />
                <Iconify icon={'solar:arrow-right-bold' as any} width={16} sx={{ color: 'text.secondary' }} />
                <Chip
                  label={selectedUser?.role === 'admin' ? 'USER' : 'ADMIN'}
                  color={selectedUser?.role === 'admin' ? 'default' : 'primary'}
                  size="small"
                />
              </Stack>

              {selectedUser?.role !== 'admin' && (
                <Alert severity="info" sx={{ mt: 1 }}>
                  After promoting to admin, go to <strong>Admin Permissions</strong> to configure their access.
                </Alert>
              )}
              {selectedUser?.role === 'admin' && (
                <Alert severity="warning" sx={{ mt: 1 }}>
                  This will remove all admin access and permissions for this user.
                </Alert>
              )}
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setRoleDialogOpen(false)}>Cancel</Button>
            <Button
              variant="contained"
              color={selectedUser?.role === 'admin' ? 'warning' : 'primary'}
              onClick={handleChangeRole}
              disabled={changingRole}
            >
              {changingRole ? 'Changing...' : selectedUser?.role === 'admin' ? 'Demote to User' : 'Promote to Admin'}
            </Button>
          </DialogActions>
        </Dialog>

        {/* Block / Unblock Confirmation (super admin only) */}
        <Dialog open={blockDialogOpen} onClose={() => setBlockDialogOpen(false)} maxWidth="xs" fullWidth>
          <DialogTitle>{selectedUser?.isBlocked ? 'Unblock User' : 'Block User'}</DialogTitle>
          <DialogContent>
            <Stack spacing={2} sx={{ pt: 1 }}>
              <Stack direction="row" alignItems="center" spacing={2}>
                <Avatar sx={{ bgcolor: selectedUser?.isBlocked ? 'error.main' : 'grey.400' }}>
                  {(selectedUser?.name || 'U')[0].toUpperCase()}
                </Avatar>
                <Box>
                  <Typography variant="subtitle1">{selectedUser?.name || 'N/A'}</Typography>
                  <Typography variant="body2" color="text.secondary">{selectedUser?.mobile}</Typography>
                </Box>
              </Stack>

              {selectedUser?.isBlocked ? (
                <>
                  {selectedUser?.blockedReason && (
                    <Typography variant="body2" color="text.secondary">
                      Blocked reason: {selectedUser.blockedReason}
                    </Typography>
                  )}
                  <Alert severity="info">
                    This user will be able to sign in and use the app again.
                  </Alert>
                </>
              ) : (
                <>
                  <TextField
                    label="Reason (optional)"
                    placeholder="Why is this account being blocked?"
                    value={blockReason}
                    onChange={(e) => setBlockReason(e.target.value)}
                    fullWidth
                    multiline
                    rows={2}
                  />
                  <Alert severity="warning">
                    The user will be signed out of every device and cannot sign in until
                    unblocked. Their orders and data are kept.
                  </Alert>
                </>
              )}
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setBlockDialogOpen(false)}>Cancel</Button>
            <Button
              variant="contained"
              color={selectedUser?.isBlocked ? 'success' : 'warning'}
              onClick={handleToggleBlock}
              disabled={blocking}
            >
              {blocking
                ? selectedUser?.isBlocked
                  ? 'Unblocking...'
                  : 'Blocking...'
                : selectedUser?.isBlocked
                  ? 'Unblock User'
                  : 'Block User'}
            </Button>
          </DialogActions>
        </Dialog>

        {/* Delete Confirmation (super admin only) */}
        <Dialog open={deleteDialogOpen} onClose={() => setDeleteDialogOpen(false)} maxWidth="xs" fullWidth>
          <DialogTitle>Delete User</DialogTitle>
          <DialogContent>
            <Stack spacing={2} sx={{ pt: 1 }}>
              <Stack direction="row" alignItems="center" spacing={2}>
                <Avatar sx={{ bgcolor: 'error.main' }}>
                  {(selectedUser?.name || 'U')[0].toUpperCase()}
                </Avatar>
                <Box>
                  <Typography variant="subtitle1">{selectedUser?.name || 'N/A'}</Typography>
                  <Typography variant="body2" color="text.secondary">{selectedUser?.mobile}</Typography>
                </Box>
              </Stack>

              <Alert severity="error">
                This permanently deletes the account and cannot be undone. Users with
                active orders cannot be deleted - block them instead.
              </Alert>
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setDeleteDialogOpen(false)}>Cancel</Button>
            <Button variant="contained" color="error" onClick={handleDeleteUser} disabled={deleting}>
              {deleting ? 'Deleting...' : 'Delete User'}
            </Button>
          </DialogActions>
        </Dialog>

        {/* Customer Drill-Down Dialog */}
        <UserDetailDialog
          open={detailDialogOpen}
          userId={detailUserId}
          onClose={() => setDetailDialogOpen(false)}
        />
      </Container>
    </>
  );
}
