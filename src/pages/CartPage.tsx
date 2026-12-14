import { Minus, Plus, ShoppingBag } from '@phosphor-icons/react';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { MainButton } from '../components/MainButton';
import { PmrRubleIcon } from '../components/PmrRubleIcon';
import { SmartImage } from '../components/SmartImage';
import { useStore } from '../context/StoreContext';
import { createOrder } from '../lib/api';
import {
  canRequestContact,
  hapticSuccess,
  hapticWarning,
  requestTgContact,
  requestTgWriteAccess,
  showAppAlert,
  showAppConfirm,
} from '../lib/telegram';
import type { DeliveryType } from '../types';

const PHONE_STORAGE_KEY = 'shawarma_phone_v1';
const ADDRESS_STORAGE_KEY = 'shawarma_address_v1';

export function CartPage() {
  const navigate = useNavigate();
  const { cart, cartTotal, updateQty, clearCart, reloadMenu } = useStore();

  const [deliveryType, setDeliveryType] = useState<DeliveryType>('pickup');
  const [address, setAddress] = useState(() => localStorage.getItem(ADDRESS_STORAGE_KEY) ?? '');
  const [phone, setPhone] = useState(() => localStorage.getItem(PHONE_STORAGE_KEY) ?? '');
  const [comment, setComment] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const showContactBtn = canRequestContact();

  function updatePhone(val: string) {
    setPhone(val);
    try {
      localStorage.setItem(PHONE_STORAGE_KEY, val);
    } catch {
      // ignore storage errors
    }
  }

  function updateAddress(val: string) {
    setAddress(val);
    try {
      localStorage.setItem(ADDRESS_STORAGE_KEY, val);
    } catch {
      // ignore storage errors
    }
  }

  function handleDeliveryChange(next: DeliveryType) {
    setDeliveryType(next);
    setError('');
  }

  async function handleSubmit() {
    if (cart.length === 0 || submitting) return;

    const cleanPhone = phone.replace(/[^\d+]/g, '');
    if (!/^\+?\d{10,15}$/.test(cleanPhone)) {
      setError('Укажите корректный номер телефона (10–15 цифр)');
      return;
    }

    if (deliveryType === 'delivery' && address.trim().length < 5) {
      setError('Укажите адрес доставки (от 5 символов)');
      return;
    }

    const outOfStockItem = cart.find((c) => !c.item.isAvailable);
    if (outOfStockItem) {
      showAppAlert(`«${outOfStockItem.item.name}» закончилась. Уберите её из корзины.`);
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      await requestTgWriteAccess();
      const { order } = await createOrder({
        items: cart.map((c) => ({
          itemId: c.item.id,
          qty: c.quantity,
          sizeId: c.size.id,
          sauceIds: c.sauces.map((s) => s.id),
        })),
        deliveryType,
        address: deliveryType === 'delivery' ? address.trim() : '',
        phone: cleanPhone,
        comment: comment.trim(),
      });
      clearCart();
      hapticSuccess();
      navigate(`/orders/${order.id}`, { replace: true });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Не удалось оформить заказ';
      showAppAlert(msg);
      void reloadMenu();
    } finally {
      setSubmitting(false);
    }
  }

  async function handleClearCart() {
    if (cart.length === 0) return;
    const confirmed = await showAppConfirm('Очистить корзину?');
    if (!confirmed) return;
    clearCart();
    hapticWarning();
  }

  return (
    <>
      <header className="topbar">
        <h1 className="topbar-title">Корзина</h1>
        {cart.length > 0 && (
          <button type="button" className="inline-btn" onClick={() => void handleClearCart()}>
            Очистить
          </button>
        )}
      </header>

      {cart.length === 0 ? (
        <div className="empty-state">
          <ShoppingBag size={44} weight="regular" style={{ marginBottom: 10, opacity: 0.7 }} />
          <div>Корзина пуста</div>
          <div style={{ marginTop: 16 }}>
            <button
              type="button"
              className="tg-btn secondary"
              style={{ width: 'auto', padding: '11px 22px', borderRadius: 999 }}
              onClick={() => navigate('/')}
            >
              Перейти в меню
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="tg-group">
            {cart.map((c) => (
              <div
                key={c.key}
                className="tg-cell"
                style={!c.item.isAvailable ? { opacity: 0.65 } : undefined}
              >
                <SmartImage src={c.item.image} alt={c.item.name} className="cart-thumb" />
                <div className="tg-cell-main">
                  <div className="tg-cell-title">
                    {c.item.name}
                    {c.item.categoryName === 'Шаверма' ? ` (${c.size.label})` : ''}
                  </div>
                  <div className="tg-cell-sub">
                    {c.sauces.length > 0 ? `${c.sauces.map((s) => s.label).join(', ')} · ` : ''}
                    <span className="tg-price">
                      {c.unitPrice * c.quantity}
                      <PmrRubleIcon />
                    </span>
                    {!c.item.isAvailable && (
                      <span style={{ color: 'var(--danger)', fontWeight: 600 }}>
                        {' · '}Закончилось
                      </span>
                    )}
                  </div>
                </div>
                <div className="tg-cell-right">
                  <div className="tg-qty">
                    <button type="button" aria-label="Уменьшить" onClick={() => updateQty(c.key, -1)}>
                      <Minus size={14} weight="bold" />
                    </button>
                    <span>{c.quantity}</span>
                    <button type="button" aria-label="Увеличить" onClick={() => updateQty(c.key, 1)}>
                      <Plus size={14} weight="bold" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="section-header">Способ получения</div>
          <div className="segmented two-col">
            <button
              type="button"
              className={`segmented-btn ${deliveryType === 'pickup' ? 'active' : ''}`}
              onClick={() => handleDeliveryChange('pickup')}
            >
              Самовывоз
            </button>
            <button
              type="button"
              className={`segmented-btn ${deliveryType === 'delivery' ? 'active' : ''}`}
              onClick={() => handleDeliveryChange('delivery')}
            >
              Доставка
            </button>
          </div>

          <div className="section-header">Данные заказа</div>
          <div className="tg-group">
            {deliveryType === 'delivery' && (
              <div className="form-field">
                <div className="form-label">
                  <span>Адрес доставки</span>
                </div>
                <input
                  className="tg-input"
                  placeholder="Улица, дом, подъезд"
                  value={address}
                  onChange={(e) => updateAddress(e.target.value)}
                />
              </div>
            )}

            <div className="form-field">
              <div className="form-label">
                <span>Телефон</span>
                {showContactBtn && (
                  <button
                    type="button"
                    className="inline-btn"
                    onClick={() => requestTgContact((p) => updatePhone(p))}
                  >
                    Из Telegram
                  </button>
                )}
              </div>
              <input
                className="tg-input"
                type="tel"
                inputMode="tel"
                placeholder="+373 777 00000"
                value={phone}
                onChange={(e) => updatePhone(e.target.value)}
              />
            </div>

            <div className="form-field">
              <div className="form-label">
                <span>Комментарий</span>
              </div>
              <input
                className="tg-input"
                placeholder="Например: без лука"
                maxLength={500}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
              />
            </div>
          </div>

          {error && <div className="form-error">{error}</div>}

          <MainButton
            nativeText={`Оформить заказ · ${cartTotal} руб. ПМР`}
            onClick={handleSubmit}
            loading={submitting}
          >
            Оформить заказ · {cartTotal}
            <PmrRubleIcon />
          </MainButton>
        </>
      )}
    </>
  );
}
