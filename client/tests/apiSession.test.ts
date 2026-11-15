import { afterEach, expect, it, vi } from 'vitest';
vi.mock('react-native', () => ({ Platform: { OS: 'android' } }));
afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); vi.resetModules(); });
it('stops a synchronization after switching account instead of sending more requests', async () => {
  const { apiClient } = await import('../src/services/api/client');
  const sessionA = { userId: 'A', accessToken: 'token-A' };
  const sessionB = { userId: 'B', accessToken: 'token-B' };
  const tokens: Array<string | null> = [];
  vi.stubGlobal('fetch', vi.fn(async (_url: string, init: RequestInit) => {
    tokens.push(new Headers(init.headers).get('Authorization'));
    apiClient.setSession(sessionB);
    return new Response('{}', { status: 200 });
  }));
  apiClient.setSession(sessionA);
  await expect(apiClient.syncProgress({ completed_boards: [{ board_id: 'one' }, { board_id: 'two' }], points: [] }, sessionA)).rejects.toThrow();
  expect(tokens).toEqual(['Bearer token-A']);
});

it('times out a stalled request so a later synchronization can retry', async () => {
  vi.useFakeTimers();
  const { apiClient } = await import('../src/services/api/client');
  vi.stubGlobal('fetch', vi.fn((_url: string, init: RequestInit) => new Promise((_resolve, reject) => {
    init.signal?.addEventListener('abort', () => reject(new Error('aborted')));
  })));
  apiClient.setSession({ userId: 'A', accessToken: 'token-A' });
  const operation = apiClient.getProgress({ userId: 'A', accessToken: 'token-A' });
  const rejected = expect(operation).rejects.toThrow('Nie można połączyć');
  await vi.advanceTimersByTimeAsync(15000);
  await rejected;
  expect(vi.getTimerCount()).toBe(0);
});
