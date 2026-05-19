import type { Metadata } from "next";

import FlashcardsApp from "@/components/flashcards/flashcards-app";

export const metadata: Metadata = {
  title: "البطاقات | بوابة الاختبارات الوطنية",
  description: "راجع الأسئلة الصعبة بنظام البطاقات التعليمية.",
};

export default function FlashcardsPage() {
  return <FlashcardsApp />;
}
