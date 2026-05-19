import { NextResponse } from "next/server";

import { pickRandomQuestions } from "@/lib/exam-utils";
import { readQuestionsFromExcel } from "@/lib/questions/read-excel";

export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const topic = searchParams.get("topic")?.trim();
    const difficulty = searchParams.get("difficulty")?.trim();
    const count = Number(searchParams.get("count") ?? "0");

    let questions = readQuestionsFromExcel();

    const topics = Array.from(new Set(questions.map((question) => question.topic)));
    const difficulties = Array.from(
      new Set(questions.map((question) => question.difficulty)),
    );

    if (topic && topic !== "الكل") {
      questions = questions.filter((question) => question.topic === topic);
    }

    if (difficulty && difficulty !== "الكل") {
      questions = questions.filter((question) => question.difficulty === difficulty);
    }

    const selectedQuestions = Number.isFinite(count) && count > 0
      ? pickRandomQuestions(questions, count)
      : questions;

    return NextResponse.json({
      questions: selectedQuestions,
      total: questions.length,
      topics,
      difficulties,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "خطأ غير متوقع";
    return NextResponse.json(
      {
        message,
      },
      { status: 500 },
    );
  }
}
