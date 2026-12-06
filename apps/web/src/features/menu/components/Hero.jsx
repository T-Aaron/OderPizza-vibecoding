import { ArrowRight, Clock3, Leaf } from 'lucide-react';
import PizzaArt from '../../../components/PizzaArt.jsx';
export default function Hero() {
  return (
    <section className="hero">
      <div className="hero-copy">
        <span className="eyebrow">
          <span className="green-dot" /> BẾP ĐÃ MỞ · SẴN SÀNG NHẬN ĐƠN
        </span>
        <h1>
          Một chiếc pizza ngon.
          <br />
          Một ngày <em>thật vui.</em>
        </h1>
        <p>
          Đế bánh làm mới mỗi ngày, nguyên liệu chọn lọc.
          <br />
          Chọn vị bạn thích, phần còn lại để bếp lo.
        </p>
        <a className="button" href="#menu">
          Khám phá thực đơn <ArrowRight size={17} />
        </a>
        <div className="hero-meta">
          <span>
            <Clock3 size={16} /> Nướng mới khi đặt
          </span>
          <span>
            <Leaf size={16} /> Nguyên liệu tươi
          </span>
        </div>
      </div>
      <div className="hero-art">
        <span className="orbit orbit-one" />
        <span className="orbit orbit-two" />
        <PizzaArt kind="pepperoni" />
        <span className="floating-note">
          <span>✦</span> Từ bếp, với yêu thương
        </span>
        <span className="art-label">FRESHLY BAKED / EVERY DAY</span>
      </div>
    </section>
  );
}
