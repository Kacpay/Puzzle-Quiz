import { AppState } from 'react-native';
import { captureSessionState } from '../account/session';
import { synchronizeProgress } from './syncProgress';

// Foreground polling also retries after connectivity returns, without relying on internet reachability probes.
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
      // Offline, expired session or server failure: retain pending data until the next attempt.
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
