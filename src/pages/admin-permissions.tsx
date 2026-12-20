import type { Project } from 'src/services/projects';
import type { User, ProjectStore } from 'src/types/api';
import type { UserPermissions, PermissionSection } from 'src/types/permissions';

import { useState, useEffect } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Chip from '@mui/material/Chip';
import Alert from '@mui/material/Alert';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import Button from '@mui/material/Button';
import Switch from '@mui/material/Switch';
import Dialog from '@mui/material/Dialog';
import Avatar from '@mui/material/Avatar';
import Divider from '@mui/material/Divider';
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
import InputAdornment from '@mui/material/InputAdornment';
import TableContainer from '@mui/material/TableContainer';
import FormControlLabel from '@mui/material/FormControlLabel';
import CircularProgress from '@mui/material/CircularProgress';

import { CONFIG } from 'src/config-global';
import { getProjects } from 'src/services/projects';
import {
  createAdmin,
  updateAdmin,
  getAdminUsers,
  getProjectStores,
} from 'src/services/admin-permissions';

import { Iconify } from 'src/components/iconify';
import { Scrollbar } from 'src/components/scrollbar';

// ----------------------------------------------------------------------

const SECTIONS: { key: PermissionSection; label: string; actions: string[] }[] = [
  { key: 'dashboard', label: 'Dashboard', actions: ['view'] },
  // No 'delete' here on purpose: deleting, blocking and unblocking a user are
  // super-admin-only actions on the API (routes/admin/users.js) and cannot be
  // delegated, so a Delete toggle would grant nothing.
  { key: 'users', label: 'Users', actions: ['view', 'create', 'edit'] },
  { key: 'orders', label: 'Orders', actions: ['view', 'create', 'edit', 'delete'] },
  { key: 'notifications', label: 'Notifications', actions: ['view', 'create', 'edit', 'delete'] },
  { key: 'ecommerce', label: 'Ecommerce', actions: ['view', 'create', 'edit', 'delete'] },
  { key: 'outlet', label: 'Outlet', actions: ['view', 'create', 'edit', 'delete'] },
  { key: 'dynamicSection', label: 'Dynamic Section', actions: ['view', 'create', 'edit', 'delete'] },
  { key: 'offers', label: 'Offers', actions: ['view', 'create', 'edit', 'delete'] },
  { key: 'digitalCart', label: 'Digital Cart', actions: ['view', 'create', 'edit', 'delete'] },
  { key: 'reports', label: 'Reports', actions: ['view', 'create', 'edit', 'delete'] },
  { key: 'loyalty', label: 'Loyalty', actions: ['view', 'create', 'edit', 'delete'] },
  // No 'create'/'delete' here on purpose: a case is only ever flagged by the
  // webhook/reconciliation job, never created by an admin, and never deleted
  // — just resolved (restored/refunded) or dismissed, both 'edit'.
  { key: 'paymentRecovery', label: 'Payment Recovery', actions: ['view', 'edit'] },
];

const ALL_ACTIONS = ['view', 'create', 'edit', 'delete'];

// Per-report RBAC under the Reports section — see
// doc/admin_reports_section_plan.md §4.
const REPORT_ITEMS: { key: string; label: string }[] = [
  { key: 'procurement', label: 'Procurement Report' },
  { key: 'registeredCustomers', label: 'Registered Customers' },
  { key: 'firstOrderTracking', label: 'First Order Tracking' },
  { key: 'customerOrderTracking', label: 'Order Tracking — Customer-wise' },
  { key: 'cancelledOrders', label: 'Cancelled Orders' },
  { key: 'modifiedOrders', label: 'Modified Orders' },
  { key: 'repeatCustomerRate', label: 'Repeat Customer / Order Rate' },
  { key: 'outOfStockProducts', label: 'Out of Stock Products' },
  { key: 'orderDetails', label: 'Order Details' },
  { key: 'productWiseSale', label: 'Product-wise Sale' },
  { key: 'dayWiseSales', label: 'Day-wise Sales (All Stores)' },
  { key: 'monthWiseSales', label: 'Monthly Sales (Month-wise)' },
  { key: 'storeWiseSales', label: 'Store-wise Sales' },
];

function buildDefaultPermissions(): UserPermissions {
  const perms: any = {};
  for (const s of SECTIONS) {
    perms[s.key] = {};
    for (const a of s.actions) {
      perms[s.key][a] = false;
    }
    if (s.key === 'reports') {
      perms[s.key].items = { procurement: true };
    }
  }
  return perms;
}

