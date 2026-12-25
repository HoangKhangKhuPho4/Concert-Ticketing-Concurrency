import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  Container,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  Grid2 as Grid,
  IconButton,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import AddIcon from '@mui/icons-material/Add';
import RemoveIcon from '@mui/icons-material/Remove';
import { formatVnd } from '../data/events';
import { useLanguage } from '../i18n/LanguageContext';

const MAX_TICKETS_PER_ORDER = 4;
const DEFAULT_ROWS = ['A', 'B', 'C', 'D', 'E', 'F'];
const DEFAULT_SOLD_SEATS = ['A1', 'A2', 'C10', 'C11', 'E6', 'E7'];
const DEFAULT_HELD_SEATS = ['B5', 'B6', 'D2', 'D3', 'F10', 'F11'];

const getSelectionMode = (tier) =>
  tier.selectionMode === 'SEATED' ? 'SEATED' : 'GA';

function createSeatRows(tier) {
  if (Array.isArray(tier.inventoryTickets)) {
    const groups = new Map();
    tier.inventoryTickets
      .filter((ticket) => ticket.seatCode)
      .forEach((ticket, index) => {
        const seatCode = ticket.seatCode;
        const match = seatCode.match(/^(.*?)(\d+)$/);
        const rowLabel = match?.[1] || 'Ghế';
        const number = match ? Number(match[2]) : index + 1;
        const status =
          ticket.status === 'AVAILABLE'
            ? 'available'
            : ticket.status === 'LOCKED' || ticket.status === 'HELD'
            ? 'held'
            : 'sold';
        const row = groups.get(rowLabel) || [];
        row.push({ id: seatCode, number, status, ticketId: ticket.ticketId });
        groups.set(rowLabel, row);
      });
    return [...groups.entries()]
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([, row]) => row.sort((left, right) => left.number - right.number));
  }

  const layout = tier.seatMap || {};
  const rowLabels = layout.rows || DEFAULT_ROWS;
  const seatsPerRow = layout.seatsPerRow || 12;
  const soldSeats = new Set(layout.soldSeatIds || DEFAULT_SOLD_SEATS);
  const heldSeats = new Set(layout.heldSeatIds || DEFAULT_HELD_SEATS);

  return rowLabels.map((rowLabel) =>
    Array.from({ length: seatsPerRow }, (_, index) => {
      const number = index + 1;
      const id = `${rowLabel}${number}`;
      const status = soldSeats.has(id)
        ? 'sold'
        : heldSeats.has(id)
        ? 'held'
        : 'available';
      return { id, number, status };
    })
  );
}

function findSingleSeatGaps(row, selectedSeatIds) {
  const selected = new Set(selectedSeatIds);
  const isOccupied = (seat) => seat.status !== 'available' || selected.has(seat.id);
  const gaps = [];

  for (let index = 1; index < row.length - 1; index += 1) {
    const seat = row[index];
    if (
      seat.status === 'available' &&
      !selected.has(seat.id) &&
      isOccupied(row[index - 1]) &&
      isOccupied(row[index + 1])
    ) {
      gaps.push(seat.id);
    }
  }

  return gaps;
}

