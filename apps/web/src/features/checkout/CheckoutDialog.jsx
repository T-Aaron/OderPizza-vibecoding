import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, X } from 'lucide-react';
import { api } from '../../lib/api.js';
import { money } from '../../lib/format.js';
import { rememberOrderToken } from '../../lib/storage.js';
import ErrorMessage from '../../components/ui/ErrorMessage.jsx';

export default function CheckoutDialog({ lines, total, onClose }) {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    customerName: '',
    phone: '',
    address: '',
    note: '',
  });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [locked, setLocked] = useState(false);
  const pending = useRef(null);
  const firstField = useRef(null);
  useEffect(() => {
    firstField.current?.focus();
  }, []);
  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    if (!pending.current)
      pending.current = {
        key: crypto.randomUUID(),
        body: {
          ...form,
          items: lines.map((p) => ({ pizzaId: p.id, quantity: p.quantity })),
        },
      };
    setBusy(true);
    setLocked(true);
    setError('');
    try {
      const result = await api('/orders', {
        method: 'POST',
        headers: { 'Idempotency-Key': pending.current.key },
        body: pending.current.body,
      });
      rememberOrderToken(result.lookupToken);
      navigate(`/track#${result.lookupToken}`);
    } catch (err) {
      if (err.status && err.status < 500) {
        pending.current = null;
        setLocked(false);
        setError(err.message);
      } else
        setError(
          'Chưa xác nhận được kết quả. Hãy nhấn thử lại để kiểm tra cùng đơn, tránh tạo đơn trùng.',
        );
    } finally {
      setBusy(false);
    }
  }
  function field(key) {
    return {
      value: form[key],
      onChange: (e) => setForm({ ...form, [key]: e.target.value }),
      disabled: locked,
    };
  }
  return (
    <div className="modal-backdrop">
      <section
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="checkout-title"
      >
        <div className="modal-title">
          <div>
            <span className="eyebrow">CHỈ CÒN MỘT BƯỚC</span>
            <h2 id="checkout-title">Giao pizza đến bạn</h2>
          </div>
          <button
            className="icon-button"
            aria-label="Đóng"
            disabled={locked}
            onClick={onClose}
          >
            <X />
          </button>
        </div>
        <p className="subtle">
          {lines.reduce((sum, p) => sum + p.quantity, 0)} pizza · {money(total)}{' '}
          · Thanh toán khi nhận hàng
        </p>
        <form onSubmit={submit}>
          <label>
            Họ và tên
            <input
              ref={firstField}
              autoComplete="name"
              required
              minLength={2}
              maxLength={100}
              {...field('customerName')}
            />
          </label>
          <label>
            Số điện thoại
            <input
              type="tel"
              autoComplete="tel"
              required
              minLength={9}
              maxLength={20}
              {...field('phone')}
            />
          </label>
          <label>
            Địa chỉ giao hàng
            <textarea
              autoComplete="street-address"
              required
              minLength={5}
              maxLength={300}
              rows={2}
              {...field('address')}
            />
          </label>
          <label>
            Ghi chú cho bếp <span className="subtle">(không bắt buộc)</span>
            <textarea maxLength={500} rows={2} {...field('note')} />
          </label>
          <ErrorMessage>{error}</ErrorMessage>
          <button className="button full" disabled={busy}>
            {busy
              ? 'Đang gửi…'
              : locked
                ? 'Thử lại cùng đơn'
                : `Xác nhận đặt · ${money(total)}`}
            <ArrowRight size={17} />
          </button>
          <small>Demo học tập: vui lòng chỉ dùng thông tin giả.</small>
        </form>
      </section>
    </div>
  );
}
