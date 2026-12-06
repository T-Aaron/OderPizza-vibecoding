import { labels } from '../../../lib/order-status.js';

export default function OrderStatus({ value }) {
  return (
    <span className={`status status-${value}`}>{labels[value] || value}</span>
  );
}
