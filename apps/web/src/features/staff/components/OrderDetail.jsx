import { useState } from 'react';
import { ArrowRight, ChefHat } from 'lucide-react';
import { labels, nextStatus } from '../../../lib/order-status.js';
import { time } from '../../../lib/format.js';
import OrderStatus from '../../orders/components/OrderStatus.jsx';
import OrderItems from '../../orders/components/OrderItems.jsx';
export default function OrderDetail({ selected, selectedId, busy, onUpdate }) {
  const [reason, setReason] = useState('');
  const [cancelOpen, setCancelOpen] = useState(false);
  const next = nextStatus[selected?.status];
  async function update(status) {
    if (await onUpdate(status, reason)) {
      setReason('');
      setCancelOpen(false);
    }
  }
  return (
    <section className="panel detail-panel">
      {!selected ? (
        <div className="empty">
          <ChefHat size={36} />
          <h2>{selectedId ? 'Đang tải chi tiết…' : 'Sẵn sàng nhận đơn'}</h2>
          <p>Chọn một đơn để xem chi tiết và xử lý.</p>
        </div>
      ) : (
        <>
          <div className="detail-heading">
            <h2>{selected.code}</h2>
            <OrderStatus value={selected.status} />
          </div>
          <dl className="customer-details">
            <dt>Khách hàng</dt>
            <dd>{selected.customerName}</dd>
            <dt>Điện thoại</dt>
            <dd>
              <a href={`tel:${selected.phone}`}>{selected.phone}</a>
            </dd>
            <dt>Giao đến</dt>
            <dd>{selected.address}</dd>
            {selected.note && (
              <>
                <dt>Ghi chú</dt>
                <dd>{selected.note}</dd>
              </>
            )}
          </dl>
          <OrderItems order={selected} />
          {next && (
            <button
              className="button full"
              disabled={busy}
              onClick={() => update(next)}
            >
              {busy ? 'Đang cập nhật…' : labels[next]}
              <ArrowRight size={16} />
            </button>
          )}
          {['pending', 'confirmed'].includes(selected.status) && (
            <>
              {!cancelOpen ? (
                <button
                  className="text-button danger block"
                  onClick={() => setCancelOpen(true)}
                >
                  Hủy đơn hàng
                </button>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    update('cancelled');
                  }}
                >
                  <label>
                    Lý do hủy
                    <textarea
                      required
                      minLength={3}
                      maxLength={300}
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                    />
                  </label>
                  <div className="actions">
                    <button
                      className="secondary"
                      type="button"
                      disabled={busy}
                      onClick={() => setCancelOpen(false)}
                    >
                      Quay lại
                    </button>
                    <button className="button danger-button" disabled={busy}>
                      Xác nhận hủy
                    </button>
                  </div>
                </form>
              )}
            </>
          )}
          <h3 className="history-title">Lịch sử xử lý</h3>
          <ul className="history">
            {selected.history.map((entry, i) => (
              <li key={i}>
                <span className="history-dot" />
                <div>
                  <strong>{labels[entry.toStatus]}</strong>
                  <small>
                    {time(entry.createdAt)} ·{' '}
                    {entry.username || 'Khách đặt hàng'}
                  </small>
                  {entry.reason && <p>{entry.reason}</p>}
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
