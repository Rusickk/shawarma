import { Eye, EyeSlash, PencilSimple, Receipt, UploadSimple, Warning } from '@phosphor-icons/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { PmrRubleIcon } from '../components/PmrRubleIcon';
import { SmartImage } from '../components/SmartImage';
import { ErrorState } from '../components/StateViews';
import { useStore } from '../context/StoreContext';
import { resolveItemImage } from '../data/menu';
import { usePolling } from '../hooks/usePolling';
import {
  createCategory,
  createMenuItem,
  fetchMenu,
  fetchOrders,
  patchCategory,
  patchMenuItem,
  patchOrderStatus,
  uploadDishPhoto,
} from '../lib/api';
import { getNextStatus, getStatusLabel } from '../lib/status';
import { hapticImpact, hapticSuccess, hapticWarning, showAppAlert, showAppConfirm } from '../lib/telegram';
import type { ApiCategory, ApiOrder, MenuItem, OrderStatus } from '../types';

type AdminTab = 'orders' | 'menu';
type OrderFilter = 'active' | 'all' | OrderStatus;

function formatTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const time = d.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
  const date = d.toLocaleDateString('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
  return `${time} · ${date}`;
}

function safeDecodeUri(url: string) {
  try {
    return decodeURI(url);
  } catch {
    return url;
  }
}

