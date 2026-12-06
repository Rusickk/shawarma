import { Receipt } from '@phosphor-icons/react';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { PmrRubleIcon } from '../components/PmrRubleIcon';
import { ErrorState } from '../components/StateViews';
import { fetchOrders } from '../lib/api';
import { getStatusLabel } from '../lib/status';
import type { ApiOrder } from '../types';

function formatTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
}

export function OrdersPage() {
  const navigate = useNavigate();
  const [orders, setOrders] = useState<ApiOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchOrders();
      setOrders(res.orders);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось загрузить заказы');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <>
      <header className="topbar">
        <h1 className="topbar-title">Мои заказы</h1>
      </header>

      {loading ? (
        <div className="empty-state">Загрузка заказов…</div>
      ) : error ? (
        <ErrorState message={error} onRetry={() => void load()} />
      ) : orders.length === 0 ? (
        <div className="empty-state">
          <Receipt size={44} weight="regular" style={{ marginBottom: 10, opacity: 0.7 }} />
          <div>Заказов пока нет</div>
          <div style={{ marginTop: 16 }}>
            <button
              type="button"
              className="tg-btn secondary"
              style={{ width: 'auto', padding: '11px 22px', borderRadius: 999 }}
              onClick={() => navigate('/')}
            >
              Выбрать шаверму
            </button>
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
                  {formatTime(order.createdAt)} · {order.total}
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
