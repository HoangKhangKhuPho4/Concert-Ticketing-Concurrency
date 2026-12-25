import { useEffect, useState } from 'react';
import {
  Box,
  Button,
  Dialog,
  DialogContent,
  DialogTitle,
  Divider,
  IconButton,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import AddIcon from '@mui/icons-material/Add';
import RemoveIcon from '@mui/icons-material/Remove';
import { formatVnd } from '../data/events';

export default function BookingModal({ event, initialTierId, open, onClose, onConfirm }) {
  const [selectedTierId, setSelectedTierId] = useState(null);
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    if (event?.tiers?.length) {
      const preferred =
        event.tiers.find((t) => t.id === initialTierId && t.available > 0) ||
        event.tiers.find((t) => t.available > 0) ||
        event.tiers[0];
      setSelectedTierId(preferred.id);
      setQuantity(1);
    }
  }, [event, initialTierId]);

  if (!event) return null;

  const selectedTier =
    event.tiers.find((t) => t.id === selectedTierId) || event.tiers[0];
  const total = selectedTier.price * quantity;

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle sx={{ pr: 6, pb: 1 }}>
        <Typography variant="caption" color="text.secondary" display="block">
          {event.categoryLabel}
        </Typography>
        <Typography variant="h6" fontWeight={800}>
          {event.title}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          {event.dateDisplay} · {event.venue}
        </Typography>
        <IconButton
          onClick={onClose}
          aria-label="Đóng"
          sx={{ position: 'absolute', right: 12, top: 12 }}
        >
          <CloseIcon />
        </IconButton>
      </DialogTitle>

      <DialogContent>
        <Stack spacing={1.25} my={1.5}>
          {event.tiers.map((tier) => {
            const soldOut = tier.available <= 0;
            const isSelected = tier.id === selectedTier.id && !soldOut;
            return (
              <Paper
                key={tier.id}
                variant="outlined"
                onClick={() => {
                  if (soldOut) return;
                  setSelectedTierId(tier.id);
                  setQuantity(1);
                }}
                sx={{
                  p: 1.75,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  cursor: soldOut ? 'not-allowed' : 'pointer',
                  opacity: soldOut ? 0.55 : 1,
                  borderWidth: 1.5,
                  borderColor: isSelected ? 'primary.main' : 'divider',
                  bgcolor: isSelected ? 'primary.light' : 'background.paper',
                }}
              >
                <Box>
                  <Typography fontWeight={700} fontSize={14.5}>
                    {tier.name}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {soldOut ? 'Đã bán hết' : `Còn lại: ${tier.available} vé`}
                  </Typography>
                </Box>
                <Typography fontWeight={700} color="primary.main">
                  {formatVnd(tier.price)}
                </Typography>
              </Paper>
            );
          })}
        </Stack>

        <Divider sx={{ my: 2 }} />

        <Stack
          direction="row"
          alignItems="center"
          justifyContent="space-between"
          flexWrap="wrap"
          gap={2}
        >
          <Box>
            <Typography variant="caption" color="text.secondary" display="block">
              Số lượng
            </Typography>
            <Stack direction="row" alignItems="center" spacing={1.25} mt={0.5}>
              <IconButton
                size="small"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 1.5 }}
              >
                <RemoveIcon fontSize="small" />
              </IconButton>
              <Typography fontWeight={700}>{quantity}</Typography>
              <IconButton
                size="small"
                onClick={() =>
                  setQuantity((q) =>
                    Math.min(Math.min(selectedTier.available, 10), q + 1)
                  )
                }
                sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 1.5 }}
              >
                <AddIcon fontSize="small" />
              </IconButton>
            </Stack>
          </Box>

          <Box sx={{ textAlign: 'right' }}>
            <Typography variant="caption" color="text.secondary" display="block">
              Tạm tính
            </Typography>
            <Typography variant="h6" fontWeight={800} color="primary.main">
              {formatVnd(total)}
            </Typography>
          </Box>

          <Button
            variant="contained"
            size="large"
            disabled={selectedTier.available < quantity}
            onClick={() => onConfirm(event, selectedTier, quantity)}
            sx={{ px: 3 }}
          >
            Giữ vé ngay
          </Button>
        </Stack>
      </DialogContent>
    </Dialog>
  );
}
