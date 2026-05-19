import type { ExamResult, Flashcard, FlashcardLevel } from "@/lib/types";

const ATTEMPTS_KEY = "exam-portal-attempts";
const FLASHCARDS_KEY = "exam-portal-flashcards";

function canUseStorage(): boolean {
  return typeof window !== "undefined";
}

function readFromStorage<T>(key: string, fallback: T): T {
  if (!canUseStorage()) {
    return fallback;
  }

  const rawValue = window.localStorage.getItem(key);
  if (!rawValue) {
    return fallback;
  }

  try {
    return JSON.parse(rawValue) as T;
  } catch {
    return fallback;
  }
}

function writeToStorage<T>(key: string, value: T): void {
  if (!canUseStorage()) {
    return;
  }

  window.localStorage.setItem(key, JSON.stringify(value));
}

export function getAttempts(): ExamResult[] {
  return readFromStorage<ExamResult[]>(ATTEMPTS_KEY, []);
}

export function saveAttempt(result: ExamResult): void {
  const current = getAttempts();
  const next = [result, ...current].slice(0, 30);
  writeToStorage(ATTEMPTS_KEY, next);
}

export function getFlashcards(): Flashcard[] {
  return readFromStorage<Flashcard[]>(FLASHCARDS_KEY, []);
}

export function saveFlashcards(cards: Flashcard[]): void {
  writeToStorage(FLASHCARDS_KEY, cards);
}

function downgradeLevel(level: FlashcardLevel): FlashcardLevel {
  if (level === "mastered") {
    return "learning";
  }
  return level;
}

export function addIncorrectToFlashcards(result: ExamResult): Flashcard[] {
  const currentCards = getFlashcards();
  const cardByQuestionId = new Map(currentCards.map((card) => [card.questionId, card]));

  const wrongAnswers = new Set(
    result.answers.filter((answer) => !answer.isCorrect).map((answer) => answer.questionId),
  );

  const nextCards = [...currentCards];

  for (const question of result.questions) {
    if (!wrongAnswers.has(question.id)) {
      continue;
    }

    const existing = cardByQuestionId.get(question.id);

    if (existing) {
      const updated: Flashcard = {
        ...existing,
        level: downgradeLevel(existing.level),
        reviewCount: existing.reviewCount + 1,
        updatedAt: new Date().toISOString(),
      };

      const index = nextCards.findIndex((card) => card.questionId === question.id);
      if (index >= 0) {
        nextCards[index] = updated;
      }
      continue;
    }

    nextCards.push({
      id: `flash-${question.id}`,
      questionId: question.id,
      prompt: question.question,
      options: question.options,
      correctOption: question.correctOption,
      explanation: question.explanation,
      topic: question.topic,
      difficulty: question.difficulty,
      level: "new",
      reviewCount: 1,
      updatedAt: new Date().toISOString(),
    });
  }

  saveFlashcards(nextCards);
  return nextCards;
}
