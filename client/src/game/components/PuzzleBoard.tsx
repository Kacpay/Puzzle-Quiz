import { useCallback } from 'react';
import { StyleSheet, View } from 'react-native';

import type { Board } from '../../models/content';
import { gameStyles, type GameTheme } from '../gameTheme';
import { PuzzlePiece } from './PuzzlePiece';

type Props = {
  grid: Board['grid'];
  pieceIds: readonly number[];
  revealedPieceIds: readonly number[];
  flashPieceId?: number;
  flashDuration: number;
  highlighted?: boolean;
  registerField: (fieldId: number, view: View | null) => void;
  size: number;
  theme: GameTheme;
};

export function PuzzleBoard({
  grid, pieceIds, revealedPieceIds, flashPieceId, flashDuration, highlighted, registerField, size, theme,
}: Props) {
  return (
    <View
      style={[
        gameStyles.glass,
        styles.board,
        { width: size, backgroundColor: theme.glass, borderColor: theme.border },
      ]}
    >
      {Array.from({ length: grid.rows }, (_, row) => (
        <View key={row} style={styles.row}>
          {pieceIds.slice(row * grid.columns, (row + 1) * grid.columns).map((pieceId) => (
            <PuzzleField
              key={pieceId}
              pieceId={pieceId}
              revealed={revealedPieceIds.includes(pieceId)}
              flashDuration={pieceId === flashPieceId ? flashDuration : undefined}
              registerField={registerField}
              theme={theme}
            />
          ))}
        </View>
      ))}
      {highlighted && (
        <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.highlightedFrame, { borderColor: theme.accent }]} />
      )}
    </View>
  );
}

type FieldProps = Pick<Props, 'registerField' | 'theme'> & {
  pieceId: number;
  revealed: boolean;
  flashDuration?: number;
};

function PuzzleField({ pieceId, revealed, registerField, flashDuration, theme }: FieldProps) {
  const ref = useCallback((view: View | null) => registerField(pieceId, view), [pieceId, registerField]);
  return (
    <View ref={ref} collapsable={false} style={styles.field}>
      {revealed ? (
        <PuzzlePiece pieceId={pieceId} theme={theme} flashDuration={flashDuration} />
      ) : (
        <View
          accessible
          accessibilityLabel={`Zakryte pole ${pieceId + 1}`}
          style={[styles.covered, { backgroundColor: theme.emptyField, borderColor: theme.highlight }]}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  board: { aspectRatio: 1, alignSelf: 'center', padding: 9, gap: 6 },
  highlightedFrame: { borderRadius: 17, borderWidth: 2 },
  row: { flex: 1, flexDirection: 'row', gap: 6 },
  field: { flex: 1 },
  covered: { flex: 1, borderRadius: 10, borderWidth: 1 },
});
