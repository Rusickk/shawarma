import { ForkKnife, WarningCircle } from '@phosphor-icons/react';

export function LoadingScreen() {
  return (
    <div className="loading-screen" aria-busy="true" aria-label="Загрузка">
      <div className="loading-pulse">
        <ForkKnife size={44} weight="fill" />
      </div>
    </div>
  );
}

export function InlineLoader() {
  return (
    <div className="loading-inline" aria-busy="true" aria-label="Загрузка">
      <div className="loading-pulse">
        <ForkKnife size={38} weight="fill" />
      </div>
    </div>
  );
}

export function MenuSkeleton() {
  return (
    <div aria-busy="true" aria-label="Загрузка меню">
      <div className="cat-tabs">
        <div className="skeleton-pill" style={{ width: 64 }} />
        <div className="skeleton-pill" style={{ width: 96 }} />
        <div className="skeleton-pill" style={{ width: 88 }} />
      </div>
      <div className="menu-grid">
        {[1, 2, 3, 4].map((n) => (
          <div key={n} className="skeleton-card" />
        ))}
      </div>
    </div>
  );
}

export function ErrorState({
  message = 'Не удалось загрузить данные',
  onRetry,
}: {
  message?: string;
  onRetry?: () => void;
}) {
  return (
    <div className="empty-state">
      <WarningCircle
        size={44}
        weight="regular"
        style={{ color: 'var(--danger)', marginBottom: 10, opacity: 0.85 }}
      />
      <div>{message}</div>
      {onRetry && (
        <div style={{ marginTop: 16 }}>
          <button
            type="button"
            className="tg-btn secondary"
            style={{ width: 'auto', padding: '11px 22px', borderRadius: 999 }}
            onClick={onRetry}
          >
            Повторить
          </button>
        </div>
      )}
    </div>
  );
}
