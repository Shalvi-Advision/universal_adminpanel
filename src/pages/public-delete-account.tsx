import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';

import Box from '@mui/material/Box';
import Avatar from '@mui/material/Avatar';
import Container from '@mui/material/Container';
import Typography from '@mui/material/Typography';
import CircularProgress from '@mui/material/CircularProgress';

// ----------------------------------------------------------------------

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5008';

type DeleteAccountPageData = {
  project: { project_code: string; app_name: string; logo_url: string };
  contact_email: string;
  contact_phone: string;
};

// Public, unauthenticated page — required by Google Play's Data Safety
// "account deletion" policy: a URL that works without the app installed or
// a login. Actual deletion only happens via the authenticated
// DELETE /api/auth/account endpoint from inside the app (see
// lib/data/services/auth_service.dart) — this page just explains how, plus
// a contact fallback for anyone who can't get into the app. Deliberately a
// plain fetch rather than apiClient, same reasoning as public-promo-page.
export default function PublicDeleteAccountPage() {
  const { projectCode } = useParams<{ projectCode: string }>();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<DeleteAccountPageData | null>(null);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const res = await fetch(`${API_BASE_URL}/api/public/delete-account/${projectCode}`);
        const json = await res.json();
        if (cancelled) return;
        if (!res.ok || !json.success) {
          setNotFound(true);
        } else {
          setData(json.data);
        }
      } catch {
        if (!cancelled) setNotFound(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    if (projectCode) {
      load();
    } else {
      setNotFound(true);
      setLoading(false);
    }

    return () => {
      cancelled = true;
    };
  }, [projectCode]);

  if (loading) {
    return (
      <Box sx={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <CircularProgress />
      </Box>
    );
  }

  if (notFound || !data) {
    return (
      <Box
        sx={{
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 1
        }}
      >
        <Typography variant="h4">Page not found</Typography>
        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
          This link isn&apos;t available right now.
        </Typography>
      </Box>
    );
  }

  const { project, contact_email: contactEmail, contact_phone: contactPhone } = data;
  const appName = project.app_name || 'our app';

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'background.default', py: { xs: 6, md: 10 } }}>
      <Container maxWidth="sm">
        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2, mb: 5 }}>
          {project.logo_url && (
            <Avatar src={project.logo_url} variant="rounded" sx={{ width: 72, height: 72 }} />
          )}
          <Typography variant="h4" sx={{ fontWeight: 800, textAlign: 'center' }}>
            Delete Your {appName} Account
          </Typography>
        </Box>

        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 700, mb: 1 }}>
              How to delete your account
            </Typography>
            <Typography component="ol" sx={{ pl: 2.5, m: 0, color: 'text.secondary', '& li': { mb: 0.75 } }}>
              <li>Open the {appName} app and sign in.</li>
              <li>Go to Profile / Account.</li>
              <li>Tap &quot;Delete Account&quot; and confirm.</li>
            </Typography>
          </Box>

          <Box>
            <Typography variant="h6" sx={{ fontWeight: 700, mb: 1 }}>
              What gets deleted
            </Typography>
            <Typography variant="body2" sx={{ color: 'text.secondary' }}>
              Your profile, saved addresses, favorites, and notifications are permanently
              deleted. Order history is kept on file for legal and accounting record-keeping,
              no longer linked to an active account.
            </Typography>
          </Box>

          {(contactEmail || contactPhone) && (
            <Box>
              <Typography variant="h6" sx={{ fontWeight: 700, mb: 1 }}>
                Can&apos;t access the app?
              </Typography>
              <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                Contact us to request deletion instead
                {contactEmail && (
                  <>
                    {' '}at{' '}
                    <Box component="a" href={`mailto:${contactEmail}`} sx={{ color: 'primary.main' }}>
                      {contactEmail}
                    </Box>
                  </>
                )}
                {contactPhone && (
                  <>
                    {contactEmail ? ' or call ' : ' by calling '}
                    <Box component="span" sx={{ fontWeight: 600 }}>
                      {contactPhone}
                    </Box>
                  </>
                )}
                .
              </Typography>
            </Box>
          )}
        </Box>
      </Container>
    </Box>
  );
}
