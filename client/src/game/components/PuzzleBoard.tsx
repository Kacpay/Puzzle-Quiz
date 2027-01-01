import { useCallback, type ComponentRef } from 'react';
import { StyleSheet, View, type ImageRequireSource } from 'react-native';

import type { Board } from '../../models/content';
import { gameStyles, type GameTheme } from '../gameTheme';
import { PuzzlePiece } from './PuzzlePiece';

type Props = {
  grid: Board['grid'];
  pieceIds: readonly number[];
  pieceImages?: Board['pieceImages'];
  revealedPieceIds: readonly number[];
  flashPieceIds?: readonly number[];
  flashDuration: number;
  highlighted?: boolean;
  registerField: (fieldId: number, view: ComponentRef<typeof View> | null) => void;
  size: number;
  theme: GameTheme;
};

export function PuzzleBoard({
  grid, pieceIds, pieceImages, revealedPieceIds, flashPieceIds, flashDuration, highlighted, registerField, size, theme,
}: Props) {
  // Fragmenty ilustracji muszą stykać się krawędziami po ułożeniu.
  const hasImage = pieceImages !== undefined;
  return (
    <View
      style={[
        gameStyles.glass,
        styles.board,
        !hasImage && styles.placeholderSpacing,
        { width: size, backgroundColor: theme.glass, borderColor: theme.border },
      ]}
    >
      {Array.from({ length: grid.rows }, (_, row) => (
        <View key={row} style={[styles.row, !hasImage && styles.placeholderSpacing]}>
          {pieceIds.slice(row * grid.columns, (row + 1) * grid.columns).map((pieceId) => (
            <PuzzleField
              key={pieceId}
              pieceId={pieceId}
              image={pieceImages?.[pieceId]}
              revealed={revealedPieceIds.includes(pieceId)}
              flashDuration={flashPieceIds?.includes(pieceId) ? flashDuration : undefined}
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
  image?: ImageRequireSource;
  revealed: boolean;
  flashDuration?: number;
};

function PuzzleField({ pieceId, image, revealed, registerField, flashDuration, theme }: FieldProps) {
  const ref = useCallback((view: ComponentRef<typeof View> | null) => registerField(pieceId, view), [pieceId, registerField]);
  return (
    <View ref={ref} collapsable={false} style={styles.field}>
      {revealed ? (
        <PuzzlePiece pieceId={pieceId} image={image} theme={theme} flashDuration={flashDuration} />
      ) : (
        <View
          accessible
          accessibilityLabel={`Zakryte pole ${pieceId + 1}`}
          style={[
            styles.covered,
            image === undefined && styles.roundedField,
            { backgroundColor: theme.emptyField, borderColor: theme.highlight },
          ]}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  board: { aspectRatio: 1, alignSelf: 'center', padding: 9 },
  highlightedFrame: { borderRadius: 17, borderWidth: 2 },
  row: { flex: 1, flexDirection: 'row' },
  placeholderSpacing: { gap: 6 },
  field: { flex: 1 },
  covered: { flex: 1, borderWidth: 1 },
  roundedField: { borderRadius: 10 },
});
