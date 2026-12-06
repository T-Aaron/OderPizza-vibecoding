import { Link, NavLink } from 'react-router-dom';
import { Pizza, ChefHat } from 'lucide-react';

export default function Header() {
  return (
    <header className="site-header">
      <Link to="/" className="brand">
        <span className="brand-icon">
          <Pizza size={24} />
        </span>
        pizza<span className="brand-light">house</span>
        <span className="brand-dot">.</span>
      </Link>
      <nav aria-label="Điều hướng chính">
        <NavLink to="/" end>
          Thực đơn
        </NavLink>
        <NavLink to="/track">Đơn của bạn</NavLink>
        <NavLink to="/staff" className="staff-link">
          <ChefHat size={16} /> Nhận đơn
        </NavLink>
      </nav>
    </header>
  );
}
