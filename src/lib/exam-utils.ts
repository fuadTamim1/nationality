import type { ExamResult, ExamSettings, OptionKey, Question } from "@/lib/types";

export const OPTION_KEYS: OptionKey[] = ["A", "B", "C", "D"];

export function shuffleArray<T>(items: T[]): T[] {
  const cloned = [...items];
  for (let i = cloned.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [cloned[i], cloned[j]] = [cloned[j], cloned[i]];
  }
  return cloned;
}

export function pickRandomQuestions(questions: Question[], count: number): Question[] {
  if (count <= 0) {
    return [];
  }
  return shuffleArray(questions).slice(0, Math.min(count, questions.length));
}

export function shuffleQuestionOptions(question: Question): Question {
  const originalOptions = [...question.options];
  const shuffled = shuffleArray(originalOptions);

  const remapped = shuffled.map((option, index) => ({
    key: OPTION_KEYS[index],
    text: option.text,
    isCorrect: option.key === question.correctOption,
  }));

  const correct = remapped.find((option) => option.isCorrect);

  if (!correct) {
    return question;
  }

  return {
    ...question,
    correctOption: correct.key,
    options: remapped.map(({ key, text }) => ({ key, text })),
  };
}

export function shuffleOptionsForQuestions(questions: Question[]): Question[] {
  return questions.map((question) => shuffleQuestionOptions(question));
}

export function countAnswered(answers: Record<string, OptionKey | null>): number {
  return Object.values(answers).filter((value) => value !== null).length;
}

export function formatSeconds(totalSeconds: number): string {
  const safeSeconds = Math.max(0, totalSeconds);
  const hours = Math.floor(safeSeconds / 3600);
  const minutes = Math.floor((safeSeconds % 3600) / 60);
  const seconds = safeSeconds % 60;

  if (hours > 0) {
    return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  }

  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export function optionLabel(option: OptionKey): string {
  switch (option) {
    case "A":
      return "أ";
    case "B":
      return "ب";
    case "C":
      return "ج";
    case "D":
      return "د";
    default:
      return option;
  }
}

interface BuildExamResultInput {
  settings: ExamSettings;
  questions: Question[];
  answers: Record<string, OptionKey | null>;
  elapsedSeconds: number;
  expired: boolean;
}

export function buildExamResult({
  settings,
  questions,
  answers,
  elapsedSeconds,
  expired,
}: BuildExamResultInput): ExamResult {
  const evaluatedAnswers = questions.map((question) => {
    const selectedOption = answers[question.id] ?? null;
    return {
      questionId: question.id,
      selectedOption,
      isCorrect: selectedOption === question.correctOption,
    };
  });

  const score = evaluatedAnswers.filter((answer) => answer.isCorrect).length;

  return {
    id: `attempt-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    createdAt: new Date().toISOString(),
    score,
    total: questions.length,
    elapsedSeconds: Math.max(0, Math.round(elapsedSeconds)),
    expired,
    settings,
    answers: evaluatedAnswers,
    questions,
  };
}
