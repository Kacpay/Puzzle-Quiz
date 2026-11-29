import { AppState } from 'react-native';
import { captureSessionState } from '../account/session';
import { synchronizeProgress } from './syncProgress';

/**
 * Ponawia synchronizację konta w aktywnej aplikacji, także po jej powrocie na pierwszy plan.
 * Zwraca funkcję, która zatrzymuje ponawianie i usuwa nasłuch zmiany stanu aplikacji.
 */
export function startProgressSync(): () => void {
  let active = AppState.currentState == null || AppState.currentState === 'active';
  let stopped = false;
  let running = false;
  const run = async () => {
    if (!active || stopped || running) return;
    running = true;
    try {
      const session = captureSessionState().session;
      if (session && active && !stopped) await synchronizeProgress(session);
    } catch {
      // W razie błędu wpisy pozostają w kolejce do następnej próby.
    } finally { running = false; }
  };
  const subscription = AppState.addEventListener('change', state => {
    active = state === 'active';
    if (active) void run();
  });
  const timer = setInterval(() => { void run(); }, 30000);
  void run();
  return () => {
    stopped = true;
    clearInterval(timer);
    subscription.remove();
  };
}
