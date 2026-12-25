import { useState } from 'react';
import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Link,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography,
} from '@mui/material';
import { authApi } from '../api/auth';

export default function AuthDialog({ open, onClose, onLogin, onRegister }) {
  const [tab, setTab] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [resetStep, setResetStep] = useState('request');
  const [info, setInfo] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const switchMode = (mode) => {
    setTab(mode);
    setError('');
    setInfo('');
    if (mode !== 'forgot') {
      setResetStep('request');
      setResetToken('');
      setNewPassword('');
    }
  };

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setInfo('');
    setLoading(true);
    try {
      if (tab === 'register') {
        await onRegister({ name: name.trim(), email: email.trim(), password });
        onClose();
      } else if (tab === 'login') {
        await onLogin({ email: email.trim(), password });
        onClose();
      } else if (tab === 'forgot' && resetStep === 'request') {
        const res = await authApi.forgotPassword(email.trim());
        setInfo(
          res?.resetToken
            ? `${res.message} (Mã demo: ${res.resetToken})`
            : res?.message || 'Mã xác thực đã được tạo.'
        );
        if (res?.resetToken) {
          setResetToken(res.resetToken);
        }
        setResetStep('confirm');
      } else if (tab === 'forgot' && resetStep === 'confirm') {
        const res = await authApi.resetPassword({
          email: email.trim(),
          token: resetToken.trim(),
          newPassword,
        });
        setInfo(res?.message || 'Đặt lại mật khẩu thành công.');
        setTab('login');
        setResetStep('request');
        setPassword('');
        setResetToken('');
        setNewPassword('');
      }
    } catch (err) {
      setError(err.message || 'Thao tác thất bại');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs">
      <DialogTitle component="div" sx={{ pb: 1 }}>
        <Typography component="div" variant="h6" fontWeight={800}>
          TicketFlow
        </Typography>
      </DialogTitle>
      <DialogContent>
        {tab !== 'forgot' ? (
          <Tabs value={tab} onChange={(_, value) => switchMode(value)} sx={{ mb: 2 }}>
            <Tab value="login" label="Đăng nhập" />
            <Tab value="register" label="Đăng ký" />
          </Tabs>
        ) : (
          <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 2 }}>
            Khôi phục mật khẩu
          </Typography>
        )}
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        {info && <Alert severity="success" sx={{ mb: 2 }}>{info}</Alert>}
        <form onSubmit={submit}>
          <Stack spacing={2}>
            {tab === 'register' && (
              <TextField
                label="Họ và tên"
                value={name}
                onChange={(event) => setName(event.target.value)}
                required
                fullWidth
              />
            )}
            <TextField
              label="Email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
              fullWidth
              autoComplete="email"
              disabled={tab === 'forgot' && resetStep === 'confirm'}
            />
            {tab !== 'forgot' && (
              <TextField
                label="Mật khẩu"
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
                fullWidth
                autoComplete={tab === 'login' ? 'current-password' : 'new-password'}
                helperText={tab === 'register' ? 'Tối thiểu 8 ký tự' : undefined}
              />
            )}
            {tab === 'login' && (
              <Link
                component="button"
                type="button"
                underline="hover"
                onClick={() => switchMode('forgot')}
                sx={{ alignSelf: 'flex-end', fontSize: 13, color: '#2dc275' }}
              >
                Quên mật khẩu?
              </Link>
            )}
            {tab === 'forgot' && resetStep === 'confirm' && (
              <>
                <TextField
                  label="Mã xác thực (6 chữ số)"
                  value={resetToken}
                  onChange={(event) => setResetToken(event.target.value)}
                  required
                  fullWidth
                />
                <TextField
                  label="Mật khẩu mới"
                  type="password"
                  value={newPassword}
                  onChange={(event) => setNewPassword(event.target.value)}
                  required
                  fullWidth
                  autoComplete="new-password"
                  helperText="Tối thiểu 8 ký tự"
                />
              </>
            )}
            {tab === 'forgot' && (
              <Link
                component="button"
                type="button"
                underline="hover"
                onClick={() => switchMode('login')}
                sx={{ alignSelf: 'flex-start', fontSize: 13, color: '#64748b' }}
              >
                ← Quay lại đăng nhập
              </Link>
            )}
          </Stack>
        </form>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 3 }}>
        <Button onClick={onClose}>Hủy</Button>
        <Button
          variant="contained"
          onClick={submit}
          disabled={loading}
          sx={{ bgcolor: '#2dc275', '&:hover': { bgcolor: '#24a863' } }}
        >
          {loading
            ? 'Đang xử lý...'
            : tab === 'login'
              ? 'Đăng nhập'
              : tab === 'register'
                ? 'Tạo tài khoản'
                : resetStep === 'request'
                  ? 'Gửi mã xác thực'
                  : 'Đặt lại mật khẩu'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