export default function SeatSelectionPage({
  event,
  inventory,
  inventoryLoading = false,
  inventoryError = '',
  onRetryInventory,
  onBack,
  onConfirmCheckout,
}) {
  const { t } = useLanguage();
  const tiers = inventory
    ? inventory.tiers.map((tier) => {
        const displayTier = event.tiers?.find((item) => item.name === tier.name);
        const hasSeats = tier.tickets.some((ticket) => Boolean(ticket.seatCode));
        const selectionMode =
          displayTier?.selectionMode === 'SEATED' && hasSeats
            ? 'SEATED'
            : displayTier?.selectionMode === 'SEATED' && !hasSeats
            ? 'GA'
            : displayTier?.selectionMode || (hasSeats ? 'SEATED' : 'GA');
        return {
          id: tier.name,
          name: tier.name,
          subtitle: tier.subtitle || displayTier?.subtitle || '',
          price: Number(tier.price),
          available: tier.availableQuantity,
          selectionMode,
          inventoryTickets: tier.tickets,
        };
      })
    : [];
  const firstAvailableTier =
    tiers.find((tier) => Number(tier.available) > 0) || tiers[0];
  const firstSeatedTier =
    tiers.find(
      (tier) =>
        getSelectionMode(tier) === 'SEATED' && Number(tier.available) > 0
    ) || firstAvailableTier;
  const [submitting, setSubmitting] = useState(false);
  const [quantities, setQuantities] = useState({});
  const [selectedSeats, setSelectedSeats] = useState({});
  const [activeTierId, setActiveTierId] = useState(firstSeatedTier?.id ?? null);
  const [alertMessage, setAlertMessage] = useState('');
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStart = useRef(null);
  const [presaleUnlocked, setPresaleUnlocked] = useState(
    !event.presale?.enabled
  );
  const [presaleCode, setPresaleCode] = useState('');
  const [presaleError, setPresaleError] = useState('');

  const activeTier =
    tiers.find((tier) => tier.id === activeTierId) || firstSeatedTier;
  const activeTierIsSeated =
    activeTier && getSelectionMode(activeTier) === 'SEATED';
  const activeTierSeatRows = useMemo(
    () => (activeTierIsSeated ? createSeatRows(activeTier) : []),
    [activeTier, activeTierIsSeated]
  );
  const activeTierSelectedSeats = activeTier
    ? selectedSeats[activeTier.id] || []
    : [];
  const selectedItems = useMemo(
    () =>
      tiers
        .map((tier) => {
          const seatIds = selectedSeats[tier.id] || [];
          const quantity =
            getSelectionMode(tier) === 'SEATED'
              ? seatIds.length
              : quantities[tier.id] || 0;
          return {
            tier,
            quantity,
            total: tier.price * quantity,
            seatIds,
          };
        })
        .filter((item) => item.quantity > 0),
    [tiers, quantities, selectedSeats]
  );
  const totalCount = selectedItems.reduce(
    (sum, item) => sum + item.quantity,
    0
  );
  const totalAmount = selectedItems.reduce(
    (sum, item) => sum + item.total,
    0
  );
  const presaleRequired = Boolean(event.presale?.enabled);
  const isPresaleLocked = presaleRequired && !presaleUnlocked;
  const configuredPresaleCode =
    event.presale?.code || event.presaleCode || '';

  useEffect(() => {
    setQuantities({});
    setSelectedSeats({});
    setActiveTierId(firstSeatedTier?.id ?? null);
    setAlertMessage('');
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setPresaleUnlocked(!event.presale?.enabled);
    setPresaleCode('');
    setPresaleError('');
  }, [event, firstSeatedTier?.id]);

  const changeQuantity = (tier, delta) => {
    const currentQuantity = quantities[tier.id] || 0;
    const available = Math.max(0, Number(tier.available) || 0);

    if (delta > 0 && totalCount >= MAX_TICKETS_PER_ORDER) {
      setAlertMessage(t.maxTicketsSelectedError);
      return;
    }

    if (delta > 0 && currentQuantity >= available) return;

    setQuantities((current) => ({
      ...current,
      [tier.id]: Math.max(0, currentQuantity + delta),
    }));
  };

  const toggleSeat = (seat) => {
    if (!activeTier || seat.status !== 'available') return;

    const currentSeatIds = selectedSeats[activeTier.id] || [];
    if (currentSeatIds.includes(seat.id)) {
      setSelectedSeats((current) => ({
        ...current,
        [activeTier.id]: currentSeatIds.filter((id) => id !== seat.id),
      }));
      return;
    }

    if (totalCount >= MAX_TICKETS_PER_ORDER) {
      setAlertMessage(t.maxTicketsSelectedError);
      return;
    }

    const currentTierCapacity = Math.max(0, Number(activeTier.available) || 0);
    if (currentSeatIds.length >= currentTierCapacity) {
      setAlertMessage(t.noMoreSeatsAvailable);
      return;
    }

    const row = activeTierSeatRows.find((seatRow) =>
      seatRow.some((rowSeat) => rowSeat.id === seat.id)
    );
    if (!row) return;

    const existingGaps = new Set(findSingleSeatGaps(row, currentSeatIds));
    const newGaps = findSingleSeatGaps(row, [...currentSeatIds, seat.id]);
    if (newGaps.some((gapId) => !existingGaps.has(gapId))) {
      setAlertMessage(t.orphanSeatError);
      return;
    }

    setSelectedSeats((current) => ({
      ...current,
      [activeTier.id]: [...currentSeatIds, seat.id],
    }));
  };

  const changeActiveTier = (tier) => {
    setActiveTierId(tier.id);
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const handleMapPointerDown = (eventObject) => {
    if (eventObject.target.closest('button')) return;
    eventObject.currentTarget.setPointerCapture(eventObject.pointerId);
    dragStart.current = {
      pointerId: eventObject.pointerId,
      x: eventObject.clientX,
      y: eventObject.clientY,
      panX: pan.x,
      panY: pan.y,
    };
    setIsDragging(true);
  };

  const handleMapPointerMove = (eventObject) => {
    if (!dragStart.current) return;
    setPan({
      x: dragStart.current.panX + eventObject.clientX - dragStart.current.x,
      y: dragStart.current.panY + eventObject.clientY - dragStart.current.y,
    });
  };

  const handleMapPointerEnd = (eventObject) => {
    if (
      dragStart.current &&
      dragStart.current.pointerId === eventObject.pointerId
    ) {
      dragStart.current = null;
      setIsDragging(false);
    }
  };

  const handleUnlockPresale = (eventObject) => {
    eventObject.preventDefault();
    if (!configuredPresaleCode) {
      setPresaleError(t.presaleConfigurationMissing);
      return;
    }
    if (
      presaleCode.trim().toUpperCase() !==
      configuredPresaleCode.trim().toUpperCase()
    ) {
      setPresaleError(t.presaleInvalidCode);
      return;
    }
    setPresaleUnlocked(true);
    setPresaleError('');
  };

  const handleCheckout = async () => {
    if (
      selectedItems.length === 0 ||
      isPresaleLocked ||
      totalCount > MAX_TICKETS_PER_ORDER ||
      submitting
    ) {
      return;
    }

    const itemsWithTicketIds = selectedItems.map((item) => {
      const availableTickets = item.tier.inventoryTickets.filter(
        (ticket) => ticket.status === 'AVAILABLE'
      );
      const ticketIds =
        getSelectionMode(item.tier) === 'SEATED'
          ? item.seatIds.map(
              (seatCode) =>
                availableTickets.find((ticket) => ticket.seatCode === seatCode)?.ticketId
            )
          : availableTickets
              .slice(0, item.quantity)
              .map((ticket) => ticket.ticketId);
      return { ...item, ticketIds };
    });
    if (itemsWithTicketIds.some((item) => item.ticketIds.length !== item.quantity
        || item.ticketIds.some((ticketId) => ticketId == null))) {
      setAlertMessage('Tình trạng vé vừa thay đổi. Hãy tải lại kho vé và chọn lại.');
      return;
    }

    setSubmitting(true);
    try {
      await onConfirmCheckout({
      event,
      tier: itemsWithTicketIds[0].tier,
      items: itemsWithTicketIds,
      ticketIds: itemsWithTicketIds.flatMap((item) => item.ticketIds),
      tierLabel: itemsWithTicketIds
        .map(({ tier, quantity, seatIds }) => {
          const seatLabel = seatIds.length ? ` (${seatIds.join(', ')})` : '';
          return `${tier.name} x${quantity}${seatLabel}`;
        })
        .join(' · '),
      quantity: totalCount,
      total: totalAmount,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Box
      sx={{
        width: '100%',
        bgcolor: '#050505',
        color: '#f4f4f5',
        py: { xs: 2, sm: 3 },
      }}
    >
      <Container maxWidth="lg">
        <Stack
          direction="row"
          alignItems="center"
          justifyContent="space-between"
          gap={1}
          mb={{ xs: 2, sm: 3 }}
        >
          <Button
            startIcon={<ArrowBackIcon />}
            onClick={onBack}
            sx={{ color: '#2dc275', fontWeight: 700, minWidth: 96, px: 0 }}
          >
            {t.back}
          </Button>
          <Typography
            component="h1"
            fontSize={{ xs: 15, sm: 18 }}
            fontWeight={800}
            color="#2dc275"
            textAlign="center"
          >
            {t.selectTickets}
          </Typography>
          <Typography variant="caption" color="#a1a1aa" textAlign="right">
            {inventoryLoading ? 'Đang tải kho vé…' : `${MAX_TICKETS_PER_ORDER} vé tối đa/đơn`}
          </Typography>
        </Stack>

        {inventoryError && (
          <Alert
            severity="error"
            action={onRetryInventory ? <Button color="inherit" size="small" onClick={onRetryInventory}>Thử lại</Button> : null}
            sx={{ mb: 2 }}
          >
            {inventoryError}
          </Alert>
        )}
        {inventoryLoading && (
          <Alert severity="info" sx={{ mb: 2 }}>
            Đang đồng bộ hạng vé, ghế và giá từ máy chủ.
          </Alert>
        )}

        {!isPresaleLocked && (
          <>
            <Box mb={2.25}>
              <Typography fontSize={13} fontWeight={800} mb={1}>
                {t.chooseTicketTier}
              </Typography>
              <Stack
                direction="row"
                spacing={1}
                sx={{ overflowX: 'auto', pb: 0.75 }}
              >
                {tiers.map((tier) => {
                  const isActive = tier.id === activeTier?.id;
                  const quantity =
                    selectedItems.find((item) => item.tier.id === tier.id)
                      ?.quantity || 0;
                  const isSoldOut = Number(tier.available) <= 0;
                  return (
                    <Button
                      key={tier.id}
                      disabled={isSoldOut}
                      onClick={() => changeActiveTier(tier)}
                      variant={isActive ? 'contained' : 'outlined'}
                      sx={{
                        flexShrink: 0,
                        alignItems: 'flex-start',
                        flexDirection: 'column',
                        textTransform: 'none',
                        minWidth: 145,
                        px: 1.5,
                        py: 1,
                        color: isActive ? '#082b19' : '#f4f4f5',
                        borderColor: isActive ? '#2dc275' : '#52525b',
                        bgcolor: isActive ? '#2dc275' : 'transparent',
                        '&:hover': {
                          bgcolor: isActive ? '#24a863' : '#202124',
                          borderColor: '#2dc275',
                        },
                        '&.Mui-disabled': { color: '#71717a' },
                      }}
                    >
                      <Typography fontSize={12} fontWeight={800} noWrap>
                        {tier.name}
                      </Typography>
                      <Typography fontSize={10.5} sx={{ opacity: 0.8 }}>
                        {getSelectionMode(tier) === 'SEATED'
                          ? t.seatedSection
                          : t.generalAdmission}
                        {quantity > 0 ? ` · ${quantity}` : ''}
                      </Typography>
                    </Button>
                  );
                })}
              </Stack>
            </Box>

            <Grid container spacing={{ xs: 2, md: 3 }} alignItems="flex-start">
              <Grid size={{ xs: 12, md: 8 }}>
                {tiers.length === 0 || !activeTier ? (
                  <Paper sx={{ p: 3, bgcolor: '#2c2e34', color: '#d4d4d8' }}>
                    {inventoryLoading
                      ? 'Đang tải kho vé…'
                      : inventoryError || t.noTicketTiers}
                  </Paper>
                ) : (
                  <Paper
                    sx={{
                      p: { xs: 1.5, sm: 2.25 },
                      bgcolor: '#24262a',
                      color: '#f4f4f5',
                      border: '1px solid #3c3e45',
                      borderRadius: '12px',
                    }}
                  >
                    <Stack
                      direction={{ xs: 'column', sm: 'row' }}
                      justifyContent="space-between"
                      alignItems={{ xs: 'flex-start', sm: 'center' }}
                      gap={1}
                      mb={2}
                    >
                      <Box>
                        <Typography fontSize={15} fontWeight={800}>
                          {activeTier.name}
                        </Typography>
                        <Typography fontSize={12} color="#a1a1aa" mt={0.25}>
                          {activeTier.subtitle || t.ticketDetailsUnavailable}
                        </Typography>
                      </Box>
                      <Stack direction="row" spacing={1} alignItems="center">
                        <Typography fontSize={13} fontWeight={800} color="#2dc275">
                          {formatVnd(activeTier.price)}
                        </Typography>
                        <Chip
                          size="small"
                          label={`${activeTier.available} ${t.ticketsUnit}`}
                          sx={{
                            bgcolor: '#303238',
                            color: '#d4d4d8',
                            fontSize: 10,
                          }}
                        />
                      </Stack>
                    </Stack>

                    {activeTierIsSeated ? (
                      <>
                        <Stack
                          direction="row"
                          justifyContent="space-between"
                          alignItems="center"
                          mb={1}
                        >
                          <Typography fontSize={12} fontWeight={700}>
                            {t.seatMapTitle}
                          </Typography>
                          <Stack direction="row" spacing={0.5} alignItems="center">
                            <IconButton
                              aria-label={t.mapZoomOut}
                              disabled={zoom <= 0.7}
                              onPointerDown={(eventObject) => eventObject.stopPropagation()}
                              onClick={() =>
                                setZoom((current) =>
                                  Math.max(0.7, Number((current - 0.15).toFixed(2)))
                                )
                              }
                              sx={zoomControlSx}
                            >
                              <RemoveIcon fontSize="small" />
                            </IconButton>
                            <Typography
                              variant="caption"
                              color="#a1a1aa"
                              minWidth={34}
                              textAlign="center"
                            >
                              {Math.round(zoom * 100)}%
                            </Typography>
                            <IconButton
                              aria-label={t.mapZoomIn}
                              disabled={zoom >= 1.6}
                              onPointerDown={(eventObject) => eventObject.stopPropagation()}
                              onClick={() =>
                                setZoom((current) =>
                                  Math.min(1.6, Number((current + 0.15).toFixed(2)))
                                )
                              }
                              sx={zoomControlSx}
                            >
                              <AddIcon fontSize="small" />
                            </IconButton>
                          </Stack>
                        </Stack>

                        <Box
                          role="region"
                          aria-label={t.seatMapTitle}
                          onPointerDown={handleMapPointerDown}
                          onPointerMove={handleMapPointerMove}
                          onPointerUp={handleMapPointerEnd}
                          onPointerCancel={handleMapPointerEnd}
                          onPointerLeave={handleMapPointerEnd}
                          sx={{
                            height: { xs: 280, sm: 350 },
                            overflow: 'hidden',
                            position: 'relative',
                            borderRadius: '9px',
                            bgcolor: '#17181b',
                            border: '1px solid #3f4148',
                            cursor: isDragging ? 'grabbing' : 'grab',
                            touchAction: 'none',
                          }}
                        >
                          <Box
                            sx={{
                              position: 'absolute',
                              left: '50%',
                              top: '50%',
                              transform: `translate(calc(-50% + ${pan.x}px), calc(-50% + ${pan.y}px)) scale(${zoom})`,
                              transformOrigin: 'center',
                              transition: isDragging ? 'none' : 'transform 120ms ease-out',
                              width: 'max-content',
                              minWidth: '100%',
                              display: 'flex',
                              flexDirection: 'column',
                              alignItems: 'center',
                              gap: 1.25,
                              py: 2,
                            }}
                          >
                            <Box
                              sx={{
                                width: '72%',
                                minWidth: 260,
                                textAlign: 'center',
                                py: 1,
                                borderRadius: '50% 50% 9px 9px',
                                bgcolor: '#3b3e45',
                                color: '#e4e4e7',
                                fontSize: 11,
                                fontWeight: 800,
                                letterSpacing: 1,
                              }}
                            >
                              {t.mainStage}
                            </Box>
                            <Stack spacing={0.75} alignItems="center">
                              {activeTierSeatRows.map((row, rowIndex) => (
                                <Stack
                                  key={`${activeTier.id}-${rowIndex}`}
                                  direction="row"
                                  spacing={0.55}
                                  alignItems="center"
                                >
                                  <Typography
                                    variant="caption"
                                    color="#a1a1aa"
                                    width={16}
                                    textAlign="center"
                                  >
                                    {row[0]?.id.charAt(0)}
                                  </Typography>
                                  {row.map((seat) => {
                                    const isSelected =
                                      activeTierSelectedSeats.includes(seat.id);
                                    const isAvailable = seat.status === 'available';
                                    const statusLabel = isSelected
                                      ? t.seatSelected
                                      : seat.status === 'sold'
                                      ? t.seatSold
                                      : seat.status === 'held'
                                      ? t.seatHeld
                                      : t.seatAvailable;
                                    return (
                                      <Button
                                        key={seat.id}
                                        aria-label={`${seat.id}, ${statusLabel}`}
                                        aria-pressed={isSelected}
                                        disabled={!isAvailable}
                                        onPointerDown={(eventObject) =>
                                          eventObject.stopPropagation()
                                        }
                                        onClick={() => toggleSeat(seat)}
                                        sx={{
                                          minWidth: 25,
                                          width: 25,
                                          height: 25,
                                          p: 0,
                                          borderRadius: '50%',
                                          fontSize: 8,
                                          lineHeight: 1,
                                          color: isSelected ? '#fff' : '#18181b',
                                          bgcolor: isSelected
                                            ? '#2dc275'
                                            : isAvailable
                                            ? '#f4f4f5'
                                            : seat.status === 'held'
                                            ? '#777982'
                                            : '#4b4d55',
                                          '&:hover': {
                                            bgcolor: isSelected ? '#24a863' : '#bbf7d0',
                                          },
                                          '&.Mui-disabled': {
                                            color: '#a1a1aa',
                                            bgcolor:
                                              seat.status === 'held'
                                                ? '#777982'
                                                : '#4b4d55',
                                          },
                                        }}
                                      >
                                        {seat.number}
                                      </Button>
                                    );
                                  })}
                                </Stack>
                              ))}
                            </Stack>
                          </Box>
                        </Box>

                        <Stack
                          direction="row"
                          flexWrap="wrap"
                          gap={1.5}
                          alignItems="center"
                          mt={1.5}
                        >
                          <SeatLegend color="#f4f4f5" label={t.seatAvailable} />
                          <SeatLegend color="#2dc275" label={t.seatSelected} />
                          <SeatLegend color="#4b4d55" label={t.seatSold} />
                          <SeatLegend color="#777982" label={t.seatHeld} />
                        </Stack>
                        <Typography variant="caption" color="#a1a1aa" display="block" mt={1}>
                          {t.panMapHint}
                        </Typography>
                        <Typography variant="caption" color="#a1a1aa" display="block" mt={0.5}>
                          {t.selectedSeatsLabel}: {activeTierSelectedSeats.join(', ') || '—'}
                        </Typography>
                      </>
                    ) : (
                      <Stack
                        direction={{ xs: 'column', sm: 'row' }}
                        justifyContent="space-between"
                        alignItems={{ xs: 'flex-start', sm: 'center' }}
                        gap={2}
                        sx={{
                          p: 2,
                          bgcolor: '#17181b',
                          borderRadius: '9px',
                        }}
                      >
                        <Box>
                          <Typography fontSize={13} fontWeight={700}>
                            {t.generalAdmission}
                          </Typography>
                          <Typography variant="caption" color="#a1a1aa">
                            {activeTier.subtitle || t.ticketDetailsUnavailable}
                          </Typography>
                        </Box>
                        <Stack direction="row" spacing={1} alignItems="center">
                          <IconButton
                            aria-label={`${t.decreaseQuantity} ${activeTier.name}`}
                            disabled={(quantities[activeTier.id] || 0) === 0}
                            onClick={() => changeQuantity(activeTier, -1)}
                            sx={quantityControlSx}
                          >
                            <RemoveIcon fontSize="small" />
                          </IconButton>
                          <Box
                            aria-live="polite"
                            aria-label={`${quantities[activeTier.id] || 0} ${t.ticketsUnit}`}
                            sx={quantityDisplaySx}
                          >
                            {quantities[activeTier.id] || 0}
                          </Box>
                          <IconButton
                            aria-label={`${t.increaseQuantity} ${activeTier.name}`}
                            disabled={
                              (quantities[activeTier.id] || 0) >=
                              Math.max(0, Number(activeTier.available) || 0)
                            }
                            onClick={() => changeQuantity(activeTier, 1)}
                            sx={quantityControlSx}
                          >
                            <AddIcon fontSize="small" />
                          </IconButton>
                        </Stack>
                      </Stack>
                    )}
                  </Paper>
                )}
              </Grid>

              <Grid size={{ xs: 12, md: 4 }}>
                <Paper
                  sx={{
                    position: { md: 'sticky' },
                    top: { md: 24 },
                    overflow: 'hidden',
                    bgcolor: '#303238',
                    color: '#f4f4f5',
                    border: '1px solid #3c3e45',
                    borderRadius: '10px',
                  }}
                >
                  <Box sx={{ px: 1.75, py: 1.25, bgcolor: '#24262a' }}>
                    <Typography fontSize={14} fontWeight={800} lineHeight={1.4}>
                      {event.title}
                    </Typography>
                    <Typography variant="caption" color="#a1a1aa">
                      {event.dateDisplay || event.dateTitle} · {event.venueName || event.venue}
                    </Typography>
                  </Box>
                  <Box sx={{ p: 1.75 }}>
                    <Typography fontSize={13} fontWeight={800} mb={1.25}>
                      {t.ticketPrices}
                    </Typography>
                    <Stack spacing={1}>
                      {tiers.map((tier) => (
                        <Stack
                          key={tier.id}
                          direction="row"
                          justifyContent="space-between"
                          alignItems="flex-start"
                          gap={1}
                        >
                          <Typography fontSize={12.5} color="#e4e4e7">
                            {tier.name}
                          </Typography>
                          <Typography
                            fontSize={12.5}
                            fontWeight={800}
                            color="#2dc275"
                            whiteSpace="nowrap"
                          >
                            {formatVnd(tier.price)}
                          </Typography>
                        </Stack>
                      ))}
                    </Stack>

                    <Divider sx={{ my: 1.75, borderColor: '#52525b' }} />

                    <Stack direction="row" justifyContent="space-between" mb={0.75}>
                      <Typography variant="caption" color="#c4c4cc">
                        {t.selectedTickets}
                      </Typography>
                      <Typography variant="caption" fontWeight={800}>
                        {totalCount}/{MAX_TICKETS_PER_ORDER}
                      </Typography>
                    </Stack>

                    {selectedItems.length > 0 ? (
                      <Stack spacing={1} mb={1.5}>
                        {selectedItems.map(({ tier, quantity, total, seatIds }) => (
                          <Box key={tier.id}>
                            <Stack direction="row" justifyContent="space-between" gap={1}>
                              <Typography fontSize={11.5} fontWeight={700}>
                                {tier.name} × {quantity}
                              </Typography>
                              <Typography fontSize={11.5} fontWeight={700} whiteSpace="nowrap">
                                {formatVnd(total)}
                              </Typography>
                            </Stack>
                            {seatIds.length > 0 && (
                              <Typography variant="caption" color="#a1a1aa">
                                {seatIds.join(', ')}
                              </Typography>
                            )}
                          </Box>
                        ))}
                      </Stack>
                    ) : (
                      <Typography variant="caption" color="#a1a1aa" display="block" mb={1.5}>
                        {t.noSeatsSelected}
                      </Typography>
                    )}

                    <Stack
                      direction="row"
                      justifyContent="space-between"
                      alignItems="center"
                      mb={1.5}
                    >
                      <Typography fontSize={13} fontWeight={700}>
                        {t.subtotal}
                      </Typography>
                      <Typography fontSize={16} fontWeight={900} color="#2dc275">
                        {formatVnd(totalAmount)}
                      </Typography>
                    </Stack>
                    <Button
                      fullWidth
                      variant="contained"
                      disabled={
                        totalCount === 0 ||
                        submitting ||
                        isPresaleLocked
                      }
                      onClick={handleCheckout}
                      sx={{
                        py: 1.1,
                        bgcolor: '#2dc275',
                        color: '#062b18',
                        fontWeight: 800,
                        '&:hover': { bgcolor: '#24a863' },
                        '&.Mui-disabled': {
                          bgcolor: '#52525b',
                          color: '#a1a1aa',
                        },
                      }}
                    >
                      {submitting ? 'Đang giữ vé…' : t.continueCheckout}
                    </Button>
                  </Box>
                </Paper>
              </Grid>
            </Grid>
          </>
        )}

      </Container>

      <Dialog
        open={Boolean(alertMessage)}
        onClose={() => setAlertMessage('')}
        PaperProps={{
          sx: {
            bgcolor: '#282a30',
            color: '#f4f4f5',
            border: '1px solid #484a52',
            borderRadius: '12px',
            minWidth: { xs: 'calc(100% - 32px)', sm: 380 },
          },
        }}
      >
        <DialogTitle component="div" fontSize={17} fontWeight={800}>
          {t.selectionWarningTitle}
        </DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="#d4d4d8">
            {alertMessage}
          </Typography>
        </DialogContent>
        <DialogActions sx={{ px: 2.5, pb: 2 }}>
          <Button
            variant="contained"
            onClick={() => setAlertMessage('')}
            sx={{ bgcolor: '#2dc275', color: '#062b18', fontWeight: 800 }}
          >
            {t.gotIt}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog
        open={isPresaleLocked}
        onClose={() => {}}
        disableEscapeKeyDown
        PaperProps={{
          sx: {
            bgcolor: '#282a30',
            color: '#f4f4f5',
            border: '1px solid #484a52',
            borderRadius: '12px',
            width: { xs: 'calc(100% - 32px)', sm: 420 },
          },
        }}
      >
        <Box component="form" onSubmit={handleUnlockPresale}>
          <DialogTitle component="div" fontSize={18} fontWeight={800}>
            {t.presaleTitle}
          </DialogTitle>
          <DialogContent>
            <Typography variant="body2" color="#c4c4cc" mb={2}>
              {t.presaleDescription}
            </Typography>
            {!configuredPresaleCode ? (
              <Alert severity="error">{t.presaleConfigurationMissing}</Alert>
            ) : (
              <TextField
                autoFocus
                fullWidth
                size="small"
                label={t.presaleCodeLabel}
                value={presaleCode}
                onChange={(eventObject) => {
                  setPresaleCode(eventObject.target.value);
                  setPresaleError('');
                }}
                error={Boolean(presaleError)}
                helperText={presaleError}
                sx={{
                  '& .MuiInputLabel-root': { color: '#a1a1aa' },
                  '& .MuiOutlinedInput-root': {
                    color: '#fff',
                    '& fieldset': { borderColor: '#52525b' },
                  },
                }}
              />
            )}
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2.5 }}>
            <Button
              type="submit"
              variant="contained"
              disabled={!configuredPresaleCode}
              sx={{ bgcolor: '#2dc275', color: '#062b18', fontWeight: 800 }}
            >
              {t.presaleUnlock}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>
    </Box>
  );
}

function SeatLegend({ color, label }) {
  return (
    <Stack direction="row" spacing={0.6} alignItems="center">
      <Box
        sx={{
          width: 12,
          height: 12,
          borderRadius: '50%',
          bgcolor: color,
          border: color === '#f4f4f5' ? '1px solid #a1a1aa' : 'none',
        }}
      />
      <Typography variant="caption" color="#c4c4cc">
        {label}
      </Typography>
    </Stack>
  );
}

const zoomControlSx = {
  width: 30,
  height: 30,
  color: '#f4f4f5',
  border: '1px solid #52525b',
  borderRadius: '6px',
  '&:hover': { bgcolor: '#38393e' },
  '&.Mui-disabled': { color: '#71717a' },
};

const quantityControlSx = {
  width: 36,
  height: 34,
  color: '#2dc275',
  border: '1px solid #2dc275',
  borderRadius: '6px',
  '&:hover': { bgcolor: 'rgba(45,194,117,0.12)' },
  '&.Mui-disabled': { borderColor: '#52525b', color: '#71717a' },
};

const quantityDisplaySx = {
  width: 44,
  height: 34,
  display: 'grid',
  placeItems: 'center',
  borderRadius: '6px',
  bgcolor: '#fff',
  color: '#18181b',
  fontSize: 14,
  fontWeight: 700,
};
