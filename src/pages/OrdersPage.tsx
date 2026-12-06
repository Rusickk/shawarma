import { useNavigate } from 'react-router';
import { PmrRubleIcon } from '../components/PmrRubleIcon';
import { useStore } from '../context/StoreContext';
import { getStatusLabel } from '../lib/status';

export function OrdersPage() {
  const navigate = useNavigate();
  const { orders } = useStore();

  return (
    <>
      <header className="topbar">
        <h1 className="topbar-title">Мои заказы</h1>
      </header>

      {orders.length === 0 ? (
        <div className="tg-group">
          <div className="empty-state">
            Заказов пока нет
            <div style={{ marginTop: 14 }}>
              <button type="button" className="tg-btn secondary" onClick={() => navigate('/')}>
                Выбрать шаверму
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="tg-group">
          {orders.map((order) => (
            <div
              key={order.id}
              className="tg-cell clickable"
              onClick={() => navigate(`/orders/${order.id}`)}
            >
              <div className="tg-cell-main">
                <div className="tg-cell-title">Заказ #{order.id}</div>
                <div className="tg-cell-sub">
                  {order.createdAt} · {order.total}
                  <PmrRubleIcon />
                  {' · '}
                  {order.deliveryType === 'pickup' ? 'Самовывоз' : 'Доставка'}
                </div>
              </div>
              <div className="tg-cell-right">
                <span className={`status-badge status-${order.status}`}>
                  {getStatusLabel(order.status, order.deliveryType)}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
