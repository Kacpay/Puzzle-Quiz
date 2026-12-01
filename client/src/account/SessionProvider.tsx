import { createContext, useContext, useEffect, useSyncExternalStore, type PropsWithChildren } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';

import { PrimaryButton } from '../components/PrimaryButton';
import { colors, commonStyles } from '../config/theme';
import { sessionNavigation, sessionRouteAccess } from './session';

const SessionContext = createContext<ReturnType<typeof sessionNavigation.getSnapshot> | null>(null);

export function SessionProvider({ children }: PropsWithChildren) {
  const state = useSyncExternalStore(
    sessionNavigation.subscribe, sessionNavigation.getSnapshot, sessionNavigation.getServerSnapshot,
  );
  useEffect(() => { void sessionNavigation.restore(); }, []);

  if (state.status !== 'ready') {
    return (
      <View style={commonStyles.screen}>
        {state.status === 'loading' ? <ActivityIndicator color={colors.primary} /> : (
          <>
            <Text style={{ color: colors.danger }}>{state.error}</Text>
            <PrimaryButton label="Ponów odczyt sesji" onPress={() => { void sessionNavigation.restore(); }} />
          </>
        )}
      </View>
    );
  }
  return <SessionContext.Provider value={state}>{children}</SessionContext.Provider>;
}

export function useSession() {
  const state = useContext(SessionContext);
  if (!state) throw new Error('useSession requires SessionProvider.');
  return {
    ...state,
    access: sessionRouteAccess(state),
    enterGuest: sessionNavigation.enterGuest,
    leaveGuest: sessionNavigation.leaveGuest,
  };
}
