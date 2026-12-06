import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App.tsx';
import { initTelegramApp, isTelegramEnv } from './lib/telegram.ts';

async function start() {
  if (import.meta.env.DEV && !isTelegramEnv()) {
    const { setupMock } = await import('./dev/mock');
    setupMock();
  }

  initTelegramApp();

  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>
  );
}

void start();
