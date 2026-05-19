import type { Metadata } from "next";

import ExamApp from "@/components/exam/exam-app";

export const metadata: Metadata = {
  title: "الاختبار | بوابة الاختبارات الوطنية",
  description: "اختبر نفسك في التربية الوطنية بإعدادات مرنة ومؤقت قابل للتخصيص.",
};

export default function ExamPage() {
  return <ExamApp />;
}