export function AdminPage() {
  const { reloadMenu } = useStore();
  const [adminTab, setAdminTab] = useState<AdminTab>('orders');
  const [filter, setFilter] = useState<OrderFilter>('active');

  const [orders, setOrders] = useState<ApiOrder[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [ordersError, setOrdersError] = useState<string | null>(null);
  const maxOrderIdRef = useRef<number>(0);

  const [categories, setCategories] = useState<ApiCategory[]>([]);
  const [items, setItems] = useState<MenuItem[]>([]);
  const [menuLoading, setMenuLoading] = useState(false);

  const [newCategory, setNewCategory] = useState('');
  const [dishModalOpen, setDishModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [dishName, setDishName] = useState('');
  const [dishDesc, setDishDesc] = useState('');
  const [dishPrice, setDishPrice] = useState('65');
  const [dishCategoryId, setDishCategoryId] = useState<number>(0);
  const [dishImage, setDishImage] = useState('');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [savingDish, setSavingDish] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  async function handlePhotoUpload(file: File | undefined) {
    if (!file || uploadingPhoto) return;
    if (file.size > 4 * 1024 * 1024) {
      showAppAlert('Размер фото не должен превышать 4 МБ');
      return;
    }
    setUploadingPhoto(true);
    try {
      const { url } = await uploadDishPhoto(file);
      setDishImage(url);
      hapticSuccess();
    } catch (err) {
      showAppAlert(err instanceof Error ? err.message : 'Не удалось загрузить фото');
    } finally {
      setUploadingPhoto(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  }

  const loadOrders = useCallback(
    async (silent = false) => {
      if (!silent) {
        setOrdersLoading(true);
        setOrdersError(null);
      }
      try {
        const res = await fetchOrders({
          scope: 'all',
          status: filter === 'all' ? undefined : filter,
        });
        const newMaxId = res.orders.reduce((max, o) => (o.id > max ? o.id : max), 0);
        if (silent && maxOrderIdRef.current > 0 && newMaxId > maxOrderIdRef.current) {
          hapticSuccess();
        }
        if (newMaxId > maxOrderIdRef.current) {
          maxOrderIdRef.current = newMaxId;
        }
        setOrders(res.orders);
        setOrdersError(null);
      } catch (err) {
        if (!silent) {
          setOrdersError(err instanceof Error ? err.message : 'Не удалось загрузить заказы');
        }
      } finally {
        if (!silent) setOrdersLoading(false);
      }
    },
    [filter]
  );

  const loadAdminMenu = useCallback(async () => {
    setMenuLoading(true);
    try {
      const res = await fetchMenu(true);
      setCategories(res.categories);
      setItems(
        res.items.map((it) => ({
          ...it,
          image: resolveItemImage(it.slug, it.photoUrl),
        }))
      );
    } catch (err) {
      showAppAlert(err instanceof Error ? err.message : 'Не удалось загрузить меню');
    } finally {
      setMenuLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadOrders(false);
  }, [loadOrders]);

  useEffect(() => {
    if (adminTab === 'menu') {
      void loadAdminMenu();
    }
  }, [adminTab, loadAdminMenu]);

  usePolling(() => loadOrders(true), adminTab === 'orders' ? 8000 : null);

  async function handleStatusChange(orderId: number, status: OrderStatus) {
    if (status === 'cancelled') {
      const confirmed = await showAppConfirm(`Отменить заказ #${orderId}?`);
      if (!confirmed) return;
    }
    try {
      const res = await patchOrderStatus(orderId, status);
      if (status === 'cancelled') {
        hapticWarning();
      } else if (status === 'done') {
        hapticSuccess();
      } else {
        hapticImpact('light');
      }
      setOrders((prev) => prev.map((o) => (o.id === orderId ? res.order : o)));
    } catch (err) {
      showAppAlert(err instanceof Error ? err.message : 'Не удалось обновить статус');
    }
  }

  async function handleAddCategory() {
    const name = newCategory.trim();
    if (!name) return;
    try {
      const { category } = await createCategory({ name, sort: categories.length + 1 });
      setCategories((prev) => [...prev, category]);
      setNewCategory('');
      void reloadMenu();
    } catch (err) {
      showAppAlert(err instanceof Error ? err.message : 'Не удалось создать категорию');
    }
  }

  async function handleToggleCategoryHidden(cat: ApiCategory) {
    try {
      const { category } = await patchCategory(cat.id, { isHidden: !cat.isHidden });
      setCategories((prev) => prev.map((c) => (c.id === cat.id ? category : c)));
      void reloadMenu();
    } catch (err) {
      showAppAlert(err instanceof Error ? err.message : 'Не удалось обновить категорию');
    }
  }

  async function handlePatchItem(
    itemId: number,
    patch: { price?: number; isAvailable?: boolean; isHidden?: boolean }
  ) {
    try {
      const { item } = await patchMenuItem(itemId, patch);
      setItems((prev) =>
        prev.map((m) =>
          m.id === itemId ? { ...item, image: resolveItemImage(item.slug, item.photoUrl) } : m
        )
      );
      void reloadMenu();
    } catch (err) {
      showAppAlert(err instanceof Error ? err.message : 'Не удалось обновить блюдо');
    }
  }

  function openCreateDish() {
    setEditingId(null);
    setDishName('');
    setDishDesc('');
    setDishPrice('65');
    setDishCategoryId(categories[0]?.id ?? 0);
    setDishImage('');
    setDishModalOpen(true);
  }

  function openEditDish(item: MenuItem) {
    setEditingId(item.id);
    setDishName(item.name);
    setDishDesc(item.description);
    setDishPrice(String(item.price));
    setDishCategoryId(item.categoryId);
    setDishImage(safeDecodeUri(item.photoUrl));
    setDishModalOpen(true);
  }

  async function saveDish() {
    const name = dishName.trim();
    const price = Number(dishPrice);
    if (!name || !Number.isInteger(price) || price < 0 || !dishCategoryId) {
      showAppAlert('Заполните название, категорию и целую цену');
      return;
    }

    setSavingDish(true);
    try {
      if (editingId) {
        const { item } = await patchMenuItem(editingId, {
          name,
          description: dishDesc.trim(),
          price,
          categoryId: dishCategoryId,
          photoUrl: dishImage.trim(),
        });
        setItems((prev) =>
          prev.map((m) =>
            m.id === editingId ? { ...item, image: resolveItemImage(item.slug, item.photoUrl) } : m
          )
        );
      } else {
        const { item } = await createMenuItem({
          name,
          description: dishDesc.trim(),
          price,
          categoryId: dishCategoryId,
          photoUrl: dishImage.trim(),
        });
        setItems((prev) => [
          ...prev,
          { ...item, image: resolveItemImage(item.slug, item.photoUrl) },
        ]);
      }
      setDishModalOpen(false);
      void reloadMenu();
    } catch (err) {
      showAppAlert(err instanceof Error ? err.message : 'Не удалось сохранить блюдо');
    } finally {
      setSavingDish(false);
    }
  }

  const activeOrdersCount = orders.filter(
    (o) => o.status !== 'done' && o.status !== 'cancelled'
  ).length;

  return (
    <>
      <header className="topbar">
        <h1 className="topbar-title">Оператор</h1>
      </header>

      <div className="segmented two-col">
        <button
          type="button"
          className={`segmented-btn ${adminTab === 'orders' ? 'active' : ''}`}
          onClick={() => setAdminTab('orders')}
        >
          {activeOrdersCount > 0 ? `Заказы (${activeOrdersCount})` : 'Заказы'}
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

          {ordersLoading ? (
            <div className="empty-state">Загрузка заказов…</div>
          ) : ordersError ? (
            <ErrorState message={ordersError} onRetry={() => void loadOrders(false)} />
          ) : orders.length === 0 ? (
            <div className="empty-state">
              <Receipt size={40} weight="regular" style={{ marginBottom: 8, opacity: 0.7 }} />
              <div>Заказов в этой категории нет</div>
            </div>
          ) : (
            orders.map((o) => {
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
                        Заказ #{o.id} · {formatTime(o.createdAt)}
                      </div>
                      <span className={`status-badge status-${o.status}`}>
                        {getStatusLabel(o.status, o.deliveryType)}
                      </span>
                    </div>

                    <div className="tg-cell-sub" style={{ marginTop: 6 }}>
                      {o.items
                        .map(
                          (i) =>
                            `${i.name}${i.optionsText ? ` (${i.optionsText})` : ''} ×${i.qty}`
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

                    {o.notifyError && (
                      <div
                        className="tg-cell-sub"
                        style={{
                          marginTop: 6,
                          color: 'var(--warning)',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 6,
                        }}
                      >
                        <Warning size={15} weight="fill" />
                        <span>Бот не доставил уведомление: {o.notifyError}</span>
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
                            onClick={() => handleStatusChange(o.id, nextStatus)}
                          >
                            → {getStatusLabel(nextStatus, o.deliveryType)}
                          </button>
                        )}
                        <button
                          type="button"
                          className="tg-btn danger"
                          style={{ width: 'auto', flexShrink: 0 }}
                          onClick={() => handleStatusChange(o.id, 'cancelled')}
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
        menuLoading ? (
          <div className="empty-state">Загрузка меню…</div>
        ) : (
          <>
            <div className="section-header">Категории</div>
            <div className="tg-group">
              {categories.map((cat) => (
                <div key={cat.id} className="tg-cell">
                  <div className="tg-cell-title">
                    {cat.name} {cat.isHidden ? '(Скрыта)' : ''}
                  </div>
                  <button
                    type="button"
                    className="icon-btn"
                    style={{ width: 30, height: 30 }}
                    onClick={() => handleToggleCategoryHidden(cat)}
                    aria-label={cat.isHidden ? 'Показать категорию' : 'Скрыть категорию'}
                  >
                    {cat.isHidden ? <Eye size={15} /> : <EyeSlash size={15} />}
                  </button>
                </div>
              ))}
              <div className="tg-cell" style={{ gap: 8 }}>
                <input
                  className="tg-input"
                  placeholder="Новая категория…"
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') void handleAddCategory();
                  }}
                />
                <button type="button" className="inline-btn" onClick={() => void handleAddCategory()}>
                  Добавить
                </button>
              </div>
            </div>

            <div className="section-header">
              <span>Блюда ({items.length})</span>
              <button type="button" className="inline-btn" onClick={openCreateDish}>
                + Добавить блюдо
              </button>
            </div>
            <div className="tg-group">
              {items.map((item) => (
                <div
                  key={item.id}
                  className="tg-cell"
                  style={{ flexDirection: 'column', alignItems: 'stretch' }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <SmartImage src={item.image} alt={item.name} className="cart-thumb" />
                    <div className="tg-cell-main">
                      <div className="tg-cell-title">
                        {item.name} {item.isHidden ? '(Скрыто)' : ''}
                      </div>
                      <div className="tg-cell-sub">
                        {item.categoryName} · {item.isAvailable ? 'В наличии' : 'Нет в наличии'}
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                      <span className="tg-price">
                        {item.price}
                        <PmrRubleIcon />
                      </span>
                    </div>
                  </div>

                  <div className="admin-actions">
                    <button
                      type="button"
                      className="tg-btn secondary"
                      onClick={() =>
                        void handlePatchItem(item.id, { isAvailable: !item.isAvailable })
                      }
                    >
                      {item.isAvailable ? 'Нет в наличии' : 'В наличие'}
                    </button>
                    <button
                      type="button"
                      className="tg-btn secondary"
                      onClick={() => void handlePatchItem(item.id, { isHidden: !item.isHidden })}
                    >
                      {item.isHidden ? 'Показать' : 'Скрыть'}
                    </button>
                    <button
                      type="button"
                      className="tg-btn secondary"
                      style={{
                        width: 'auto',
                        flexShrink: 0,
                        display: 'inline-flex',
                        alignItems: 'center',
                      }}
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
        )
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
                  <div className="form-label">Цена (целое число, руб. ПМР)</div>
                  <input
                    type="number"
                    className="tg-input"
                    value={dishPrice}
                    onChange={(e) => setDishPrice(e.target.value)}
                  />
                </div>
                <div className="form-field">
                  <div className="form-label">Категория</div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 4 }}>
                    {categories.map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        className={`cat-tab ${dishCategoryId === cat.id ? 'active' : ''}`}
                        onClick={() => setDishCategoryId(cat.id)}
                      >
                        {cat.name}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="form-field">
                  <div className="form-label">Фото блюда</div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 4 }}>
                    {dishImage.trim() && (
                      <img
                        src={dishImage.trim()}
                        alt="Превью"
                        className="cart-thumb"
                      />
                    )}
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/avif"
                      style={{ display: 'none' }}
                      onChange={(e) => void handlePhotoUpload(e.target.files?.[0])}
                    />
                    <button
                      type="button"
                      className="tg-btn secondary"
                      style={{
                        width: 'auto',
                        padding: '9px 14px',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                      }}
                      disabled={uploadingPhoto}
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <UploadSimple size={16} weight="bold" />
                      {uploadingPhoto ? 'Загрузка…' : 'Загрузить файл'}
                    </button>
                  </div>
                  <input
                    className="tg-input"
                    style={{ marginTop: 8 }}
                    placeholder="Или ссылка https://..."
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
                <button
                  type="button"
                  className="tg-btn"
                  disabled={savingDish}
                  onClick={() => void saveDish()}
                >
                  {savingDish ? 'Сохранение…' : 'Сохранить'}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
