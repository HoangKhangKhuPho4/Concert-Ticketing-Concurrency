import AddIcon from "@mui/icons-material/Add";
import CloseIcon from "@mui/icons-material/Close";
import ConfirmationNumberOutlinedIcon from "@mui/icons-material/ConfirmationNumberOutlined";
import VerifiedUserOutlinedIcon from "@mui/icons-material/VerifiedUserOutlined";
import {
  Box,
  Button,
  Card,
  CardMedia,
  Chip,
  Container,
  Dialog,
  DialogContent,
  DialogTitle,
  Divider,
  Grid2 as Grid,
  IconButton,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { useMemo, useState } from "react";
import { formatVnd } from "../data/events";
import { useLanguage } from "../i18n/LanguageContext";

export default function ResalePage({
  resaleEvents,
  searchQuery,
  onBuyResale,
  onAddResaleListing,
}) {
  const { t } = useLanguage();
  const [selectedItem, setSelectedItem] = useState(null);
  const [listOpen, setListOpen] = useState(false);

  const [newTitle, setNewTitle] = useState("");
  const [newTier, setNewTier] = useState("");
  const [newPrice, setNewPrice] = useState("950000");

  const filtered = useMemo(() => {
    const kw = searchQuery.trim().toLowerCase();
    if (!kw) return resaleEvents;
    return resaleEvents.filter(
      (ev) =>
        ev.title.toLowerCase().includes(kw) ||
        ev.venue.toLowerCase().includes(kw) ||
        ev.tierName.toLowerCase().includes(kw),
    );
  }, [resaleEvents, searchQuery]);

  const handleCreateListing = (e) => {
    e.preventDefault();
    if (!newTitle.trim() || !newTier.trim()) return;
    onAddResaleListing({
      id: Date.now(),
      title: newTitle.trim().toUpperCase(),
      dateLabel: "30 Th 12",
      venue: "TP. Hồ Chí Minh",
      tierName: newTier.trim(),
      price: Number(newPrice) || 850000,
      available: 1,
      ended: false,
      seller: "Khang Nguyễn · Đã xác thực",
      image:
        "https://images.unsplash.com/photo-1501386761578-eac5c94b800a?auto=format&fit=crop&w=900&q=80",
    });
    setNewTitle("");
    setNewTier("");
    setListOpen(false);
  };

  return (
    <Box sx={{ bgcolor: "#111214", color: "#fff", flex: 1, pb: 8 }}>
      {/* Vibrant Emerald Resale Hero Banner */}
      <Box
        sx={{
          background:
            "linear-gradient(135deg, #2dc275 0%, #34d399 50%, #10b981 100%)",
          position: "relative",
          overflow: "hidden",
          py: { xs: 4, md: 5 },
          mb: 4.5,
        }}
      >
        {/* Subtle decorative circles */}
        <Box
          sx={{
            position: "absolute",
            top: -60,
            left: "10%",
            width: 220,
            height: 220,
            borderRadius: "50%",
            bgcolor: "rgba(255,255,255,0.12)",
          }}
        />
        <Box
          sx={{
            position: "absolute",
            bottom: -80,
            right: "12%",
            width: 260,
            height: 260,
            borderRadius: "50%",
            bgcolor: "rgba(0,0,0,0.08)",
          }}
        />

        <Container maxWidth="lg" sx={{ position: "relative", zIndex: 1 }}>
          <Stack
            direction={{ xs: "column", md: "row" }}
            alignItems="center"
            justifyContent="space-between"
            gap={2.5}
          >
            <Box sx={{ textAlign: { xs: "center", md: "left" } }}>
              <Stack
                direction="row"
                spacing={1.5}
                alignItems="center"
                justifyContent={{ xs: "center", md: "flex-start" }}
                mb={1}
                flexWrap="wrap"
              >
                <Box
                  sx={{
                    width: 44,
                    height: 44,
                    borderRadius: "12px",
                    bgcolor: "#0f172a",
                    color: "#facc15",
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    boxShadow: "0 6px 16px rgba(0,0,0,0.2)",
                  }}
                >
                  <ConfirmationNumberOutlinedIcon />
                </Box>
                <Typography
                  variant="h4"
                  fontWeight={900}
                  color="#0f172a"
                  letterSpacing="-0.02em"
                >
                  Resale Ticket
                </Typography>
                <Chip
                  label={t.resaleHeroBadge}
                  sx={{
                    bgcolor: "#fde047",
                    color: "#0f172a",
                    fontWeight: 900,
                    fontSize: 13,
                    borderRadius: "999px",
                    px: 0.5,
                  }}
                />
              </Stack>

              <Typography variant="body2" color="#064e3b" fontWeight={600}>
                {t.resaleHeroSub}
              </Typography>
            </Box>

            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={() => setListOpen(true)}
              sx={{
                bgcolor: "#0f172a",
                color: "#fff",
                fontWeight: 700,
                px: 2.5,
                py: 1.1,
                borderRadius: "10px",
                whiteSpace: "nowrap",
                "&:hover": { bgcolor: "#1e293b" },
              }}
            >
              {t.resalePostBtn}
            </Button>
          </Stack>
        </Container>
      </Box>

      {/* 4-Column Resale Event Grid */}
      <Container maxWidth="lg">
        <Grid container spacing={2.5}>
          {filtered.map((item) => {
            const isAvailable = !item.ended && item.available > 0;
            return (
              <Grid key={item.id} size={{ xs: 12, sm: 6, md: 3 }}>
                <Card
                  onClick={() => {
                    if (isAvailable) setSelectedItem(item);
                  }}
                  sx={{
                    bgcolor: "transparent",
                    border: "none",
                    boxShadow: "none",
                    cursor: isAvailable ? "pointer" : "default",
                    opacity: isAvailable ? 1 : 0.72,
                    height: "100%",
                    display: "flex",
                    flexDirection: "column",
                    "&:hover img": isAvailable
                      ? { transform: "scale(1.03)" }
                      : undefined,
                  }}
                >
                  <Box
                    sx={{
                      position: "relative",
                      borderRadius: "12px",
                      overflow: "hidden",
                      aspectRatio: "16 / 9",
                      bgcolor: "#18181b",
                      mb: 1.25,
                    }}
                  >
                    <CardMedia
                      component="img"
                      image={item.image}
                      alt={item.title}
                      sx={{
                        width: "100%",
                        height: "100%",
                        objectFit: "cover",
                        transition: "transform 0.25s ease",
                      }}
                    />

                    <Chip
                      label={
                        item.ended
                          ? t.resaleEnded
                          : `${item.available} ${t.resaleTicketsLeft}`
                      }
                      size="small"
                      sx={{
                        position: "absolute",
                        top: 8,
                        right: 8,
                        height: 22,
                        fontSize: 11,
                        fontWeight: 700,
                        bgcolor: item.ended ? "#ea580c" : "#2dc275",
                        color: "#fff",
                        borderRadius: "6px",
                      }}
                    />
                  </Box>

                  <Typography
                    fontWeight={700}
                    fontSize={13.5}
                    color="#fff"
                    lineHeight={1.35}
                    mb={0.75}
                    sx={{
                      display: "-webkit-box",
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: "vertical",
                      overflow: "hidden",
                      minHeight: 37,
                    }}
                  >
                    {item.title}
                  </Typography>

                  <Stack
                    direction="row"
                    justifyContent="space-between"
                    alignItems="center"
                    mt="auto"
                  >
                    <Typography variant="caption" color="#a1a1aa">
                      {item.dateLabel}
                    </Typography>
                    <Typography
                      variant="caption"
                      fontWeight={700}
                      color={isAvailable ? "#2dc275" : "#71717a"}
                    >
                      {formatVnd(item.price)}
                    </Typography>
                  </Stack>
                </Card>
              </Grid>
            );
          })}
        </Grid>
      </Container>

      {/* Buy Resale Ticket Modal */}
      <Dialog
        open={Boolean(selectedItem)}
        onClose={() => setSelectedItem(null)}
        maxWidth="xs"
        fullWidth
      >
        {selectedItem && (
          <>
            <DialogTitle sx={{ pr: 5 }}>
              <Typography variant="subtitle1" fontWeight={800}>
                {selectedItem.title}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {selectedItem.dateLabel} · {selectedItem.venue}
              </Typography>
              <IconButton
                onClick={() => setSelectedItem(null)}
                sx={{ position: "absolute", right: 10, top: 10 }}
              >
                <CloseIcon />
              </IconButton>
            </DialogTitle>
            <DialogContent>
              <Stack spacing={1.5} mb={2}>
                <Stack direction="row" justifyContent="space-between">
                  <Typography variant="body2" color="text.secondary">
                    {t.tierPrefix}
                  </Typography>
                  <Typography variant="body2" fontWeight={700}>
                    {selectedItem.tierName}
                  </Typography>
                </Stack>
                <Stack
                  direction="row"
                  justifyContent="space-between"
                  alignItems="center"
                >
                  <Typography variant="body2" color="text.secondary">
                    {t.resaleSellerLabel}
                  </Typography>
                  <Chip
                    icon={<VerifiedUserOutlinedIcon sx={{ fontSize: 15 }} />}
                    label={selectedItem.seller}
                    size="small"
                    sx={{
                      bgcolor: "#dcfce7",
                      color: "#15803d",
                      fontWeight: 600,
                    }}
                  />
                </Stack>
                <Divider />
                <Stack
                  direction="row"
                  justifyContent="space-between"
                  alignItems="center"
                >
                  <Typography fontWeight={700}>{t.totalPayment}</Typography>
                  <Typography
                    variant="h6"
                    fontWeight={800}
                    color="primary.main"
                  >
                    {formatVnd(selectedItem.price)}
                  </Typography>
                </Stack>
              </Stack>

              <Button
                variant="contained"
                fullWidth
                size="large"
                onClick={() => {
                  onBuyResale(selectedItem);
                  setSelectedItem(null);
                }}
                sx={{
                  bgcolor: "#2dc275",
                  "&:hover": { bgcolor: "#24a863" },
                }}
              >
                {t.resaleBuyBtn}
              </Button>
            </DialogContent>
          </>
        )}
      </Dialog>

      {/* List Ticket for Resale Modal */}
      <Dialog
        open={listOpen}
        onClose={() => setListOpen(false)}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle sx={{ pr: 5 }}>
          <Typography variant="subtitle1" fontWeight={800}>
            {t.resaleListTitle}
          </Typography>
          <IconButton
            onClick={() => setListOpen(false)}
            sx={{ position: "absolute", right: 10, top: 10 }}
          >
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent>
          <Box component="form" onSubmit={handleCreateListing} sx={{ pt: 1 }}>
            <Stack spacing={2}>
              <TextField
                fullWidth
                size="small"
                label="Tên sự kiện"
                required
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="VD: Anh Trai Say Hi Concert 2026"
              />
              <TextField
                fullWidth
                size="small"
                label="Hạng vé & Vị trí"
                required
                value={newTier}
                onChange={(e) => setNewTier(e.target.value)}
                placeholder="VD: VIP SEATED B (Ghế E10)"
              />
              <TextField
                fullWidth
                size="small"
                type="number"
                label="Giá bán lại (VNĐ)"
                required
                value={newPrice}
                onChange={(e) => setNewPrice(e.target.value)}
              />
              <Button
                type="submit"
                variant="contained"
                fullWidth
                sx={{
                  bgcolor: "#2dc275",
                  py: 1.15,
                  "&:hover": { bgcolor: "#24a863" },
                }}
              >
                {t.resalePostBtn}
              </Button>
            </Stack>
          </Box>
        </DialogContent>
      </Dialog>
    </Box>
  );
}
