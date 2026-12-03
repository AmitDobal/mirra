import { quizVolt, type QuizVoltReaction } from "../quiz-volt";

const react = (reaction: QuizVoltReaction = "cheer") => quizVolt.react(reaction);

/**
 * Volt on a multi-pick / numeric question: returns `react()` for a one-shot cheer when a
 * value lands (a day ticked, a lift entered, a photo taken). Single-pick screens cheer
 * through `useAutoAdvance` instead.
 */
export const useQuizVolt = () => react;
