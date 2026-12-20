import {createRoot} from 'react-dom/client';
import {registerSW} from 'virtual:pwa-register';
import App from './App.tsx';
import {ErrorBoundary} from './ui/ErrorBoundary.tsx';
import './index.css';

if (
  typeof window !== 'undefined' &&
  !(window as unknown as {Capacitor?: {isNativePlatform?: () => boolean}}).Capacitor?.isNativePlatform?.()
) {
  try {
    registerSW({
      immediate: true,
      onRegisterError(error) {
        console.warn('Offline service worker registration skipped:', error);
      },
    });
  } catch (error) {
    console.warn('Offline service worker unavailable:', error);
  }
}

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>
);
