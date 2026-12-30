import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import {ErrorBoundary} from './components/ErrorBoundary';
import {NativeAuthBridge} from './components/NativeAuthBridge';
import './index.css';

const params = new URLSearchParams(window.location.search);
const isNativeAuthBridge = params.get('native_auth') === '1';
const bridgeIntent = params.get('intent') === 'admin' ? 'admin' : 'teacher';
const bridgeState = params.get('state') || '';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      {isNativeAuthBridge ? (
        <NativeAuthBridge intent={bridgeIntent} stateParam={bridgeState} />
      ) : (
        <App />
      )}
    </ErrorBoundary>
  </StrictMode>,
);

if (
  import.meta.env.PROD &&
  'serviceWorker' in navigator &&
  window.location.protocol !== 'capacitor:' &&
  window.location.protocol !== 'ionic:' &&
  window.location.protocol !== 'file:'
) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('./sw.js')
      .then((reg) => {
        reg.addEventListener('updatefound', () => {
          const newWorker = reg.installing;
          if (!newWorker) return;
          newWorker.addEventListener('statechange', () => {
            if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
              window.dispatchEvent(new CustomEvent('app:sw-update-ready'));
            }
          });
        });
      })
      .catch(() => {});
  });
}

