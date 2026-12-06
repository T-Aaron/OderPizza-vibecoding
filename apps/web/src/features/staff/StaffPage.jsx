import { useCallback, useEffect, useState } from 'react';
import { ArrowRight, ChefHat } from 'lucide-react';
import { api } from '../../lib/api.js';
import ErrorMessage from '../../components/ui/ErrorMessage.jsx';
import StaffDashboard from './StaffDashboard.jsx';

export default function StaffPage() {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    api('/auth/me', { signal: controller.signal })
      .then((user) => {
        if (!controller.signal.aborted) setUser(user);
      })
      .catch((err) => {
        if (!controller.signal.aborted && err.status !== 401)
          setError(err.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setChecking(false);
      });
    return () => controller.abort();
  }, []);
  const handleExpired = useCallback(() => setUser(null), []);

  async function login(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    const data = new FormData(event.currentTarget);
    try {
      setUser(
        await api('/auth/login', {
          method: 'POST',
          body: Object.fromEntries(data),
        }),
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }
  async function logout() {
    setError('');
    try {
      await api('/auth/logout', { method: 'POST', body: {} });
      setUser(null);
    } catch (err) {
      setError(err.message);
    }
  }
  if (checking)
    return <main className="narrow-page">Đang kiểm tra phiên…</main>;
  if (!user)
    return (
      <main className="login-page panel">
        <span className="empty-icon">
          <ChefHat size={30} />
        </span>
        <span className="eyebrow">KHU VỰC NỘI BỘ</span>
        <h1>Chào người giữ bếp.</h1>
        <p className="subtle">Đăng nhập để nhận và xử lý đơn hàng.</p>
        <form onSubmit={login}>
          <label>
            Tên đăng nhập
            <input
              name="username"
              required
              autoComplete="username"
              maxLength={50}
            />
          </label>
          <label>
            Mật khẩu
            <input
              name="password"
              type="password"
              required
              autoComplete="current-password"
              maxLength={72}
            />
          </label>
          <ErrorMessage>{error}</ErrorMessage>
          <button className="button full" disabled={busy}>
            {busy ? 'Đang đăng nhập…' : 'Vào bếp'}
            <ArrowRight size={17} />
          </button>
        </form>
      </main>
    );
  return (
    <StaffDashboard
      user={user}
      sessionError={error}
      onLogout={logout}
      onExpired={handleExpired}
    />
  );
}
