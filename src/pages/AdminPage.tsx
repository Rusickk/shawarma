import { PencilSimple, Plus, Trash } from '@phosphor-icons/react';
import { useState } from 'react';
import { createPortal } from 'react-dom';
import { PmrRubleIcon } from '../components/PmrRubleIcon';
import { SmartImage } from '../components/SmartImage';
import { useStore } from '../context/StoreContext';
import { getNextStatus, getStatusLabel } from '../lib/status';
import type { MenuItem, OrderStatus } from '../types';

type AdminTab = 'orders' | 'menu';
type OrderFilter = 'active' | 'all' | OrderStatus;

export function AdminPage() {
  const {
    orders,
    menu,
    categories,
    updateOrderStatus,
    toggleItemStock,
    toggleItemHidden,
    updateItemPrice,
    addMenuItem,
    updateMenuItem,
    addCategory,
    removeCategory,
  } = useStore();

  const [adminTab, setAdminTab] = useState<AdminTab>('orders');
  const [filter, setFilter] = useState<OrderFilter>('active');

  const [newCategory, setNewCategory] = useState('');

  const [dishModalOpen, setDishModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [dishName, setDishName] = useState('');
  const [dishDesc, setDishDesc] = useState('');
  const [dishPrice, setDishPrice] = useState('65');
  const [dishCategory, setDishCategory] = useState(categories[0] ?? 'Шаверма');
  const [dishImage, setDishImage] = useState('');

  const filteredOrders = orders.filter((o) => {
    if (filter === 'all') return true;
    if (filter === 'active') return o.status !== 'done' && o.status !== 'cancelled';
    return o.status === filter;
  });

  function openCreateDish() {
    setEditingId(null);
    setDishName('');
    setDishDesc('');
    setDishPrice('65');
    setDishCategory(categories[0] ?? 'Шаверма');
    setDishImage('');
    setDishModalOpen(true);
  }

  function safeDecodeUri(url: string) {
    try {
      return decodeURI(url);
    } catch {
      return url;
    }
  }

  function openEditDish(item: MenuItem) {
    setEditingId(item.id);
    setDishName(item.name);
    setDishDesc(item.description);
    setDishPrice(String(item.basePrice));
    setDishCategory(item.category);
    setDishImage(safeDecodeUri(item.image));
    setDishModalOpen(true);
  }

  function saveDish() {
    const name = dishName.trim();
    const price = Number(dishPrice);
    if (!name || !Number.isFinite(price) || price <= 0) return;

    if (editingId) {
      updateMenuItem(editingId, {
        name,
        description: dishDesc.trim(),
        basePrice: Math.round(price),
        category: dishCategory,
        image: dishImage.trim(),
      });
    } else {
      addMenuItem({
        name,
        description: dishDesc.trim(),
        basePrice: Math.round(price),
        category: dishCategory,
        image: dishImage.trim(),
      });
    }
    setDishModalOpen(false);
  }

  function handleAddCategory() {
    if (!newCategory.trim()) return;
    addCategory(newCategory);
    setNewCategory('');
  }

  return (
    <>
      <header className="topbar">
        <h1 className="topbar-title">Оператор</h1>
        {adminTab === 'menu' && (
          <button type="button" className="icon-btn" onClick={openCreateDish} aria-label="Добавить блюдо">
            <Plus size={18} weight="bold" />
          </button>
        )}
      </header>

      <div className="segmented two-col">
        <button
          type="button"
          className={`segmented-btn ${adminTab === 'orders' ? 'active' : ''}`}
          onClick={() => setAdminTab('orders')}
        >
          Заказы ({orders.filter((o) => o.status !== 'done' && o.status !== 'cancelled').length})
        </button>
        <button
          type="button"
          className={`segmented-btn ${adminTab === 'menu' ? 'active' : ''}`}
          onClick={() => setAdminTab('menu')}
        >
          Меню
        </button>
      </div>

      {adminTab === 'orders' && (
        <>
          <div className="cat-tabs">
            {(
              [
                ['active', 'Активные'],
                ['new', 'Новые'],
                ['cooking', 'Готовятся'],
                ['all', 'Все'],
              ] as [OrderFilter, string][]
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                className={`cat-tab ${filter === key ? 'active' : ''}`}
                onClick={() => setFilter(key)}
              >
                {label}
              </button>
            ))}
          </div>

          {filteredOrders.length === 0 ? (
            <div className="tg-group">
              <div className="empty-state">Заказов в этой категории нет</div>
            </div>
          ) : (
            filteredOrders.map((o) => {
              const nextStatus = getNextStatus(o.status);
              return (
                <div key={o.id} className="tg-group">
                  <div className="tg-cell" style={{ flexDirection: 'column', alignItems: 'stretch' }}>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                      }}
                    >
                      <div className="tg-cell-title" style={{ fontWeight: 600 }}>
                        Заказ #{o.id} · {o.createdAt}
                      </div>
                      <span className={`status-badge status-${o.status}`}>
                        {getStatusLabel(o.status, o.deliveryType)}
                      </span>
                    </div>

                    <div className="tg-cell-sub" style={{ marginTop: 6 }}>
                      {o.items
                        .map(
                          (i) =>
                            `${i.name} (${i.sizeLabel})${
                              i.sauces.length ? ` [${i.sauces.join(', ')}]` : ''
                            } ×${i.quantity}`
                        )
                        .join(', ')}
                    </div>

                    <div className="tg-cell-sub" style={{ marginTop: 4 }}>
                      {o.customerName} ·{' '}
                      <a href={`tel:${o.phone}`} style={{ color: 'var(--accent)' }}>
                        {o.phone}
                      </a>
                      {' · '}
                      {o.deliveryType === 'pickup' ? 'Самовывоз' : o.address}
                    </div>

                    {o.comment && (
                      <div className="tg-cell-sub" style={{ marginTop: 2 }}>
                        Комментарий: {o.comment}
                      </div>
                    )}

                    <div style={{ marginTop: 8 }}>
                      <span className="tg-price" style={{ fontSize: 16 }}>
                        {o.total}
                        <PmrRubleIcon />
                      </span>
                    </div>

                    {o.status !== 'done' && o.status !== 'cancelled' && (
                      <div className="admin-actions">
                        {nextStatus && (
                          <button
                            type="button"
                            className="tg-btn"
                            onClick={() => updateOrderStatus(o.id, nextStatus)}
                          >
                            → {getStatusLabel(nextStatus, o.deliveryType)}
                          </button>
                        )}
                        <button
                          type="button"
                          className="tg-btn danger"
                          style={{ width: 'auto', flexShrink: 0 }}
                          onClick={() => updateOrderStatus(o.id, 'cancelled')}
                        >
                          Отменить
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </>
      )}

      {adminTab === 'menu' && (
        <>
          <div className="section-header">Категории</div>
          <div className="tg-group">
            {categories.map((cat) => (
              <div key={cat} className="tg-cell">
                <div className="tg-cell-title">{cat}</div>
                {categories.length > 1 && (
                  <button
                    type="button"
                    className="icon-btn"
                    style={{ width: 28, height: 28 }}
                    onClick={() => removeCategory(cat)}
                    aria-label={`Удалить категорию ${cat}`}
                  >
                    <Trash size={14} />
                  </button>
                )}
              </div>
            ))}
            <div className="tg-cell" style={{ gap: 8 }}>
              <input
                className="tg-input"
                placeholder="Новая категория…"
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleAddCategory();
                }}
              />
              <button type="button" className="inline-btn" onClick={handleAddCategory}>
                Добавить
              </button>
            </div>
          </div>

          <div className="section-header">
            <span>Блюда ({menu.length})</span>
            <button type="button" className="inline-btn" onClick={openCreateDish}>
              + Добавить блюдо
            </button>
          </div>
          <div className="tg-group">
            {menu.map((item) => (
              <div key={item.id} className="tg-cell" style={{ flexDirection: 'column', alignItems: 'stretch' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <SmartImage src={item.image} alt={item.name} className="cart-thumb" />
                  <div className="tg-cell-main">
                    <div className="tg-cell-title">
                      {item.name} {item.isHidden ? '(Скрыто)' : ''}
                    </div>
                    <div className="tg-cell-sub">
                      {item.category} · {item.inStock ? 'В наличии' : 'Нет в наличии'}
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                    <input
                      type="number"
                      className="tg-input"
                      style={{
                        width: 58,
                        textAlign: 'right',
                        background: 'var(--control-bg)',
                        borderRadius: 8,
                        padding: '4px 6px',
                      }}
                      value={item.basePrice}
                      onChange={(e) => updateItemPrice(item.id, Number(e.target.value))}
                    />
                    <span className="tg-price">
                      <PmrRubleIcon />
                    </span>
                  </div>
                </div>

                <div className="admin-actions">
                  <button
                    type="button"
                    className="tg-btn secondary"
                    onClick={() => toggleItemStock(item.id)}
                  >
                    {item.inStock ? 'Нет в наличии' : 'В наличие'}
                  </button>
                  <button
                    type="button"
                    className="tg-btn secondary"
                    onClick={() => toggleItemHidden(item.id)}
                  >
                    {item.isHidden ? 'Показать' : 'Скрыть'}
                  </button>
                  <button
                    type="button"
                    className="tg-btn secondary"
                    style={{ width: 'auto', flexShrink: 0, display: 'inline-flex', alignItems: 'center' }}
                    onClick={() => openEditDish(item)}
                    aria-label="Редактировать"
                  >
                    <PencilSimple size={15} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {dishModalOpen &&
        createPortal(
          <div className="modal-backdrop" onClick={() => setDishModalOpen(false)}>
            <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
              <div className="detail-title" style={{ fontSize: 18, fontStyle: 'normal' }}>
                {editingId ? 'Редактировать блюдо' : 'Новое блюдо'}
              </div>

              <div className="tg-group" style={{ margin: 0 }}>
                <div className="form-field">
                  <div className="form-label">Название</div>
                  <input
                    className="tg-input"
                    placeholder="Например: Шаверма с говядиной"
                    value={dishName}
                    onChange={(e) => setDishName(e.target.value)}
                  />
                </div>
                <div className="form-field">
                  <div className="form-label">Описание</div>
                  <input
                    className="tg-input"
                    placeholder="Состав блюда"
                    value={dishDesc}
                    onChange={(e) => setDishDesc(e.target.value)}
                  />
                </div>
                <div className="form-field">
                  <div className="form-label">Цена (руб. ПМР)</div>
                  <input
                    type="number"
                    className="tg-input"
                    value={dishPrice}
                    onChange={(e) => setDishPrice(e.target.value)}
                  />
                </div>
                <div className="form-field">
                  <div className="form-label">Категория</div>
                  <select
                    className="tg-input"
                    value={dishCategory}
                    onChange={(e) => setDishCategory(e.target.value)}
                  >
                    {categories.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-field">
                  <div className="form-label">Ссылка на фото</div>
                  <input
                    className="tg-input"
                    placeholder="https://..."
                    value={dishImage}
                    onChange={(e) => setDishImage(e.target.value)}
                  />
                </div>
              </div>

              <div className="admin-actions" style={{ marginTop: 4 }}>
                <button
                  type="button"
                  className="tg-btn secondary"
                  onClick={() => setDishModalOpen(false)}
                >
                  Отмена
                </button>
                <button type="button" className="tg-btn" onClick={saveDish}>
                  Сохранить
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
