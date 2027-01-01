import { useRef, type ComponentRef } from 'react';
import { StyleSheet, Text, View, type GestureResponderEvent, type ImageRequireSource } from 'react-native';

import { colors } from '../../config/theme';
import { PuzzlePiece } from './PuzzlePiece';
import type { GameTheme } from '../gameTheme';
import type { PuzzlePoint } from '../usePuzzleDrag';

type Props = {
  pieceIds: readonly number[];
  pieceImages?: readonly ImageRequireSource[];
  theme: GameTheme;
  hiddenPieceId?: number;
  disabled: boolean;
  onStart: (id: number, source: ComponentRef<typeof View>, point: PuzzlePoint) => void;
  onMove: (id: number, point: PuzzlePoint) => void;
  onRelease: (id: number, point: PuzzlePoint) => void;
  onCancel: () => void;
};

export function PuzzleTray({ pieceIds, pieceImages, hiddenPieceId, ...pieceProps }: Props) {
  if (pieceIds.length === 0) {
    return <Text style={styles.empty}>Wszystkie puzzle są na układance.</Text>;
  }

  return (
    <View style={styles.tray}>
      {pieceIds.map((pieceId) => (
        <TrayPiece
          key={pieceId}
          pieceId={pieceId}
          image={pieceImages?.[pieceId]}
          hidden={pieceId === hiddenPieceId}
          {...pieceProps}
        />
      ))}
    </View>
  );
}

// usePuzzleDrag porównuje pozycję palca i pomiary pól w tym samym układzie współrzędnych.
function touchPoint({ nativeEvent }: GestureResponderEvent): PuzzlePoint {
  return { x: nativeEvent.pageX, y: nativeEvent.pageY };
}

function TrayPiece({
  pieceId, image, hidden, theme, disabled, onStart, onMove, onRelease, onCancel,
}: Omit<Props, 'pieceIds' | 'pieceImages' | 'hiddenPieceId'> & {
  pieceId: number;
  image?: ImageRequireSource;
  hidden: boolean;
}) {
  const source = useRef<ComponentRef<typeof View>>(null);
  return (
    <View
      ref={source}
      collapsable={false}
      onStartShouldSetResponder={(event) => !disabled && event.nativeEvent.touches.length === 1}
      onResponderGrant={(event) => {
        if (source.current) onStart(pieceId, source.current, touchPoint(event));
        return true;
      }}
      onResponderStart={(event) => {
        if (event.nativeEvent.touches.length > 1) onCancel();
      }}
      onResponderMove={(event) => onMove(pieceId, touchPoint(event))}
      onResponderRelease={(event) => onRelease(pieceId, touchPoint(event))}
      onResponderTerminate={onCancel}
      onResponderTerminationRequest={() => false}
      accessibilityElementsHidden={hidden}
      importantForAccessibility={hidden ? 'no-hide-descendants' : 'auto'}
      style={[styles.slot, hidden && styles.hidden]}
    >
      <PuzzlePiece pieceId={pieceId} image={image} theme={theme} />
    </View>
  );
}

const styles = StyleSheet.create({
  tray: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8 },
  slot: { width: 64, aspectRatio: 1 },
  hidden: { opacity: 0 },
  empty: { color: colors.muted, textAlign: 'center' },
});
