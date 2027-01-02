import { useEffect, useState } from 'react';

import { useSession } from '../account/SessionProvider';
import { captureSessionState, isCurrentSessionState } from '../account/session';
import type { LocalProgress } from '../models/progress';
import { GUEST_ACCOUNT_ID, localProgressStore } from './progressStore';
import { synchronizeProgress } from './syncProgress';

/** Odczytuje postęp lokalny i odświeża go po zapisach, niezależnie od dostępności sieci. */
export function usePlayerProgress() {
  const { session, isGuest } = useSession();
  const [read, setRead] = useState<{
    identity: ReturnType<typeof captureSessionState>;
    progress: LocalProgress | null;
    errorMessage: string;
  } | null>(null);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const identity = captureSessionState();
    const accountId = identity.session?.userId ?? GUEST_ACCOUNT_ID;
    let active = true;
    let readVersion = 0;
    const current = () => active && isCurrentSessionState(identity);

    async function refresh() {
      const version = ++readVersion;
      try {
        const local = await localProgressStore.get(accountId);
        // Późniejszy odczyt po zapisie ma pierwszeństwo przed wcześniejszym wynikiem.
        if (current() && version === readVersion) {
          setRead({ identity, progress: local, errorMessage: '' });
        }
      } catch {
        if (current() && version === readVersion) {
          setRead(previous => ({
            identity,
            progress: previous?.identity === identity ? previous.progress : null,
            errorMessage: 'Nie udało się odczytać postępu.',
          }));
        }
      }
    }

    setRead(previous => previous?.identity === identity ? { ...previous, errorMessage: '' } : null);
    const unsubscribe = localProgressStore.subscribe(accountId, () => { void refresh(); });
    void refresh();
    // Sieć nie blokuje lokalnego odczytu; progressStore powiadomi hook po scaleniu danych.
    if (identity.session) void synchronizeProgress(identity.session).catch(() => undefined);

    return () => {
      active = false;
      unsubscribe();
    };
  }, [session, isGuest, retry]);

  // Zmiana sesji unieważnia poprzedni odczyt już podczas renderowania, przed uruchomieniem efektu.
  const currentRead = read && isCurrentSessionState(read.identity) ? read : null;
  return {
    progress: currentRead?.progress ?? null,
    errorMessage: currentRead?.errorMessage ?? '',
    retry: () => setRetry(value => value + 1),
  };
}
