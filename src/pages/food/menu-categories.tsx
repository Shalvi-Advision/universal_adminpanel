import type { MenuCategory } from 'src/services/food';

import { useState, useEffect, useCallback } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Alert from '@mui/material/Alert';
import Table from '@mui/material/Table';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import Switch from '@mui/material/Switch';
import TableRow from '@mui/material/TableRow';
import Container from '@mui/material/Container';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TextField from '@mui/material/TextField';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import TableContainer from '@mui/material/TableContainer';
import FormControlLabel from '@mui/material/FormControlLabel';
import CircularProgress from '@mui/material/CircularProgress';

import { CONFIG } from 'src/config-global';
import {
  getMenuCategories,
  createMenuCategory,
  deleteMenuCategory,
  updateMenuCategory,
} from 'src/services/food';

import { Iconify } from 'src/components/iconify';
import { Scrollbar } from 'src/components/scrollbar';
import { ImageUpload } from 'src/components/image-upload';
import { PermissionButton } from 'src/components/permission-button/permission-button';

import { Thumb, FoodOnly } from './components/food-common';
import { DeleteConfirmDialog } from '../dynamic/components/delete-confirm-dialog';

// ----------------------------------------------------------------------

export default function Page() {
  return (
    <FoodOnly>
      <MenuCategoriesView />
    </FoodOnly>
  );
}

