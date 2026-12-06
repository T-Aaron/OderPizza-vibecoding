import { Leaf, Plus } from 'lucide-react';
import { money } from '../../../lib/format.js';
import PizzaArt from '../../../components/PizzaArt.jsx';
export default function PizzaCard({ pizza: p, quantity, onAdd }) {
  return (
    <article className="pizza-card">
      <div className={`pizza-image bg-${p.artwork}`}>
        <PizzaArt kind={p.artwork} />
        {p.slug === 'pepperoni' && (
          <span className="card-tag">ĐƯỢC YÊU THÍCH</span>
        )}
        {p.category === 'vegetarian' && (
          <span className="veg-badge" title="Rau củ và phô mai">
            <Leaf size={15} />
          </span>
        )}
      </div>
      <div className="pizza-info">
        <h3>{p.name}</h3>
        <p>{p.description}</p>
        <div className="card-bottom">
          <strong>{money(p.price)}</strong>
          <button
            className="add-button"
            aria-label={`Thêm ${p.name}`}
            disabled={quantity >= 20}
            onClick={onAdd}
          >
            <Plus size={18} />
            {quantity ? ` ${quantity}` : ''}
          </button>
        </div>
      </div>
    </article>
  );
}
