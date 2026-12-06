import { ShoppingBag } from 'lucide-react';
import { labels } from '../../../lib/order-status.js';
import { money, time } from '../../../lib/format.js';
import OrderStatus from '../../orders/components/OrderStatus.jsx';
export default function OrdersList({
  list,
  loading,
  filter,
  setFilter,
  page,
  setPage,
  selectedId,
  onSelect,
  busy,
}) {
  return (
    <section className="panel orders-panel">
      <div className="orders-filter">
        <label>
          Lọc trạng thái
          <select
            aria-label="Lọc trạng thái"
            value={filter}
            onChange={(e) => {
              setFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="">Tất cả</option>
            {Object.entries(labels).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <span className="subtle">{list.total} đơn</span>
      </div>
      {loading ? (
        <p className="empty">Đang tải đơn…</p>
      ) : !list.orders.length ? (
        <div className="empty">
          <ShoppingBag />
          <p>Chưa có đơn ở trạng thái này.</p>
        </div>
      ) : (
        <div className="order-list">
          {list.orders.map((order) => (
            <button
              key={order.id}
              disabled={busy}
              className={`order-row ${selectedId === order.id ? 'selected' : ''}`}
              onClick={() => {
                onSelect(order.id);
              }}
            >
              <div>
                <strong>{order.code}</strong>
                <span>
                  {order.customerName} · {time(order.createdAt)}
                </span>
              </div>
              <div>
                <OrderStatus value={order.status} />
                <strong>{money(order.total)}</strong>
              </div>
            </button>
          ))}
        </div>
      )}
      <div className="pagination">
        <button
          className="secondary"
          disabled={page <= 1}
          onClick={() => setPage(page - 1)}
        >
          Trước
        </button>
        <span>
          Trang {page} / {Math.max(1, Math.ceil(list.total / 20))}
        </span>
        <button
          className="secondary"
          disabled={page * 20 >= list.total}
          onClick={() => setPage(page + 1)}
        >
          Sau
        </button>
      </div>
    </section>
  );
}
