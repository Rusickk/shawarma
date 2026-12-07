import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { MainButton } from '../components/MainButton';
import { PmrRubleIcon } from '../components/PmrRubleIcon';
import { SmartImage } from '../components/SmartImage';
import { ErrorState, MenuSkeleton } from '../components/StateViews';
import { useStore } from '../context/StoreContext';
import { getTelegramUser, hapticSelection, isTelegramEnv } from '../lib/telegram';

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 12) return 'Доброе утро';
  if (hour >= 12 && hour < 18) return 'Добрый день';
  if (hour >= 18 && hour < 23) return 'Добрый вечер';
  return 'Доброй ночи';
}

export function MenuPage() {
  const navigate = useNavigate();
  const {
    menu,
    categories: storeCategories,
    menuLoading,
    menuError,
    retryAuth,
    cartCount,
    cartTotal,
    theme,
    toggleTheme,
  } = useStore();
  const [activeCategory, setActiveCategory] = useState<string>('Все');

  const visibleItems = useMemo(() => menu.filter((m) => !m.isHidden), [menu]);

  const categories = useMemo(() => {
    const used = new Set(visibleItems.map((m) => m.categoryName));
    const ordered = storeCategories.map((c) => c.name).filter((name) => used.has(name));
    return ['Все', ...ordered];
  }, [visibleItems, storeCategories]);

  const filteredItems = useMemo(() => {
    if (activeCategory === 'Все') return visibleItems;
    return visibleItems.filter((m) => m.categoryName === activeCategory);
  }, [visibleItems, activeCategory]);

  const tgUser = getTelegramUser();
  const displayName = tgUser
    ? [tgUser.first_name, tgUser.last_name].filter(Boolean).join(' ').trim()
    : '';
  const initial = displayName.slice(0, 1).toUpperCase();

  return (
    <>
      <header className="topbar">
        <div className="topbar-greeting">
          <h1 className="topbar-title">{getGreeting()}</h1>
          {tgUser && displayName && (
            <div className="topbar-user">
              {tgUser.photo_url ? (
                <img src={tgUser.photo_url} alt={displayName} className="topbar-avatar" />
              ) : (
                <span className="topbar-avatar-fallback">{initial}</span>
              )}
              <span className="topbar-nick">{displayName}</span>
            </div>
          )}
        </div>
        <div className="topbar-actions">
          {!isTelegramEnv() && (
            <button
              type="button"
              className="icon-btn"
              onClick={toggleTheme}
              title={theme === 'dark' ? 'Светлая тема' : 'Тёмная тема'}
              aria-label="Переключить тему"
            >
              {theme === 'dark' ? (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="4" />
                  <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
                </svg>
              ) : (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
                </svg>
              )}
            </button>
          )}
        </div>
      </header>

      {menuLoading ? (
        <MenuSkeleton />
      ) : menuError ? (
        <ErrorState message={menuError} onRetry={retryAuth} />
      ) : (
        <>
          <div className="cat-tabs">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                className={`cat-tab ${activeCategory === cat ? 'active' : ''}`}
                onClick={() => {
                  hapticSelection();
                  setActiveCategory(cat);
                }}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="menu-grid">
            {filteredItems.map((item) => (
              <div
                key={item.id}
                className={`menu-card ${!item.isAvailable ? 'out-of-stock' : ''}`}
                onClick={() => {
                  if (item.isAvailable) navigate(`/item/${item.id}`);
                }}
              >
                <div className="menu-card-media">
                  <SmartImage
                    src={item.image}
                    alt={item.name}
                    loading="lazy"
                    className="menu-card-img"
                  />
                  {!item.isAvailable && <span className="stock-pill">Нет в наличии</span>}
                </div>
                <div className="menu-card-body">
                  <div className="menu-card-title">{item.name}</div>
                  <div className="menu-card-price">
                    {item.price}
                    <PmrRubleIcon />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {cartCount > 0 && (
        <MainButton
          nativeText={`Корзина · ${cartTotal} руб. ПМР`}
          onClick={() => navigate('/cart')}
        >
          Корзина · {cartTotal}
          <PmrRubleIcon />
        </MainButton>
      )}
    </>
  );
}
