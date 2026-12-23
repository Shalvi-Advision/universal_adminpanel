import type { ReactNode } from 'react';
import type { FoodType } from 'src/services/food';

import { Navigate } from 'react-router-dom';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Container from '@mui/material/Container';
import Typography from '@mui/material/Typography';
import CircularProgress from '@mui/material/CircularProgress';

import { FOOD_TYPE_COLOR, FOOD_TYPE_LABEL } from 'src/services/food';
import { useBusinessType } from 'src/contexts/business-type-context';

// ----------------------------------------------------------------------

/** Indian food-labelling mark: green dot for veg, red triangle for non-veg. */
export function FoodTypeMark({ type, size = 16 }: { type: FoodType; size?: number }) {
  const color = FOOD_TYPE_COLOR[type] ?? FOOD_TYPE_COLOR.veg;
  return (
    <Box
      title={FOOD_TYPE_LABEL[type]}
      sx={{
        width: size,
        height: size,
        flexShrink: 0,
        border: `1.5px solid ${color}`,
        borderRadius: '4px',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {type === 'non_veg' ? (
        <Box
          sx={{
            width: 0,
            height: 0,
            borderLeft: `${size * 0.25}px solid transparent`,
            borderRight: `${size * 0.25}px solid transparent`,
            borderBottom: `${size * 0.45}px solid ${color}`,
          }}
        />
      ) : (
        <Box sx={{ width: size * 0.5, height: size * 0.5, borderRadius: '50%', bgcolor: color }} />
      )}
    </Box>
  );
}

/**
 * Food pages work only for food/hybrid clients. For a grocery client it says
 * so instead of calling the food API (which would 403).
 */
export function FoodOnly({ children }: { children: ReactNode }) {
  const { businessType, hasFood } = useBusinessType();

  if (businessType === null) {
    return (
      <Box sx={{ py: 10, display: 'flex', justifyContent: 'center' }}>
        <CircularProgress />
      </Box>
    );
  }

  if (!hasFood) {
    return (
      <Container maxWidth="sm" sx={{ py: 8 }}>
        <Card sx={{ p: 4, textAlign: 'center' }}>
          <Typography variant="h6" sx={{ mb: 1 }}>
            Food is not enabled for this client
          </Typography>
          <Typography variant="body2" color="text.secondary">
            The Food section is available for restaurant (food) clients. Use Ecommerce for this client.
          </Typography>
        </Card>
      </Container>
    );
  }

  return <>{children}</>;
}

/**
 * Ecommerce pages for a food-only client send you to the Food section; for
 * every other client they render exactly as before.
 */
export function RetailOnly({ children }: { children: ReactNode }) {
  const { businessType } = useBusinessType();
  if (businessType === 'food') return <Navigate to="/food/menu-items" replace />;
  return <>{children}</>;
}

export function Thumb({ src, alt, size = 48 }: { src?: string; alt: string; size?: number }) {
  return (
    <Box
      sx={{
        width: size,
        height: size,
        flexShrink: 0,
        borderRadius: 1.5,
        overflow: 'hidden',
        bgcolor: 'background.neutral',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: 'text.disabled',
        fontSize: size * 0.4,
        fontWeight: 700,
      }}
    >
      {src ? (
        <Box component="img" src={src} alt={alt} loading="lazy" sx={{ width: 1, height: 1, objectFit: 'cover' }} />
      ) : (
        alt.charAt(0).toUpperCase()
      )}
    </Box>
  );
}
