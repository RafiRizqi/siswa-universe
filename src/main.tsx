import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/bricolage-grotesque';
import '@fontsource-variable/plus-jakarta-sans';
import { injectSpeedInsights } from '@vercel/speed-insights';
import './index.css';
import App from './App.tsx';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

// PWA & Speed Insights: hanya di build produksi biasa (bukan build file tunggal).
if (import.meta.env.PROD && import.meta.env.MODE !== 'artifact') {
  injectSpeedInsights();
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    });
  }
}
