import { useCallback, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, Check } from 'lucide-react';
import { api } from '../../lib/api.js';
import { labels, orderSteps } from '../../lib/order-status.js';
import { time } from '../../lib/format.js';
import { getLastOrderToken } from '../../lib/storage.js';
import ErrorMessage from '../../components/ui/ErrorMessage.jsx';
import OrderStatus from './components/OrderStatus.jsx';
import OrderItems from './components/OrderItems.jsx';
import { usePollingResource } from '../../hooks/usePollingResource.js';

export default function TrackingPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const token = location.hash.slice(1);
  const [input, setInput] = useState('');
  const loadOrder = useCallback(
    (signal) => api('/orders/lookup/' + encodeURIComponent(token), { signal }),
    [token],
  );
  const {
    data: order,
    error: requestError,
    loading: busy,
  } = usePollingResource(loadOrder, { key: token, enabled: Boolean(token) });
  const error = requestError?.message || '';
  function lookup(event) {
    event.preventDefault();
    const value = input.trim().split('#').pop();
    navigate(`/track#${encodeURIComponent(value)}`);
  }
  const steps = orderSteps;
  const index = order ? steps.indexOf(order.status) : -1;
  return (
    <main className="narrow-page">
      <span className="eyebrow">TỪ BẾP ĐẾN BẠN</span>
      <h1>Đơn của bạn</h1>
      {!token ? (
        <div className="panel">
          <p>Dán đường dẫn hoặc mã tra cứu riêng nhận được sau khi đặt hàng.</p>
          <form onSubmit={lookup}>
            <label>
              Đường dẫn / token tra cứu
              <input
                required
                value={input}
                onChange={(e) => setInput(e.target.value)}
              />
            </label>
            <button className="button">
              Tra cứu đơn <ArrowRight size={17} />
            </button>
          </form>
          {getLastOrderToken() && (
            <Link
              className="text-button block"
              to={`/track#${getLastOrderToken()}`}
            >
              Xem đơn gần nhất trên thiết bị này →
            </Link>
          )}
        </div>
      ) : (
        <>
          <ErrorMessage>{error}</ErrorMessage>
          {busy && !order && <p>Đang tìm đơn…</p>}
          {order && (
            <>
              <div className="panel order-intro">
                <div className="success-icon">
                  <Check />
                </div>
                <h2>
                  {order.status === 'cancelled'
                    ? 'Đơn hàng đã hủy'
                    : 'Bếp đã nhận được đơn!'}
                </h2>
                <p className="subtle">
                  Mã đơn <strong>{order.code}</strong> · {time(order.createdAt)}
                </p>
                <OrderStatus value={order.status} />
                <p className="subtle">
                  Trạng thái tự cập nhật mỗi 10 giây. Giữ đường dẫn này để tra
                  cứu.
                </p>
                {order.cancellationReason && (
                  <div className="error">
                    Lý do hủy: {order.cancellationReason}
                  </div>
                )}
              </div>
              {order.status !== 'cancelled' && (
                <ol className="timeline">
                  {steps.map((step, i) => (
                    <li key={step} className={i <= index ? 'done' : ''}>
                      <span>{i < index ? <Check size={14} /> : i + 1}</span>
                      {labels[step]}
                    </li>
                  ))}
                </ol>
              )}
              <div className="panel">
                <h2>Chi tiết đơn</h2>
                <OrderItems order={order} />
                <p className="subtle">
                  Thanh toán khi nhận hàng · Miễn phí giao hàng
                </p>
              </div>
            </>
          )}
          <Link to="/" className="text-button block">
            ← Quay lại thực đơn
          </Link>
        </>
      )}
    </main>
  );
}
