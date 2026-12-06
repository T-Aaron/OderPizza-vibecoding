import { money } from '../../../lib/format.js';

export default function OrderItems({ order }) {
  return (
    <>
      <div className="order-items">
        {order.items.map((item, i) => (
          <div key={i}>
            <span>
              {item.quantity} × {item.name}
              <small>{money(item.unitPrice)} / chiếc</small>
            </span>
            <strong>{money(item.unitPrice * item.quantity)}</strong>
          </div>
        ))}
      </div>
      <div className="order-total">
        <span>Tổng cộng</span>
        <strong>{money(order.total)}</strong>
      </div>
    </>
  );
}
