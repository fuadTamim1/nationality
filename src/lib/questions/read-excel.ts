import fs from "node:fs";
import path from "node:path";
import * as XLSX from "xlsx";

import type { Difficulty, OptionKey, Question } from "@/lib/types";

interface RawQuestionRow {
  id?: string | number;
  question?: string;
  option1?: string;
  option2?: string;
  option3?: string;
  option4?: string;
  correctOption?: string | number;
  explanation?: string;
  topic?: string;
  difficulty?: string;
  source?: string;
}

const EXCEL_PATH = path.join(process.cwd(), "data", "questions.xlsx");

function toNonEmptyString(value: unknown): string {
  return String(value ?? "").trim();
}

function normalizeDifficulty(value: string): Difficulty {
  if (value === "سهل" || value === "متوسط" || value === "صعب") {
    return value;
  }
  return "متوسط";
}

function normalizeOptionKey(value: unknown): OptionKey | null {
  const raw = toNonEmptyString(value).toUpperCase();

  if (raw === "A" || raw === "1" || raw === "أ") {
    return "A";
  }

  if (raw === "B" || raw === "2" || raw === "ب") {
    return "B";
  }

  if (raw === "C" || raw === "3" || raw === "ج") {
    return "C";
  }

  if (raw === "D" || raw === "4" || raw === "د") {
    return "D";
  }

  return null;
}

function rowToQuestion(row: RawQuestionRow, index: number): Question | null {
  const questionText = toNonEmptyString(row.question);
  const optionTexts = [row.option1, row.option2, row.option3, row.option4].map((option) =>
    toNonEmptyString(option),
  );
  const correctOption = normalizeOptionKey(row.correctOption);
  const explanation = toNonEmptyString(row.explanation);

  if (
    !questionText ||
    optionTexts.some((option) => !option) ||
    !correctOption ||
    !explanation
  ) {
    return null;
  }

  const [option1, option2, option3, option4] = optionTexts;

  return {
    id: toNonEmptyString(row.id) || `AUTO-${String(index + 1).padStart(4, "0")}`,
    question: questionText,
    options: [
      { key: "A", text: option1 },
      { key: "B", text: option2 },
      { key: "C", text: option3 },
      { key: "D", text: option4 },
    ],
    correctOption,
    explanation,
    topic: toNonEmptyString(row.topic) || "عام",
    difficulty: normalizeDifficulty(toNonEmptyString(row.difficulty)),
    source: toNonEmptyString(row.source) || undefined,
  };
}

export function readQuestionsFromExcel(): Question[] {
  if (!fs.existsSync(EXCEL_PATH)) {
    throw new Error(`لم يتم العثور على ملف الأسئلة: ${EXCEL_PATH}`);
  }

  const workbook = XLSX.readFile(EXCEL_PATH);
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) {
    throw new Error("ملف Excel لا يحتوي على أي ورقة.");
  }

  const worksheet = workbook.Sheets[firstSheetName];
  const rows = XLSX.utils.sheet_to_json<RawQuestionRow>(worksheet, {
    defval: "",
    raw: false,
  });

  const normalized = rows
    .map((row, index) => rowToQuestion(row, index))
    .filter((question): question is Question => question !== null);

  if (normalized.length === 0) {
    throw new Error("لم يتم العثور على أسئلة صالحة في ملف Excel.");
  }

  return normalized;
}
