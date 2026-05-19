export type OptionKey = "A" | "B" | "C" | "D";

export type Difficulty = "سهل" | "متوسط" | "صعب";

export type ExplanationMode = "afterExam" | "afterEach";

export interface QuestionOption {
  key: OptionKey;
  text: string;
}

export interface Question {
  id: string;
  question: string;
  options: QuestionOption[];
  correctOption: OptionKey;
  explanation: string;
  topic: string;
  difficulty: Difficulty;
  source?: string;
}

export interface ExamSettings {
  questionCount: number;
  durationMinutes: number;
  timerEnabled: boolean;
  explanationMode: ExplanationMode;
  topic: string;
  difficulty: "الكل" | Difficulty;
}

export interface ExamAnswer {
  questionId: string;
  selectedOption: OptionKey | null;
  isCorrect: boolean;
}

export interface ExamResult {
  id: string;
  createdAt: string;
  score: number;
  total: number;
  elapsedSeconds: number;
  expired: boolean;
  settings: ExamSettings;
  answers: ExamAnswer[];
  questions: Question[];
}

export type FlashcardLevel = "new" | "learning" | "mastered";

export interface Flashcard {
  id: string;
  questionId: string;
  prompt: string;
  options: QuestionOption[];
  correctOption: OptionKey;
  explanation: string;
  topic: string;
  difficulty: Difficulty;
  level: FlashcardLevel;
  reviewCount: number;
  updatedAt: string;
}
