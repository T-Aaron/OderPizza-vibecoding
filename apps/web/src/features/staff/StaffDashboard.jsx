import { RefreshCw } from 'lucide-react';
import ErrorMessage from '../../components/ui/ErrorMessage.jsx';
import OrdersList from './components/OrdersList.jsx';
import OrderDetail from './components/OrderDetail.jsx';
import { useOrderDesk } from './hooks/useOrderDesk.js';
export default function StaffDashboard({
  user,
  sessionError,
  onLogout,
  onExpired,
}) {
  const {
    list,
    loading,
    filter,
    setFilter,
    page,
    setPage,
    selectedId,
    setSelectedId,
    selected,
    error,
    busy,
    update,
    refresh,
  } = useOrderDesk(onExpired);
  return (
    <main className="dashboard">
      <div className="dashboard-heading">
        <div>
          <span className="eyebrow">KHÔNG GIAN CỦA BẾP</span>
          <h1>Quản lý đơn hàng</h1>
          <p className="subtle">
            Xin chào {user.username} · Tự cập nhật mỗi 10 giây
          </p>
        </div>
        <div className="actions">
          <button className="secondary" onClick={() => refresh()}>
            <RefreshCw size={15} /> Làm mới
          </button>
          <button className="text-button" onClick={onLogout}>
            Đăng xuất
          </button>
        </div>
      </div>
      <ErrorMessage>{error || sessionError}</ErrorMessage>
      <div className="dashboard-grid">
        <OrdersList
          list={list}
          loading={loading}
          filter={filter}
          setFilter={setFilter}
          page={page}
          setPage={setPage}
          selectedId={selectedId}
          onSelect={setSelectedId}
          busy={busy}
        />
        <OrderDetail
          key={selectedId || 'empty'}
          selected={selected}
          selectedId={selectedId}
          busy={busy}
          onUpdate={update}
        />
      </div>
    </main>
  );
}
