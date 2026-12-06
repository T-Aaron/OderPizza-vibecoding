import { useCallback, useState } from 'react';
import { api } from '../../lib/api.js';
import { usePollingResource } from '../../hooks/usePollingResource.js';
import ErrorMessage from '../../components/ui/ErrorMessage.jsx';
import CheckoutDialog from '../checkout/CheckoutDialog.jsx';
import Hero from './components/Hero.jsx';
import PizzaCard from './components/PizzaCard.jsx';
import Cart from './components/Cart.jsx';
const filters = [
  ['all', 'Tất cả'],
  ['classic', 'Vị truyền thống'],
  ['seafood', 'Hải sản'],
  ['vegetarian', 'Rau củ & phô mai'],
];

export default function MenuPage() {
  const [filter, setFilter] = useState('all');
  const [cart, setCart] = useState({});
  const [checkout, setCheckout] = useState(false);
  const loadMenu = useCallback((signal) => api('/menu', { signal }), []);
  const resource = usePollingResource(loadMenu, { key: 'menu', interval: 0 });
  const menu = resource.data || [];
  const loading = resource.loading;
  const error = resource.error?.message || '';
  const load = resource.refresh;
  const lines = menu
    .filter((p) => cart[p.id])
    .map((p) => ({ ...p, quantity: cart[p.id] }));
  const count = lines.reduce((sum, p) => sum + p.quantity, 0);
  const total = lines.reduce((sum, p) => sum + p.price * p.quantity, 0);
  function change(id, delta) {
    setCart((previous) => ({
      ...previous,
      [id]: Math.min(20, Math.max(0, (previous[id] || 0) + delta)),
    }));
  }
  return (
    <>
      <Hero />
      <main id="menu" className="store-layout">
        <section className="menu-section">
          <div className="section-heading">
            <div>
              <span className="eyebrow">CHỌN MÓN YÊU THÍCH</span>
              <h2>Hôm nay ăn gì?</h2>
            </div>
            <span className="subtle">
              {menu.length} vị pizza, nhiều niềm vui
            </span>
          </div>
          <div className="filters" role="group" aria-label="Loại pizza">
            {filters.map(([key, label]) => (
              <button
                key={key}
                className={filter === key ? 'filter active' : 'filter'}
                onClick={() => setFilter(key)}
              >
                {label}
              </button>
            ))}
          </div>
          <ErrorMessage>{error}</ErrorMessage>
          {error && (
            <button className="text-button" onClick={load}>
              Thử tải lại
            </button>
          )}
          {loading ? (
            <div className="empty">Đang chuẩn bị thực đơn…</div>
          ) : !error && !menu.length ? (
            <div className="empty">Bếp chưa có món. Vui lòng quay lại sau.</div>
          ) : (
            <div className="pizza-grid">
              {menu
                .filter((p) => filter === 'all' || p.category === filter)
                .map((p) => (
                  <PizzaCard
                    key={p.id}
                    pizza={p}
                    quantity={cart[p.id] || 0}
                    onAdd={() => change(p.id, 1)}
                  />
                ))}
            </div>
          )}
        </section>
        <Cart
          lines={lines}
          count={count}
          total={total}
          change={change}
          onRemove={(id) => setCart((previous) => ({ ...previous, [id]: 0 }))}
          onCheckout={() => setCheckout(true)}
        />
      </main>
      {checkout && (
        <CheckoutDialog
          lines={lines}
          total={total}
          onClose={() => setCheckout(false)}
        />
      )}
    </>
  );
}