export default function AdminPermissionsPage() {
  const [admins, setAdmins] = useState<User[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Dialog state — mode 'edit' updates an existing admin, 'create' adds one
  const [dialogOpen, setDialogOpen] = useState(false);
  const [dialogMode, setDialogMode] = useState<'edit' | 'create'>('edit');
  const [selectedAdmin, setSelectedAdmin] = useState<User | null>(null);
  const [editPermissions, setEditPermissions] = useState<UserPermissions>(buildDefaultPermissions());
  const [editProjectCodes, setEditProjectCodes] = useState<string[]>([]);
  const [newAdmin, setNewAdmin] = useState({ name: '', mobile: '', email: '' });
  const [saving, setSaving] = useState(false);

  // Password — optional on create (an admin without one just can't log in
  // yet); on edit it's an opt-in "change password" toggle so a save never
  // resets it by accident.
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [changePassword, setChangePassword] = useState(false);

  // Store restriction — only meaningful when editProjectCodes has exactly
  // one entry (see resolveStoreCodes in routes/admin/permissions.js).
  const [restrictStores, setRestrictStores] = useState(false);
  const [editStoreCodes, setEditStoreCodes] = useState<string[]>([]);
  const [projectStores, setProjectStores] = useState<ProjectStore[]>([]);
  const [loadingStores, setLoadingStores] = useState(false);

  const singleProjectCode = editProjectCodes.length === 1 ? editProjectCodes[0] : null;

  // Fetch the store list whenever the dialog settles on exactly one
  // project. Cleared (and store restriction reset) the moment that stops
  // being true, so stale stores from a previous project selection can never
  // linger into a save.
  useEffect(() => {
    let active = true;

    if (!dialogOpen || !singleProjectCode) {
      setProjectStores([]);
    } else {
      setLoadingStores(true);
      getProjectStores(singleProjectCode)
        .then((res) => {
          if (active && res.success) setProjectStores(res.data);
        })
        .catch(() => {
          if (active) setProjectStores([]);
        })
        .finally(() => {
          if (active) setLoadingStores(false);
        });
    }

    return () => {
      active = false;
    };
  }, [dialogOpen, singleProjectCode]);

  const fetchAdmins = async () => {
    try {
      setLoading(true);
      setError('');
      const [adminsRes, projectsRes] = await Promise.all([getAdminUsers(), getProjects()]);
      setAdmins(adminsRes.data as any);
      setProjects(projectsRes.data);
    } catch (err: any) {
      setError(err.message || 'Failed to load admins');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdmins();
  }, []);

  const handleOpenEdit = (admin: User) => {
    setDialogMode('edit');
    setSelectedAdmin(admin);
    // Deep copy permissions, merging with defaults for any missing keys
    const defaults = buildDefaultPermissions();
    const existing = admin.permissions || {};
    const merged: any = {};
    for (const s of SECTIONS) {
      merged[s.key] = {};
      for (const a of s.actions) {
        merged[s.key][a] = (existing as any)[s.key]?.[a] ?? (defaults as any)[s.key]?.[a] ?? false;
      }
      if (s.key === 'reports') {
        const existingItems = (existing as any).reports?.items || {};
        merged[s.key].items = {};
        for (const item of REPORT_ITEMS) {
          // procurement defaults true (not false) if unset, matching the
          // backend schema default — see models/User.js.
          merged[s.key].items[item.key] = existingItems[item.key] ?? (item.key === 'procurement');
        }
      }
    }
    setEditPermissions(merged);
    setEditProjectCodes(admin.allowed_project_codes || []);
    const storeCodes = admin.allowed_store_codes || [];
    setEditStoreCodes(storeCodes);
    setRestrictStores(storeCodes.length > 0);
    setPassword('');
    setShowPassword(false);
    setChangePassword(false);
    setDialogOpen(true);
    setSuccess('');
  };

  const handleOpenCreate = () => {
    setDialogMode('create');
    setSelectedAdmin(null);
    setEditPermissions(buildDefaultPermissions());
    setEditProjectCodes([]);
    setEditStoreCodes([]);
    setRestrictStores(false);
    setNewAdmin({ name: '', mobile: '', email: '' });
    setPassword('');
    setShowPassword(false);
    setChangePassword(false);
    setDialogOpen(true);
    setSuccess('');
  };

  // Reports-only dialog listing the individual report items — see
  // doc/admin_reports_section_plan.md §4.
  const [reportsDialogOpen, setReportsDialogOpen] = useState(false);

  const handleToggle = (section: PermissionSection, action: string) => {
    setEditPermissions((prev) => {
      const next = !(prev[section] as any)?.[action];
      const updatedSection: any = { ...prev[section], [action]: next };

      // Rule: turning the Reports section on must never leave zero reports
      // visible. If nothing is checked yet, default-check the first one —
      // still editable immediately after in the Manage Reports dialog.
      if (section === 'reports' && action === 'view' && next) {
        const items = updatedSection.items || {};
        const anyChecked = REPORT_ITEMS.some((item) => items[item.key]);
        if (!anyChecked) {
          updatedSection.items = { ...items, [REPORT_ITEMS[0].key]: true };
        }
      }

      return { ...prev, [section]: updatedSection };
    });
  };

  const handleToggleReportItem = (key: string) => {
    setEditPermissions((prev) => ({
      ...prev,
      reports: {
        ...prev.reports,
        items: {
          ...prev.reports?.items,
          [key]: !prev.reports?.items?.[key],
        },
      },
    }));
  };

  const handleSelectAll = (section: PermissionSection) => {
    const sectionConfig = SECTIONS.find((s) => s.key === section);
    if (!sectionConfig) return;
    const current = editPermissions[section] || {};
    const allEnabled = sectionConfig.actions.every((a) => (current as any)[a]);
    const updated: any = {};
    for (const a of sectionConfig.actions) {
      updated[a] = !allEnabled;
    }
    setEditPermissions((prev) => ({ ...prev, [section]: updated }));
  };

  const handleToggleProject = (code: string) => {
    setEditProjectCodes((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]
    );
    // Any project change invalidates whatever store selection was made for
    // the previous single-project state.
    setRestrictStores(false);
    setEditStoreCodes([]);
  };

  const handleToggleStore = (code: string) => {
    setEditStoreCodes((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]
    );
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      setError('');

      if (restrictStores && editStoreCodes.length === 0) {
        setError('Select at least one store, or turn off store restriction');
        return;
      }
      const allowed_store_codes = restrictStores ? editStoreCodes : [];

      const wantsPassword = dialogMode === 'create' ? password.length > 0 : changePassword;
      if (wantsPassword && password.length < 6) {
        setError('Password must be at least 6 characters');
        return;
      }

      if (dialogMode === 'create') {
        if (!newAdmin.name.trim() || !/^\d{10}$/.test(newAdmin.mobile.trim())) {
          setError('Name and a valid 10-digit mobile number are required');
          return;
        }
        if (!editProjectCodes.length) {
          setError('Assign at least one project');
          return;
        }
        await createAdmin({
          name: newAdmin.name.trim(),
          mobile: newAdmin.mobile.trim(),
          email: newAdmin.email.trim() || undefined,
          password: password || undefined,
          permissions: editPermissions,
          allowed_project_codes: editProjectCodes,
          allowed_store_codes,
        });
        setSuccess(`Admin ${newAdmin.name} created`);
      } else {
        if (!selectedAdmin?._id) return;
        if (!editProjectCodes.length) {
          setError('Assign at least one project');
          return;
        }
        await updateAdmin(selectedAdmin._id, {
          permissions: editPermissions,
          allowed_project_codes: editProjectCodes,
          allowed_store_codes,
          password: changePassword ? password : undefined,
        });
        setSuccess(`Updated ${selectedAdmin.name || selectedAdmin.mobile}`);
      }

      setDialogOpen(false);
      fetchAdmins();
    } catch (err: any) {
      setError(err.message || 'Failed to save admin');
    } finally {
      setSaving(false);
    }
  };

  const projectName = (code: string) =>
    projects.find((p) => p.project_code === code)?.client_name || code;

  return (
    <>
      <title>{`Admin Permissions | ${CONFIG.appName}`}</title>

      <Container maxWidth="lg">
        <Stack direction="row" alignItems="center" justifyContent="space-between" mb={5}>
          <Typography variant="h4">Admin Permissions</Typography>
          <Button
            variant="contained"
            startIcon={<Iconify icon="mingcute:add-line" />}
            onClick={handleOpenCreate}
          >
            New Admin
          </Button>
        </Stack>

        {error && (
          <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError('')}>
            {error}
          </Alert>
        )}
        {success && (
          <Alert severity="success" sx={{ mb: 3 }} onClose={() => setSuccess('')}>
            {success}
          </Alert>
        )}

        <Card>
          {loading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', p: 5 }}>
              <CircularProgress />
            </Box>
          ) : (
            <Scrollbar>
              <TableContainer sx={{ overflow: 'unset' }}>
                <Table sx={{ minWidth: 720 }}>
                  <TableHead>
                    <TableRow>
                      <TableCell>Admin</TableCell>
                      <TableCell>Mobile</TableCell>
                      <TableCell>Role</TableCell>
                      <TableCell>Projects</TableCell>
                      <TableCell>Stores</TableCell>
                      <TableCell>Login</TableCell>
                      <TableCell>Permissions Summary</TableCell>
                      <TableCell align="right">Actions</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {admins.map((admin) => (
                      <TableRow key={admin._id} hover>
                        <TableCell>
                          <Stack direction="row" alignItems="center" spacing={2}>
                            <Avatar sx={{ bgcolor: admin.isSuperAdmin ? 'warning.main' : 'primary.main' }}>
                              {(admin.name || 'A')[0].toUpperCase()}
                            </Avatar>
                            <Box>
                              <Typography variant="subtitle2">
                                {admin.name || 'N/A'}
                              </Typography>
                              <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                                {admin.email || 'N/A'}
                              </Typography>
                            </Box>
                          </Stack>
                        </TableCell>
                        <TableCell>{admin.mobile}</TableCell>
                        <TableCell>
                          {admin.isSuperAdmin ? (
                            <Chip label="SUPER ADMIN" color="warning" size="small" />
                          ) : (
                            <Chip label="ADMIN" color="primary" size="small" />
                          )}
                        </TableCell>
                        <TableCell>
                          <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>
                            {admin.isSuperAdmin ? (
                              <Chip label="All Projects" color="success" size="small" variant="outlined" />
                            ) : (admin.allowed_project_codes || []).length ? (
                              (admin.allowed_project_codes || []).map((code) => (
                                <Chip
                                  key={code}
                                  label={projectName(code)}
                                  size="small"
                                  variant="outlined"
                                />
                              ))
                            ) : (
                              <Chip label="No access" color="error" size="small" variant="outlined" />
                            )}
                          </Stack>
                        </TableCell>
                        <TableCell>
                          <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>
                            {admin.isSuperAdmin ? (
                              <Chip label="All stores" color="success" size="small" variant="outlined" />
                            ) : (admin.allowed_store_codes || []).length ? (
                              (admin.allowed_store_codes || []).map((code) => (
                                <Chip key={code} label={code} size="small" variant="outlined" color="secondary" />
                              ))
                            ) : (
                              <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                                All stores
                              </Typography>
                            )}
                          </Stack>
                        </TableCell>
                        <TableCell>
                          {admin.isSuperAdmin || admin.hasPassword ? (
                            <Chip label="Enabled" color="success" size="small" variant="outlined" />
                          ) : (
                            <Chip label="No password" color="error" size="small" variant="outlined" />
                          )}
                        </TableCell>
                        <TableCell>
                          <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>
                            {admin.isSuperAdmin ? (
                              <Chip label="Full Access" color="success" size="small" variant="outlined" />
                            ) : (
                              SECTIONS.filter(
                                (s) => (admin.permissions as any)?.[s.key]?.view
                              ).map((s) => (
                                <Chip
                                  key={s.key}
                                  label={s.label}
                                  size="small"
                                  variant="outlined"
                                  color="info"
                                />
                              ))
                            )}
                          </Stack>
                        </TableCell>
                        <TableCell align="right">
                          {admin.isSuperAdmin ? (
                            <Typography variant="caption" sx={{ color: 'text.disabled' }}>
                              Full access
                            </Typography>
                          ) : (
                            <IconButton onClick={() => handleOpenEdit(admin)} title="Manage Access">
                              <Iconify icon="solar:settings-bold-duotone" />
                            </IconButton>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                    {admins.length === 0 && !loading && (
                      <TableRow>
                        <TableCell colSpan={8} align="center" sx={{ py: 5 }}>
                          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                            No admin users found
                          </Typography>
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </TableContainer>
            </Scrollbar>
          )}
        </Card>

        {/* Admin Editor Dialog (create + edit) */}
        <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="md" fullWidth>
          <DialogTitle>
            {dialogMode === 'create'
              ? 'New Admin'
              : `Manage Access — ${selectedAdmin?.name || selectedAdmin?.mobile}`}
          </DialogTitle>
          <DialogContent dividers>
            {dialogMode === 'create' && (
              <>
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ mb: 3, mt: 1 }}>
                  <TextField
                    label="Name"
                    fullWidth
                    size="small"
                    value={newAdmin.name}
                    onChange={(e) => setNewAdmin((p) => ({ ...p, name: e.target.value }))}
                  />
                  <TextField
                    label="Mobile (10 digits)"
                    fullWidth
                    size="small"
                    value={newAdmin.mobile}
                    onChange={(e) => setNewAdmin((p) => ({ ...p, mobile: e.target.value }))}
                  />
                  <TextField
                    label="Email (optional)"
                    fullWidth
                    size="small"
                    value={newAdmin.email}
                    onChange={(e) => setNewAdmin((p) => ({ ...p, email: e.target.value }))}
                  />
                </Stack>
                <TextField
                  label="Password (optional)"
                  helperText="Leave blank to create the admin without one — they won't be able to log in until a super admin sets it later."
                  fullWidth
                  size="small"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  sx={{ mb: 3 }}
                  slotProps={{
                    input: {
                      endAdornment: (
                        <InputAdornment position="end">
                          <IconButton onClick={() => setShowPassword((p) => !p)} edge="end">
                            <Iconify icon={showPassword ? 'solar:eye-bold' : 'solar:eye-closed-bold'} />
                          </IconButton>
                        </InputAdornment>
                      ),
                    },
                  }}
                />
                <Divider sx={{ mb: 2 }} />
              </>
            )}

            {dialogMode === 'edit' && (
              <>
                <FormControlLabel
                  sx={{ mb: changePassword ? 1 : 3, display: 'block' }}
                  control={
                    <Switch
                      checked={changePassword}
                      onChange={(e) => {
                        setChangePassword(e.target.checked);
                        if (!e.target.checked) setPassword('');
                      }}
                    />
                  }
                  label={
                    selectedAdmin?.hasPassword
                      ? 'Change password'
                      : 'Set password (no password set — this admin cannot log in yet)'
                  }
                />
                {changePassword && (
                  <TextField
                    label="New password"
                    fullWidth
                    size="small"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    sx={{ mb: 3 }}
                    slotProps={{
                      input: {
                        endAdornment: (
                          <InputAdornment position="end">
                            <IconButton onClick={() => setShowPassword((p) => !p)} edge="end">
                              <Iconify icon={showPassword ? 'solar:eye-bold' : 'solar:eye-closed-bold'} />
                            </IconButton>
                          </InputAdornment>
                        ),
                      },
                    }}
                  />
                )}
                <Divider sx={{ mb: 2 }} />
              </>
            )}

            <Typography variant="subtitle2" sx={{ mb: 1 }}>
              Assigned Projects
            </Typography>
            <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mb: 1.5 }}>
              The admin can only see and manage data of the selected clients. With a single
              project assigned, the panel locks to that client (no switcher).
            </Typography>
            <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mb: 3 }}>
              {projects.map((project) => {
                const checked = editProjectCodes.includes(project.project_code);
                return (
                  <Chip
                    key={project.project_code}
                    label={`${project.client_name} (${project.project_code})`}
                    color={checked ? 'primary' : 'default'}
                    variant={checked ? 'filled' : 'outlined'}
                    onClick={() => handleToggleProject(project.project_code)}
                    icon={checked ? <Iconify icon="eva:checkmark-fill" /> : undefined}
                  />
                );
              })}
            </Stack>

            <Typography variant="subtitle2" sx={{ mb: 1 }}>
              Store Access
            </Typography>
            {singleProjectCode ? (
              <>
                <FormControlLabel
                  sx={{ mb: 1, display: 'block' }}
                  control={
                    <Switch
                      checked={restrictStores}
                      onChange={(e) => {
                        setRestrictStores(e.target.checked);
                        if (!e.target.checked) setEditStoreCodes([]);
                      }}
                    />
                  }
                  label={restrictStores ? 'Restricted to specific stores' : 'All stores in this project'}
                />
                {restrictStores &&
                  (loadingStores ? (
                    <Box sx={{ display: 'flex', py: 1 }}>
                      <CircularProgress size={20} />
                    </Box>
                  ) : (
                    <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mb: 3 }}>
                      {projectStores.map((store) => {
                        const checked = editStoreCodes.includes(store.store_code);
                        return (
                          <Chip
                            key={store.store_code}
                            label={`${store.store_name} (${store.store_code})`}
                            color={checked ? 'secondary' : 'default'}
                            variant={checked ? 'filled' : 'outlined'}
                            onClick={() => handleToggleStore(store.store_code)}
                            icon={checked ? <Iconify icon="eva:checkmark-fill" /> : undefined}
                          />
                        );
                      })}
                      {projectStores.length === 0 && (
                        <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                          No stores found for this project
                        </Typography>
                      )}
                    </Stack>
                  ))}
              </>
            ) : (
              <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mb: 3 }}>
                {editProjectCodes.length === 0
                  ? 'Assign a project above to optionally restrict this admin to specific stores.'
                  : 'Store restriction is only available when exactly one project is assigned.'}
              </Typography>
            )}

            <Typography variant="subtitle2" sx={{ mb: 1 }}>
              Section Permissions
            </Typography>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell sx={{ fontWeight: 'bold' }}>Section</TableCell>
                  {ALL_ACTIONS.map((action) => (
                    <TableCell key={action} align="center" sx={{ fontWeight: 'bold', textTransform: 'capitalize' }}>
                      {action}
                    </TableCell>
                  ))}
                  <TableCell align="center" sx={{ fontWeight: 'bold' }}>All</TableCell>
                  <TableCell align="center" sx={{ fontWeight: 'bold' }}>Reports</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {SECTIONS.map((section) => (
                  <TableRow key={section.key}>
                    <TableCell>
                      <Typography variant="body2" fontWeight="medium">
                        {section.label}
                      </Typography>
                    </TableCell>
                    {ALL_ACTIONS.map((action) => (
                      <TableCell key={action} align="center">
                        {section.actions.includes(action) ? (
                          <Switch
                            size="small"
                            checked={(editPermissions[section.key] as any)?.[action] ?? false}
                            onChange={() => handleToggle(section.key, action)}
                          />
                        ) : (
                          <Typography variant="caption" sx={{ color: 'text.disabled' }}>
                            —
                          </Typography>
                        )}
                      </TableCell>
                    ))}
                    <TableCell align="center">
                      <Switch
                        size="small"
                        checked={section.actions.every(
                          (a) => (editPermissions[section.key] as any)?.[a]
                        )}
                        onChange={() => handleSelectAll(section.key)}
                        color="primary"
                      />
                    </TableCell>
                    <TableCell align="center">
                      {section.key === 'reports' ? (
                        <IconButton
                          size="small"
                          onClick={() => setReportsDialogOpen(true)}
                          disabled={!editPermissions.reports?.view}
                          title="Manage individual reports"
                        >
                          <Iconify icon={'solar:list-check-bold-duotone' as any} />
                        </IconButton>
                      ) : (
                        <Typography variant="caption" sx={{ color: 'text.disabled' }}>
                          —
                        </Typography>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button variant="contained" onClick={handleSave} disabled={saving}>
              {saving ? 'Saving...' : dialogMode === 'create' ? 'Create Admin' : 'Save Changes'}
            </Button>
          </DialogActions>
        </Dialog>

        {/* Manage Reports dialog — per-report visibility under the Reports
            section. Edits the same editPermissions.reports.items object the
            main dialog's Save button already sends; no separate API call. */}
        <Dialog open={reportsDialogOpen} onClose={() => setReportsDialogOpen(false)} maxWidth="xs" fullWidth>
          <DialogTitle>Manage Reports</DialogTitle>
          <DialogContent dividers>
            <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mb: 2 }}>
              Choose which individual reports this admin can see. Only takes effect while the
              Reports section&apos;s View switch is on.
            </Typography>
            <Stack spacing={0.5}>
              {REPORT_ITEMS.map((item) => (
                <FormControlLabel
                  key={item.key}
                  control={
                    <Switch
                      size="small"
                      checked={editPermissions.reports?.items?.[item.key] ?? false}
                      onChange={() => handleToggleReportItem(item.key)}
                    />
                  }
                  label={item.label}
                />
              ))}
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button variant="contained" onClick={() => setReportsDialogOpen(false)}>
              Done
            </Button>
          </DialogActions>
        </Dialog>
      </Container>
    </>
  );
}
