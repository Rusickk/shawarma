import { CheckCircle, Clock, Fire, Moped, Package, ShoppingBag } from '@phosphor-icons/react';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { PmrRubleIcon } from '../components/PmrRubleIcon';
import { ErrorState } from '../components/StateViews';
import { useBackButton } from '../hooks/useBackButton';
import { usePolling } from '../hooks/usePolling';
import { fetchOrderById, patchOrderStatus } from '../lib/api';
import { getStatusLabel, STATUS_FLOW } from '../lib/status';
import { hapticWarning, showAppAlert, showAppConfirm } from '../lib/telegram';
import type { ApiOrder, DeliveryType, OrderStatus } from '../types';

function renderStepIcon(status: OrderStatus, deliveryType: DeliveryType, active: boolean) {
  const weight = active ? 'fill' : 'regular';
  switch (status) {
    case 'new':
      return <Clock size={16} weight={weight} />;
    case 'accepted':
      return <CheckCircle size={16} weight={weight} />;
    case 'cooking':
      return <Fire size={16} weight={weight} />;
    case 'delivering':
      return deliveryType === 'pickup' ? (
        <ShoppingBag size={16} weight={weight} />
      ) : (
        <Moped size={16} weight={weight} />
      );
    default:
      return <Package size={16} weight={weight} />;
  }
}

export function OrderDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showBrowserBack, goBack } = useBackButton('/orders');

  const orderId = Number(id);
  const [order, setOrder] = useState<ApiOrder | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState(false);

  const loadOrder = useCallback(
    async (silent = false) => {
      if (!Number.isInteger(orderId) || orderId <= 0) {
        setError('Неверный номер заказа');
        setLoading(false);
        return;
      }
      if (!silent) {
        setLoading(true);
        setError(null);
      }
      try {
        const res = await fetchOrderById(orderId);
        setOrder(res.order);
        setError(null);
      } catch (err) {
        if (!silent) {
          setError(err instanceof Error ? err.message : 'Не удалось загрузить заказ');
        }
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [orderId]
  );

  useEffect(() => {
    void loadOrder(false);
  }, [loadOrder]);

  const shouldPoll = Boolean(order && order.status !== 'done' && order.status !== 'cancelled');
  usePolling(() => loadOrder(true), shouldPoll ? 5000 : null);

  async function handleCancel() {
    if (!order || cancelling) return;
    const confirmed = await showAppConfirm(`Отменить заказ #${order.id}?`);
    if (!confirmed) return;
    setCancelling(true);
    try {
      const res = await patchOrderStatus(order.id, 'cancelled');
      hapticWarning();
      setOrder(res.order);
    } catch (err) {
      showAppAlert(err instanceof Error ? err.message : 'Не удалось отменить заказ');
    } finally {
      setCancelling(false);
    }
  }

  if (loading) {
    return <div className="empty-state">Загрузка заказа…</div>;
  }

  if (error || !order) {
    return (
      <>
        <ErrorState message={error || 'Заказ не найден'} onRetry={() => void loadOrder(false)} />
        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <button
            type="button"
            className="tg-btn secondary"
            style={{ width: 'auto', padding: '11px 22px', borderRadius: 999 }}
            onClick={() => navigate('/orders')}
          >
            К списку заказов
          </button>
        </div>
      </>
    );
  }

  const currentStepIdx = STATUS_FLOW.indexOf(order.status);

  return (
    <>
      {showBrowserBack && (
        <button type="button" className="tg-back" onClick={goBack}>
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M15 18l-6-6 6-6" />
          </svg>
          Назад
        </button>
      )}

      <header className="topbar" style={{ paddingTop: 0 }}>
        <h1 className="topbar-title">Заказ #{order.id}</h1>
        <span className={`status-badge status-${order.status}`}>
          {getStatusLabel(order.status, order.deliveryType)}
        </span>
      </header>

      {order.status !== 'cancelled' && (
        <>
          <div className="section-header">Статус</div>
          <div className="tg-group">
            <div className="timeline">
              {STATUS_FLOW.map((st, idx) => {
                const isDone = idx < currentStepIdx;
                const isCurrent = idx === currentStepIdx;
                const stateClass = isDone ? 'done' : isCurrent ? 'current' : '';
                return (
                  <div key={st} className={`timeline-step ${stateClass}`}>
                    <div className="timeline-icon">
                      {renderStepIcon(st, order.deliveryType, isDone || isCurrent)}
                    </div>
                    <span className="timeline-label">
                      {getStatusLabel(st, order.deliveryType)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}

      <div className="section-header">Состав заказа</div>
      <div className="tg-group">
        {order.items.map((item, idx) => (
          <div key={idx} className="tg-cell">
            <div className="tg-cell-main">
              <div className="tg-cell-title">
                {item.name} ×{item.qty}
              </div>
              {item.optionsText && <div className="tg-cell-sub">{item.optionsText}</div>}
            </div>
            <div className="tg-cell-right">
              <span className="tg-price">
                {item.price * item.qty}
                <PmrRubleIcon />
              </span>
            </div>
          </div>
        ))}
        <div className="tg-cell">
          <div className="tg-cell-main">
            <div className="tg-cell-title" style={{ fontWeight: 600 }}>
              Итого
            </div>
          </div>
          <div className="tg-cell-right">
            <span className="tg-price" style={{ fontSize: 16 }}>
              {order.total}
              <PmrRubleIcon />
            </span>
          </div>
        </div>
      </div>

      <div className="section-header">Детали</div>
      <div className="tg-group">
        <div className="tg-cell">
          <div className="tg-cell-main">
            <div className="tg-cell-sub">Получение</div>
            <div className="tg-cell-title">
              {order.deliveryType === 'pickup' ? 'Самовывоз' : `Доставка: ${order.address}`}
            </div>
          </div>
        </div>
        <div className="tg-cell">
          <div className="tg-cell-main">
            <div className="tg-cell-sub">Телефон</div>
            <div className="tg-cell-title">{order.phone}</div>
          </div>
        </div>
        {order.comment && (
          <div className="tg-cell">
            <div className="tg-cell-main">
              <div className="tg-cell-sub">Комментарий</div>
              <div className="tg-cell-title">{order.comment}</div>
            </div>
          </div>
        )}
      </div>

      {order.status === 'new' && (
        <div style={{ padding: '4px 16px 16px' }}>
          <button
            type="button"
            className="tg-btn danger"
            disabled={cancelling}
            onClick={handleCancel}
          >
            {cancelling ? 'Отмена…' : 'Отменить заказ'}
          </button>
        </div>
      )}
    </>
  );
}
