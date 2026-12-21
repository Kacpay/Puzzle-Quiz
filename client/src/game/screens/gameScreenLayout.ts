import { successBoardCenter } from '../../config/gameConfig';

type BoardSizeInput = {
  width: number;
  usableHeight: number;
  headerHeight: number;
  insets: { left: number; right: number };
};

export const screenHorizontalPadding = 8;
export const screenVerticalPadding = 12;
export const screenGap = 12;
const minimumActivityHeight = 160;

/** Wyznacza nieujemny rozmiar kwadratowej układanki, zachowując miejsce na panel aktywności i prezentację wygranej. */
export function calculateBoardSize({ width, usableHeight, headerHeight, insets }: BoardSizeInput): number {
  const widthLimit = width - insets.left - insets.right - 2 * screenHorizontalPadding;
  // Obszar pod nagłówkiem musi pomieścić także przełącznik i przewijaną część panelu.
  const activityPanelLimit = usableHeight - headerHeight - minimumActivityHeight - 2 * (screenVerticalPadding + screenGap);
  const successPositionLimit = 2 * (usableHeight * successBoardCenter - screenVerticalPadding);

  return Math.max(0, Math.min(widthLimit, activityPanelLimit, successPositionLimit));
}
