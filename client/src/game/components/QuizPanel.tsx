import { StyleSheet, Text, View } from 'react-native';

import { BrassButton } from '../../components/BrassButton';
import { brassColors, colors } from '../../config/theme';
import type { Question } from '../../models/content';
import type { GameAnswer } from '../../models/game';
import type { GameTheme } from '../gameTheme';
import type { AnswerFeedback } from '../useGameSession';

const letters = ['A', 'B', 'C'] as const;

type Props = {
  questions: readonly Question[];
  expandedQuestionId?: string;
  onToggleQuestion: (questionId: string) => void;
  onAnswer: (questionId: string, answer: GameAnswer) => void;
  theme: GameTheme;
  feedback?: AnswerFeedback;
  disabled?: boolean;
};

export function QuizPanel({ questions, expandedQuestionId, onToggleQuestion, onAnswer, theme, feedback, disabled }: Props) {
  const locked = disabled || !!feedback;
  return (
    <View style={styles.quiz}>
      {questions.map((question) => {
        const expanded = question.id === expandedQuestionId;
        return (
          <View key={question.id} style={styles.questionGroup}>
            <BrassButton
              accessibilityState={{ disabled: locked, expanded }}
              disabled={locked}
              onPress={() => onToggleQuestion(question.id)}
              palette={theme.buttons}
              emphasized={expanded}
              style={styles.questionButton}
            >
              <Text style={styles.question}>{question.text}</Text>
              <Text accessible={false} style={[styles.indicator, { color: theme.buttons.highlight }]}>{expanded ? '⌃' : '⌄'}</Text>
            </BrassButton>
            {expanded && (
              <View style={styles.options}>
                {question.options.map((option, index) => {
                  const selected = feedback?.questionId === question.id && feedback.optionId === option.id ? feedback : undefined;
                  return (
                    <BrassButton
                      key={option.id}
                      accessibilityState={{ disabled: locked, selected: !!selected }}
                      disabled={locked}
                      onPress={() => onAnswer(question.id, option.id)}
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
            )}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  quiz: { gap: 8 },
  questionGroup: { gap: 6 },
  questionButton: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10, minHeight: 44 },
  question: { flex: 1, color: colors.text, fontSize: 16, fontWeight: '700' },
  indicator: { fontSize: 20, fontWeight: '700' },
  options: { gap: 6, paddingHorizontal: 6 },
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
