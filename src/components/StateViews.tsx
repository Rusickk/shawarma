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

export function MenuSkeleton() {
  return (
    <div className="menu-grid" aria-busy="true" aria-label="Загрузка меню">
      {[1, 2, 3, 4].map((n) => (
        <div key={n} className="skeleton-card">
          <div className="skeleton-media" />
          <div className="skeleton-row">
            <div className="skeleton-line w-60" />
            <div className="skeleton-line w-25" />
          </div>
        </div>
      ))}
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
    <div className="tg-group">
      <div className="empty-state">
        <WarningCircle size={32} weight="regular" style={{ color: 'var(--danger)', marginBottom: 8 }} />
        <div>{message}</div>
        {onRetry && (
          <div style={{ marginTop: 14 }}>
            <button type="button" className="tg-btn secondary" onClick={onRetry}>
              Повторить
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
