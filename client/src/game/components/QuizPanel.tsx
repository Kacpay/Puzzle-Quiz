import { StyleSheet, Text, View } from 'react-native';

import { BrassButton } from '../../components/BrassButton';
import { brassColors, colors } from '../../config/theme';
import type { Question } from '../../models/content';
import type { GameAnswer } from '../../models/game';
import type { GameTheme } from '../gameTheme';
import type { AnswerFeedback } from '../useGameSession';

const letters = ['A', 'B', 'C'] as const;

type Props = {
  question: Question;
  onAnswer: (answer: GameAnswer) => void;
  theme: GameTheme;
  feedback?: AnswerFeedback;
  disabled?: boolean;
};

export function QuizPanel({ question, onAnswer, theme, feedback, disabled }: Props) {
  const locked = disabled || !!feedback;
  return (
    <View style={styles.quiz}>
      <Text style={styles.question}>{question.text}</Text>
      {question.options.map((option, index) => {
        const selected = feedback?.optionId === option.id ? feedback : undefined;
        return (
          <BrassButton
            key={option.id}
            accessibilityState={{ disabled: locked, selected: !!selected }}
            disabled={locked}
            onPress={() => onAnswer(option.id)}
            palette={theme.buttons}
            feedback={selected ? (selected.correct ? 'correct' : 'incorrect') : undefined}
            style={styles.option}
          >
            <Text style={[styles.letter, { color: theme.buttons.highlight }]}>{letters[index]}</Text>
            <Text style={styles.label}>{option.label}</Text>
            {selected && (
              <Text
                accessibilityLabel={selected.correct ? 'Poprawna odpowiedź' : 'Błędna odpowiedź'}
                accessibilityLiveRegion="polite"
                style={styles.mark}
              >
                {selected.correct ? '✓' : '✕'}
              </Text>
            )}
          </BrassButton>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  quiz: { gap: 8 },
  question: { color: colors.text, fontSize: 19, fontWeight: '700' },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
    minHeight: 44,
    borderRadius: 10,
  },
  letter: { fontSize: 15, fontWeight: '800' },
  label: { flex: 1, color: brassColors.text, fontSize: 15, fontWeight: '600' },
  mark: { color: brassColors.highlightedText, fontSize: 16, fontWeight: '800' },
});
