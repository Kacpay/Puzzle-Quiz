import { useCallback, useRef, useState, type ComponentRef } from 'react';
import { Animated, AppState, type View } from 'react-native';
import { useFocusEffect } from 'expo-router';

import { captureSessionState, isCurrentSessionState, sessionNavigation } from '../account/session';

export type PuzzlePoint = { x: number; y: number };
type Rect = PuzzlePoint & { width: number; height: number };
type Drag = {
  pieceId: number;
  point: PuzzlePoint;
  origin?: Rect;
  root?: Rect;
  offset?: PuzzlePoint;
  phase: 'dragging' | 'dropping' | 'returning';
};

function measure(view: ComponentRef<typeof View> | null): Promise<Rect | undefined> {
  if (!view) return Promise.resolve(undefined);
  return new Promise((resolve) => {
    view.measure((_x, _y, width, height, pageX, pageY) =>
      resolve(width > 0 && height > 0 ? { x: pageX, y: pageY, width, height } : undefined),
    );
  });
}

/**
 * Przelicza położenie palca na pozycję przeciąganego puzzla i na pole docelowe.
 * onDrop powinno zwrócić true po odsłonięciu pola. Wynik false powoduje animację powrotu puzzla.
 */
export function usePuzzleDrag(onDrop: (pieceId: number, fieldId: number) => boolean) {
  const rootRef = useRef<ComponentRef<typeof View>>(null);
  const fields = useRef(new Map<number, ComponentRef<typeof View>>());
  const active = useRef<Drag | null>(null);
  const focused = useRef(false);
  const player = useRef(captureSessionState()).current;
  const [position] = useState(() => new Animated.ValueXY());
  const [pieceId, setPieceId] = useState<number>();
  const [overlay, setOverlay] = useState<Pick<Rect, 'width' | 'height'>>();

  const cancel = useCallback(() => {
    if (!active.current) return;
    active.current = null;
    position.stopAnimation();
    setOverlay(undefined);
    setPieceId(undefined);
  }, [position]);

  useFocusEffect(useCallback(() => {
    focused.current = true;
    const appState = AppState.addEventListener('change', (state) => {
      if (state !== 'active') cancel();
    });
    const appBlur = AppState.addEventListener('blur', cancel);
    const identity = sessionNavigation.subscribe(() => {
      if (!isCurrentSessionState(player)) cancel();
    });
    return () => {
      focused.current = false;
      appState.remove();
      appBlur.remove();
      identity();
      cancel();
    };
  }, [cancel, player]));

  const registerField = useCallback((fieldId: number, view: ComponentRef<typeof View> | null) => {
    if (view) fields.current.set(fieldId, view);
    else fields.current.delete(fieldId);
  }, []);

  function updatePosition(drag: Drag) {
    if (!drag.root || !drag.offset) return;
    position.setValue({
      x: drag.point.x - drag.root.x - drag.offset.x,
      y: drag.point.y - drag.root.y - drag.offset.y,
    });
  }

  function start(id: number, source: ComponentRef<typeof View>, point: PuzzlePoint) {
    if (active.current || !focused.current || !isCurrentSessionState(player)) return;
    if (AppState.currentState !== null && AppState.currentState !== 'active') return;

    const drag: Drag = { pieceId: id, point, phase: 'dragging' };
    active.current = drag;
    setPieceId(id);
    void Promise.all([measure(rootRef.current), measure(source)]).then(([root, origin]) => {
      if (active.current !== drag) return;
      if (!root || !origin) {
        cancel();
        return;
      }
      drag.root = root;
      drag.origin = origin;
      drag.offset = { x: point.x - origin.x, y: point.y - origin.y };
      updatePosition(drag);
      setOverlay({ width: origin.width, height: origin.height });
    });
  }

  function move(id: number, point: PuzzlePoint) {
    const drag = active.current;
    if (!drag || drag.pieceId !== id || drag.phase !== 'dragging') return;
    drag.point = point;
    updatePosition(drag);
  }

  async function release(id: number, point: PuzzlePoint) {
    const drag = active.current;
    if (!drag || drag.pieceId !== id || drag.phase !== 'dragging') return;
    const { root, origin } = drag;
    if (!root || !origin) {
      cancel();
      return;
    }
    drag.phase = 'dropping';
    drag.point = point;
    updatePosition(drag);
    const targets = await Promise.all(
      Array.from(fields.current, async ([fieldId, view]) => ({ fieldId, rect: await measure(view) })),
    );
    // Pomiary mogą wrócić po anulowaniu gestu. Taki wynik nie trafia do useGameSession.
    if (active.current !== drag) return;
    if (!focused.current || !isCurrentSessionState(player)) {
      cancel();
      return;
    }
    const target = targets.find(({ rect }) => rect &&
      point.x >= rect.x && point.x < rect.x + rect.width &&
      point.y >= rect.y && point.y < rect.y + rect.height);
    if (target && onDrop(drag.pieceId, target.fieldId)) {
      cancel();
      return;
    }

    drag.phase = 'returning';
    Animated.timing(position, {
      toValue: { x: origin.x - root.x, y: origin.y - root.y },
      duration: 180,
      useNativeDriver: true,
      isInteraction: false,
    }).start(() => {
      if (active.current === drag) cancel();
    });
  }

  return {
    rootRef,
    registerField,
    pieceId,
    overlay,
    overlayTransform: position.getTranslateTransform(),
    isActive: () => active.current !== null,
    start,
    move,
    release,
    cancel,
  };
}
