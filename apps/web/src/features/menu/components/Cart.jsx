import {
  ArrowRight,
  LockKeyhole,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  Truck,
} from 'lucide-react';
import { money } from '../../../lib/format.js';
import PizzaArt from '../../../components/PizzaArt.jsx';
export default function Cart({
  lines,
  count,
  total,
  change,
  onRemove,
  onCheckout,
}) {
  return (
    <aside className="cart">
      <div className="cart-title">
        <h2>
          <ShoppingBag size={21} /> Giỏ hàng
        </h2>
        <span className="count">{count}</span>
      </div>
      {!lines.length ? (
        <div className="cart-empty">
          <span className="empty-icon">
            <ShoppingBag size={32} strokeWidth={1.3} />
          </span>
          <h3>Đang chờ món ngon</h3>
          <p>
            Thêm pizza bạn thích vào giỏ nhé.
            <br />
            Bếp đang đợi bạn!
          </p>
        </div>
      ) : (
        <>
          <div className="cart-lines">
            {lines.map((p) => (
              <div className="cart-line" key={p.id}>
                <div className="mini-pizza">
                  <PizzaArt kind={p.artwork} />
                </div>
                <div className="cart-line-info">
                  <strong>{p.name}</strong>
                  <span>{money(p.price)}</span>
                  <div className="quantity">
                    <button
                      aria-label={`Giảm ${p.name}`}
                      onClick={() => change(p.id, -1)}
                    >
                      <Minus size={12} />
                    </button>
                    <span>{p.quantity}</span>
                    <button
                      aria-label={`Tăng ${p.name}`}
                      disabled={p.quantity >= 20}
                      onClick={() => change(p.id, 1)}
                    >
                      <Plus size={12} />
                    </button>
                  </div>
                </div>
                <button
                  className="icon-button"
                  aria-label={`Xóa ${p.name}`}
                  onClick={() => onRemove(p.id)}
                >
                  <Trash2 size={15} />
                </button>
              </div>
            ))}
          </div>
          <div className="cart-summary">
            <span>
              Tạm tính<strong>{money(total)}</strong>
            </span>
            <span>
              Phí giao hàng<strong>Miễn phí</strong>
            </span>
            <div className="cart-total">
              Tổng cộng<strong>{money(total)}</strong>
            </div>
          </div>
        </>
      )}
      <button
        className="button checkout-button"
        disabled={!count}
        onClick={onCheckout}
      >
        Đặt hàng {count > 0 && `· ${money(total)}`}
        <ArrowRight size={17} />
      </button>
      <p className="cart-footnote">
        <LockKeyhole size={12} /> Thanh toán khi nhận hàng
      </p>
      <div className="delivery-note">
        <Truck size={21} />
        <div>
          <strong>Từ lò nướng đến cửa nhà</strong>
          <p>Đơn được bếp xác nhận trước khi chuẩn bị.</p>
        </div>
      </div>
    </aside>
  );
}
