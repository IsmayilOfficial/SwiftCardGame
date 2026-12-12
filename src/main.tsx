import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App';

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
};

declare global {
  interface Window {
    deferredSwiftInstall?: InstallPromptEvent;
  }
}

window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();
  window.deferredSwiftInstall = event as InstallPromptEvent;
  window.dispatchEvent(new Event('swiftcard-prompt-available'));
});

window.addEventListener('swiftcard-install', async () => {
  const prompt = window.deferredSwiftInstall;
  if (!prompt) return;
  await prompt.prompt();
  await prompt.userChoice;
  window.deferredSwiftInstall = undefined;
  window.dispatchEvent(new Event('swiftcard-prompt-used'));
});

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    void navigator.serviceWorker.register('/sw.js').catch(() => {
      // Offline support is progressive enhancement; the game still works online.
    });
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
