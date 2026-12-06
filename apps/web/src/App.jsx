import { Link, Route, Routes } from 'react-router-dom';
import Header from './components/layout/Header.jsx';
import Footer from './components/layout/Footer.jsx';
import MenuPage from './features/menu/MenuPage.jsx';
import TrackingPage from './features/orders/TrackingPage.jsx';
import StaffPage from './features/staff/StaffPage.jsx';

export default function App() {
  return (
    <>
      <Header />
      <Routes>
        <Route path="/" element={<MenuPage />} />
        <Route path="/track" element={<TrackingPage />} />
        <Route path="/staff" element={<StaffPage />} />
        <Route
          path="*"
          element={
            <main className="narrow-page">
              <h1>Không tìm thấy trang</h1>
              <Link to="/">Quay lại thực đơn</Link>
            </main>
          }
        />
      </Routes>
      <Footer />
    </>
  );
}
