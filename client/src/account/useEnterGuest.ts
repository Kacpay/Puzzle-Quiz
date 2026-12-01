import { useEffect, useState } from 'react';
import { useRouter } from 'expo-router';
import { Keyboard } from 'react-native';

import { useSession } from './SessionProvider';

export function useEnterGuest() {
  const router = useRouter();
  const { access, enterGuest } = useSession();
  const [isEnteringGuest, setIsEnteringGuest] = useState(false);

  // SessionProvider musi najpierw dopuścić trasę kategorii do chronionego stosu.
  useEffect(() => {
    if (isEnteringGuest && access.main) {
      setIsEnteringGuest(false);
      router.push('/categories');
    }
  }, [isEnteringGuest, access.main, router]);

  return () => {
    Keyboard.dismiss();
    setIsEnteringGuest(true);
    enterGuest();
  };
}
