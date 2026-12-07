import { Info } from '@phosphor-icons/react';
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { MainButton } from '../components/MainButton';
import { PmrRubleIcon } from '../components/PmrRubleIcon';
import { SmartImage } from '../components/SmartImage';
import { useStore } from '../context/StoreContext';
import { SAUCES, SIZES } from '../data/menu';
import { useBackButton } from '../hooks/useBackButton';
import { hapticImpact, hapticSelection } from '../lib/telegram';
import type { SauceOption, SizeOption } from '../types';

export function ItemPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { menu, addToCart } = useStore();
  const { showBrowserBack, goBack } = useBackButton('/');

  const numericId = Number(id);
  const item = menu.find((m) => m.id === numericId && !m.isHidden);

  const [size, setSize] = useState<SizeOption>(SIZES[0]);
  const [sauceIds, setSauceIds] = useState<string[]>([]);
  const [sauceInfo, setSauceInfo] = useState<SauceOption | null>(null);

  if (!item) {
    return (
      <div className="empty-state">
        <div>Блюдо не найдено</div>
        <div style={{ marginTop: 16 }}>
          <button
            type="button"
            className="tg-btn secondary"
            style={{ width: 'auto', padding: '11px 22px', borderRadius: 999 }}
            onClick={() => navigate('/')}
          >
            Вернуться в меню
          </button>
        </div>
      </div>
    );
  }

  const isShawarma = item.categoryName === 'Шаверма';
  const isClassic = item.slug === 'classic';
  const sizeDelta = isShawarma ? size.priceDelta : 0;
  const saucesSum = isClassic
    ? SAUCES.filter((s) => sauceIds.includes(s.id)).reduce((sum, s) => sum + s.price, 0)
    : 0;
  const totalPrice = item.price + sizeDelta + saucesSum;

  function toggleSauce(sauceId: string) {
    hapticSelection();
    setSauceIds((prev) =>
      prev.includes(sauceId) ? prev.filter((x) => x !== sauceId) : [...prev, sauceId]
    );
  }

  function handleAdd() {
    if (!item || !item.isAvailable) return;
    hapticImpact('medium');
    addToCart(item.id, isShawarma ? size.id : SIZES[0].id, isClassic ? sauceIds : []);
    navigate('/cart');
  }

  return (
    <>
      <div className="detail-hero">
        {showBrowserBack && (
          <button type="button" className="tg-back detail-back" onClick={goBack}>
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
        <div className="detail-media">
          <SmartImage src={item.image} alt={item.name} loading="eager" className="detail-img" />
        </div>
        <div className="detail-info">
          <div className="detail-title">{item.name}</div>
          <div className="detail-desc">{item.description}</div>
        </div>
      </div>

      {isShawarma && (
        <>
          <div className="section-header">Размер</div>
          <div className="segmented">
            {SIZES.map((s) => (
              <button
                key={s.id}
                type="button"
                className={`segmented-btn ${size.id === s.id ? 'active' : ''}`}
                onClick={() => {
                  hapticSelection();
                  setSize(s);
                }}
              >
                {s.label}
                {s.priceDelta > 0 && (
                  <>
                    {' '}
                    +{s.priceDelta}
                    <PmrRubleIcon />
                  </>
                )}
              </button>
            ))}
          </div>
        </>
      )}

      {isClassic && (
        <>
          <div className="section-header">Соусы</div>
          <div className="sauce-grid">
            {SAUCES.map((s) => {
              const active = sauceIds.includes(s.id);
              return (
                <div
                  key={s.id}
                  className={`sauce-card ${active ? 'active' : ''}`}
                  onClick={() => toggleSauce(s.id)}
                >
                  <div className="sauce-card-media">
                    <SmartImage src={s.image} alt={s.label} loading="lazy" className="sauce-card-img" />
                    <button
                      type="button"
                      className="sauce-info-btn"
                      aria-label={`Подробнее о соусе ${s.label}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        setSauceInfo(s);
                      }}
                    >
                      <Info size={14} weight="bold" />
                    </button>
                    <span className="sauce-card-check">
                      {active && (
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M20 6L9 17l-5-5" />
                        </svg>
                      )}
                    </span>
                  </div>
                  <div className="sauce-card-body">
                    <div className="sauce-card-title">{s.label}</div>
                    <div className="sauce-card-price">
                      +{s.price}
                      <PmrRubleIcon />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {item.isAvailable && (
        <MainButton
          nativeText={`Добавить · ${totalPrice} руб. ПМР`}
          onClick={handleAdd}
        >
          Добавить · {totalPrice}
          <PmrRubleIcon />
        </MainButton>
      )}

      {sauceInfo && (
        <div className="modal-backdrop" onClick={() => setSauceInfo(null)}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="modal-sheet-head">
              <SmartImage
                src={sauceInfo.image}
                alt={sauceInfo.label}
                loading="eager"
                className="modal-sheet-img"
              />
              <div>
                <div className="detail-title" style={{ fontSize: 18 }}>
                  {sauceInfo.label}
                </div>
                <div className="detail-desc">{sauceInfo.description}</div>
              </div>
            </div>
            <button type="button" className="tg-btn" onClick={() => setSauceInfo(null)}>
              Закрыть
            </button>
          </div>
        </div>
      )}
    </>
  );
}