function MenuCategoriesView() {
  const [rows, setRows] = useState<MenuCategory[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState<MenuCategory | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleting, setDeleting] = useState<MenuCategory | null>(null);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      setRows((await getMenuCategories()).data);
    } catch (err: any) {
      setError(err.message || 'Failed to load menu categories');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const toggleVisible = async (row: MenuCategory, visible: boolean) => {
    try {
      await updateMenuCategory(row.menu_category_id, { is_visible: visible });
      setRows((prev) => prev.map((r) => (r.menu_category_id === row.menu_category_id ? { ...r, is_visible: visible } : r)));
    } catch (err: any) {
      setError(err.message || 'Could not update the category');
    }
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    try {
      await deleteMenuCategory(deleting.menu_category_id);
      setDeleting(null);
      load();
    } catch (err: any) {
      setDeleting(null);
      setError(err.message || 'Could not delete the category');
    }
  };

  return (
    <>
      <title>{`Menu Categories - ${CONFIG.appName}`}</title>

      <Container maxWidth="xl">
        <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 3 }}>
          <Box>
            <Typography variant="h4">Menu Categories</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
              Sections of the menu, in the order customers see them (lowest sequence first).
            </Typography>
          </Box>
          <PermissionButton section="food" action="create">
            <Button
              variant="contained"
              startIcon={<Iconify icon="mingcute:add-line" />}
              onClick={() => {
                setEditing(null);
                setDialogOpen(true);
              }}
            >
              Add category
            </Button>
          </PermissionButton>
        </Stack>

        {error && (
          <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>
            {error}
          </Alert>
        )}

        <Card>
          <Scrollbar>
            <TableContainer sx={{ overflow: 'unset' }}>
              <Table sx={{ minWidth: 760 }}>
                <TableHead>
                  <TableRow>
                    <TableCell>Category</TableCell>
                    <TableCell>Description</TableCell>
                    <TableCell align="center">Items</TableCell>
                    <TableCell align="center">Sequence</TableCell>
                    <TableCell align="center">Visible</TableCell>
                    <TableCell align="right">Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {loading ? (
                    <TableRow>
                      <TableCell colSpan={6} align="center" sx={{ py: 6 }}>
                        <CircularProgress size={28} />
                      </TableCell>
                    </TableRow>
                  ) : rows.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} align="center" sx={{ py: 6, color: 'text.secondary' }}>
                        No menu categories yet
                      </TableCell>
                    </TableRow>
                  ) : (
                    rows.map((row) => (
                      <TableRow key={row.menu_category_id} hover>
                        <TableCell>
                          <Stack direction="row" spacing={1.5} alignItems="center">
                            <Thumb src={row.image_link} alt={row.name} />
                            <Box>
                              <Typography variant="subtitle2">{row.name}</Typography>
                              <Typography variant="caption" color="text.secondary">
                                {row.menu_category_id}
                              </Typography>
                            </Box>
                          </Stack>
                        </TableCell>
                        <TableCell sx={{ maxWidth: 360, color: 'text.secondary' }}>{row.description || '—'}</TableCell>
                        <TableCell align="center">{row.item_count ?? 0}</TableCell>
                        <TableCell align="center">{row.sequence}</TableCell>
                        <TableCell align="center">
                          <PermissionButton section="food" action="edit" fallback="disable">
                            <Switch
                              size="small"
                              checked={row.is_visible}
                              onChange={(e) => toggleVisible(row, e.target.checked)}
                            />
                          </PermissionButton>
                        </TableCell>
                        <TableCell align="right">
                          <PermissionButton section="food" action="edit">
                            <IconButton
                              onClick={() => {
                                setEditing(row);
                                setDialogOpen(true);
                              }}
                            >
                              <Iconify icon="solar:pen-bold" />
                            </IconButton>
                          </PermissionButton>
                          <PermissionButton section="food" action="delete">
                            <IconButton color="error" onClick={() => setDeleting(row)}>
                              <Iconify icon="solar:trash-bin-trash-bold" />
                            </IconButton>
                          </PermissionButton>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </Scrollbar>
        </Card>
      </Container>

      <CategoryDialog
        open={dialogOpen}
        category={editing}
        nextSequence={(rows.at(-1)?.sequence ?? 0) + 1}
        onClose={() => setDialogOpen(false)}
        onSaved={() => {
          setDialogOpen(false);
          load();
        }}
      />

      <DeleteConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={confirmDelete}
        title="Delete menu category"
        message={
          deleting?.item_count
            ? `"${deleting?.name}" still has ${deleting.item_count} item(s). Move or delete them first.`
            : `Delete "${deleting?.name}"? This cannot be undone.`
        }
      />
    </>
  );
}

function CategoryDialog({
  open,
  category,
  nextSequence,
  onClose,
  onSaved,
}: {
  open: boolean;
  category: MenuCategory | null;
  nextSequence: number;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [image, setImage] = useState('');
  const [sequence, setSequence] = useState('1');
  const [visible, setVisible] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    setName(category?.name ?? '');
    setDescription(category?.description ?? '');
    setImage(category?.image_link ?? '');
    setSequence(String(category?.sequence ?? nextSequence));
    setVisible(category?.is_visible ?? true);
  }, [open, category, nextSequence]);

  const save = async () => {
    if (!name.trim()) {
      setError('Name is required');
      return;
    }
    const payload = {
      name: name.trim(),
      description: description.trim(),
      image_link: image,
      sequence: Number(sequence) || 0,
      is_visible: visible,
    };
    try {
      setSaving(true);
      setError('');
      if (category) await updateMenuCategory(category.menu_category_id, payload);
      else await createMenuCategory(payload);
      onSaved();
    } catch (err: any) {
      setError(err.message || 'Could not save the category');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onClose={saving ? undefined : onClose} maxWidth="sm" fullWidth>
      <DialogTitle>{category ? `Edit ${category.name}` : 'Add menu category'}</DialogTitle>
      <DialogContent dividers>
        <Stack spacing={2}>
          {error && <Alert severity="error">{error}</Alert>}
          <TextField label="Name" value={name} onChange={(e) => setName(e.target.value)} required fullWidth />
          <TextField
            label="Description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            helperText="Shown under the section title, e.g. “Off the tawa, crisp and golden”"
            fullWidth
          />
          <Stack direction="row" spacing={2} alignItems="center">
            <TextField
              label="Sequence"
              type="number"
              value={sequence}
              onChange={(e) => setSequence(e.target.value)}
              sx={{ width: 140 }}
            />
            <FormControlLabel
              control={<Switch checked={visible} onChange={(e) => setVisible(e.target.checked)} />}
              label="Visible in the app"
            />
          </Stack>
          <ImageUpload label="Category image" value={image} onChange={setImage} folder="food" />
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={saving}>
          Cancel
        </Button>
        <Button variant="contained" onClick={save} disabled={saving}>
          {category ? 'Save changes' : 'Add category'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
