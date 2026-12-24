import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import puzzleIcon from '../../../assets/icons/puzzle.png';
import { brassColors, colors } from '../../config/theme';
import type { Question } from '../../models/content';
import type { GameAnswer } from '../../models/game';
import type { GameTheme } from '../gameTheme';
import type { AnswerFeedback } from '../useGameSession';

const letters = ['A', 'B', 'C', 'D', 'E'] as const;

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
      {questions.map((question, questionIndex) => {
        const expanded = question.id === expandedQuestionId;
        const showDivider = !expanded && questionIndex < questions.length - 1 &&
          questions[questionIndex + 1].id !== expandedQuestionId;
        return (
          <View key={question.id}>
            <View style={[styles.questionGroup, expanded && { backgroundColor: theme.highlight }]}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${question.text} Liczba odsłanianych puzzli: ${question.piecesToReveal}.`}
                accessibilityState={{ disabled: locked, expanded }}
                disabled={locked}
                onPress={() => onToggleQuestion(question.id)}
                style={({ pressed }) => [styles.questionButton, pressed && { backgroundColor: theme.highlight }]}
              >
                <Text style={[styles.question, expanded && { color: theme.accent }]}>{question.text}</Text>
                <View style={styles.reward}>
                  <Image accessible={false} source={puzzleIcon} style={[styles.rewardIcon, { tintColor: theme.accent }]} />
                  <Text accessible={false} style={[styles.rewardText, { color: theme.accent }]}>{question.piecesToReveal}</Text>
                </View>
                <Text accessible={false} style={[styles.indicator, { color: theme.accent }]}>{expanded ? '⌃' : '⌄'}</Text>
              </Pressable>
              {expanded && (
                <View style={styles.options}>
                  {question.options.map((option, index) => {
                    const selected = feedback?.questionId === question.id && feedback.optionId === option.id ? feedback : undefined;
                    return (
                      <View key={option.id}>
                        {index > 0 && <View style={styles.divider} />}
                        <Pressable
                          accessibilityRole="button"
                          accessibilityState={{ disabled: locked, selected: !!selected }}
                          disabled={locked}
                          onPress={() => onAnswer(question.id, option.id)}
                          style={({ pressed }) => [
                            styles.option,
                            pressed && { backgroundColor: theme.highlight },
                            selected && { backgroundColor: brassColors[selected.correct ? 'correct' : 'incorrect'][0] },
                          ]}
                        >
                          <Text style={[styles.letter, { color: theme.accent }]}>{letters[index]}.</Text>
                          <Text style={[styles.label, { color: theme.answerText }]}>{option.label}</Text>
                          {selected && (
                            <Text
                              accessibilityLabel={selected.correct ? 'Poprawna odpowiedź' : 'Błędna odpowiedź'}
                              accessibilityLiveRegion="polite"
                              style={styles.mark}
                            >
                              {selected.correct ? '✓' : '✕'}
                            </Text>
                          )}
                        </Pressable>
                      </View>
                    );
                  })}
                </View>
              )}
            </View>
            {showDivider && <View style={styles.divider} />}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  quiz: { gap: 2 },
  questionGroup: { borderRadius: 10, overflow: 'hidden' },
  questionButton: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10, minHeight: 44 },
  question: { flex: 1, color: colors.text, fontSize: 16, fontWeight: '700' },
  indicator: { fontSize: 20, fontWeight: '700' },
  reward: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  rewardIcon: { width: 18, height: 18 },
  rewardText: { fontSize: 14, fontWeight: '700' },
  options: { paddingLeft: 18, paddingRight: 10, paddingBottom: 8 },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: 'rgba(255, 255, 255, 0.17)' },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
    minHeight: 44,
    borderRadius: 6,
  },
  letter: { fontSize: 15, fontWeight: '800' },
  label: { flex: 1, fontSize: 15, fontWeight: '500' },
  mark: { color: brassColors.highlightedText, fontSize: 16, fontWeight: '800' },
});
