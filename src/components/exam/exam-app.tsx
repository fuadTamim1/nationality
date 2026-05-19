"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";

import { addIncorrectToFlashcards, saveAttempt } from "@/lib/client-storage";
import {
  buildExamResult,
  countAnswered,
  formatSeconds,
  optionLabel,
  pickRandomQuestions,
  shuffleOptionsForQuestions,
} from "@/lib/exam-utils";
import type {
  Difficulty,
  ExamResult,
  ExamSettings,
  OptionKey,
  Question,
} from "@/lib/types";

interface QuestionsApiResponse {
  questions: Question[];
  topics: string[];
  difficulties: Difficulty[];
  total: number;
}

const defaultSettings: ExamSettings = {
  questionCount: 30,
  durationMinutes: 30,
  timerEnabled: true,
  explanationMode: "afterExam",
  topic: "الكل",
  difficulty: "الكل",
};

export default function ExamApp() {
  const [questionBank, setQuestionBank] = useState<Question[]>([]);
  const [topics, setTopics] = useState<string[]>(["الكل"]);
  const [difficulties, setDifficulties] = useState<Array<"الكل" | Difficulty>>([
    "الكل",
  ]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [settings, setSettings] = useState<ExamSettings>(defaultSettings);

  const [sessionQuestions, setSessionQuestions] = useState<Question[]>([]);
  const [answers, setAnswers] = useState<Record<string, OptionKey | null>>({});
  const [currentIndex, setCurrentIndex] = useState(0);
  const [startTimestamp, setStartTimestamp] = useState<number | null>(null);
  const [remainingSeconds, setRemainingSeconds] = useState(
    defaultSettings.durationMinutes * 60,
  );
  const [result, setResult] = useState<ExamResult | null>(null);

  const fetchQuestionBank = useCallback(async () => {
    setLoading(true);
    setError(null);
    setNotice(null);

    try {
      const response = await fetch("/api/questions", { cache: "no-store" });
      if (!response.ok) {
        throw new Error("تعذّر تحميل بنك الأسئلة.");
      }

      const payload = (await response.json()) as QuestionsApiResponse;

      setQuestionBank(payload.questions);
      setTopics(["الكل", ...payload.topics]);
      setDifficulties(["الكل", ...payload.difficulties]);
    } catch {
      setError("تعذّر قراءة ملف الأسئلة. تأكد من وجود data/questions.xlsx");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchQuestionBank();
  }, [fetchQuestionBank]);

  const answeredCount = useMemo(() => countAnswered(answers), [answers]);

  const currentQuestion = sessionQuestions[currentIndex];

  const selectedForCurrent = currentQuestion ? (answers[currentQuestion.id] ?? null) : null;

  const progressPercent =
    sessionQuestions.length > 0
      ? Math.round((answeredCount / sessionQuestions.length) * 100)
      : 0;

  const finishExam = useCallback(
    (expired: boolean) => {
      if (!startTimestamp || sessionQuestions.length === 0 || result) {
        return;
      }

      const elapsedSeconds = settings.timerEnabled
        ? settings.durationMinutes * 60 - remainingSeconds
        : (Date.now() - startTimestamp) / 1000;

      const completed = buildExamResult({
        settings,
        questions: sessionQuestions,
        answers,
        elapsedSeconds,
        expired,
      });

      setResult(completed);
      saveAttempt(completed);
      addIncorrectToFlashcards(completed);
      setNotice(expired ? "انتهى الوقت وتم تسليم الاختبار تلقائيًا." : null);
    },
    [answers, remainingSeconds, result, sessionQuestions, settings, startTimestamp],
  );

  useEffect(() => {
    if (!startTimestamp || result || !settings.timerEnabled) {
      return;
    }

    const intervalId = window.setInterval(() => {
      setRemainingSeconds((seconds) => (seconds > 0 ? seconds - 1 : 0));
    }, 1000);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [result, settings.timerEnabled, startTimestamp]);

  useEffect(() => {
    if (!settings.timerEnabled || !startTimestamp || result) {
      return;
    }

    if (remainingSeconds === 0) {
      finishExam(true);
    }
  }, [finishExam, remainingSeconds, result, settings.timerEnabled, startTimestamp]);

  const startExam = () => {
    setNotice(null);
    setError(null);

    if (questionBank.length === 0) {
      setError("لا توجد أسئلة متاحة حاليًا.");
      return;
    }

    let filtered = [...questionBank];

    if (settings.topic !== "الكل") {
      filtered = filtered.filter((question) => question.topic === settings.topic);
    }

    if (settings.difficulty !== "الكل") {
      filtered = filtered.filter((question) => question.difficulty === settings.difficulty);
    }

    if (filtered.length === 0) {
      setError("لا توجد أسئلة تطابق الإعدادات المختارة.");
      return;
    }

    const selectedCount = Math.min(settings.questionCount, filtered.length);
    const selectedQuestions = shuffleOptionsForQuestions(
      pickRandomQuestions(filtered, selectedCount),
    );

    if (selectedCount < settings.questionCount) {
      setNotice(`تم اختيار ${selectedCount} سؤالًا لأن بنك الأسئلة الحالي أقل من العدد المطلوب.`);
    }

    const initialAnswers: Record<string, OptionKey | null> = {};
    for (const question of selectedQuestions) {
      initialAnswers[question.id] = null;
    }

    setSessionQuestions(selectedQuestions);
    setAnswers(initialAnswers);
    setCurrentIndex(0);
    setStartTimestamp(Date.now());
    setRemainingSeconds(settings.durationMinutes * 60);
    setResult(null);
  };

  const resetToSettings = () => {
    setSessionQuestions([]);
    setAnswers({});
    setCurrentIndex(0);
    setStartTimestamp(null);
    setRemainingSeconds(settings.durationMinutes * 60);
    setResult(null);
    setNotice(null);
  };

  const selectOption = (option: OptionKey) => {
    if (!currentQuestion || result) {
      return;
    }

    setAnswers((prev) => ({
      ...prev,
      [currentQuestion.id]: option,
    }));
  };

  if (loading) {
    return <section className="panel">جاري تحميل بنك الأسئلة...</section>;
  }

  if (result) {
    return (
      <section className="stack-lg">
        <div className="hero-card">
          <h1 className="section-title">نتيجة الاختبار</h1>
          <p className="section-subtitle">
            حصلت على {result.score} من {result.total} بنسبة {" "}
            {Math.round((result.score / result.total) * 100)}%
          </p>
          <p className="meta-line">الوقت المستغرق: {formatSeconds(result.elapsedSeconds)}</p>
          {result.expired ? <p className="alert-text">تم إنهاء الاختبار بسبب انتهاء الوقت.</p> : null}
          <div className="row-wrap">
            <button type="button" className="primary-btn" onClick={resetToSettings}>
              اختبار جديد
            </button>
            <Link href="/flashcards" className="ghost-btn">
              مراجعة البطاقات
            </Link>
          </div>
        </div>

        <div className="stack-md">
          {result.questions.map((question, index) => {
            const answer = result.answers.find((item) => item.questionId === question.id);
            const selected = answer?.selectedOption ?? null;
            const isCorrect = answer?.isCorrect ?? false;

            return (
              <article key={question.id} className="review-card">
                <div className="row-between">
                  <h2 className="question-title">السؤال {index + 1}</h2>
                  <span className={isCorrect ? "tag-good" : "tag-bad"}>
                    {isCorrect ? "إجابة صحيحة" : "تحتاج مراجعة"}
                  </span>
                </div>

                <p className="question-text">{question.question}</p>

                <ul className="options-grid">
                  {question.options.map((option) => {
                    const isSelected = selected === option.key;
                    const isRight = question.correctOption === option.key;
                    const className = isRight
                      ? "option-item correct"
                      : isSelected
                        ? "option-item wrong"
                        : "option-item";

                    return (
                      <li key={option.key} className={className}>
                        <span className="option-key">{optionLabel(option.key)}</span>
                        <span>{option.text}</span>
                      </li>
                    );
                  })}
                </ul>

                <p className="explanation-box">{question.explanation}</p>
              </article>
            );
          })}
        </div>
      </section>
    );
  }

  if (sessionQuestions.length > 0 && currentQuestion) {
    return (
      <section className="stack-lg">
        <div className="panel stack-sm">
          <div className="row-between">
            <h1 className="section-title">اختبار وطني</h1>
            <span className="meta-line">
              {answeredCount}/{sessionQuestions.length} مجاب
            </span>
          </div>

          {settings.timerEnabled ? (
            <p className={remainingSeconds < 60 ? "timer danger" : "timer"}>
              الوقت المتبقي: {formatSeconds(remainingSeconds)}
            </p>
          ) : (
            <p className="timer">الوضع بدون مؤقت</p>
          )}

          <div className="progress-shell" aria-hidden="true">
            <div className="progress-fill" style={{ width: `${progressPercent}%` }} />
          </div>
        </div>

        <article className="question-card stack-md">
          <div className="row-between">
            <h2 className="question-title">السؤال {currentIndex + 1}</h2>
            <span className="meta-line">
              {currentQuestion.topic} • {currentQuestion.difficulty}
            </span>
          </div>

          <p className="question-text">{currentQuestion.question}</p>

          <ul className="options-grid">
            {currentQuestion.options.map((option) => {
              const isSelected = selectedForCurrent === option.key;
              return (
                <li key={option.key}>
                  <button
                    type="button"
                    className={isSelected ? "option-btn selected" : "option-btn"}
                    onClick={() => selectOption(option.key)}
                  >
                    <span className="option-key">{optionLabel(option.key)}</span>
                    <span>{option.text}</span>
                  </button>
                </li>
              );
            })}
          </ul>

          {settings.explanationMode === "afterEach" && selectedForCurrent ? (
            <p className="explanation-box">
              {selectedForCurrent === currentQuestion.correctOption
                ? "إجابة ممتازة. "
                : "هذه الإجابة غير دقيقة. "}
              {currentQuestion.explanation}
            </p>
          ) : null}

          <div className="row-wrap">
            <button
              type="button"
              className="ghost-btn"
              onClick={() => setCurrentIndex((value) => Math.max(0, value - 1))}
              disabled={currentIndex === 0}
            >
              السابق
            </button>

            <button
              type="button"
              className="ghost-btn"
              onClick={() =>
                setCurrentIndex((value) => Math.min(sessionQuestions.length - 1, value + 1))
              }
              disabled={currentIndex === sessionQuestions.length - 1}
            >
              التالي
            </button>

            <button type="button" className="primary-btn" onClick={() => finishExam(false)}>
              إنهاء الاختبار
            </button>
          </div>
        </article>
      </section>
    );
  }

  return (
    <section className="stack-lg">
      <div className="hero-card stack-md">
        <h1 className="section-title">إعداد الاختبار</h1>
        <p className="section-subtitle">
          اختر الإعدادات المناسبة، ثم ابدأ اختبارًا مكوّنًا من 4 خيارات لكل سؤال.
        </p>

        <div className="settings-grid">
          <label className="field">
            <span>عدد الأسئلة</span>
            <input
              type="number"
              min={1}
              max={Math.max(1, questionBank.length)}
              value={settings.questionCount}
              onChange={(event) =>
                setSettings((prev) => ({
                  ...prev,
                  questionCount: Math.max(1, Number(event.target.value) || 1),
                }))
              }
            />
          </label>

          <label className="field">
            <span>مدة الاختبار (بالدقائق)</span>
            <input
              type="number"
              min={1}
              max={180}
              value={settings.durationMinutes}
              onChange={(event) =>
                setSettings((prev) => ({
                  ...prev,
                  durationMinutes: Math.max(1, Number(event.target.value) || 1),
                }))
              }
            />
          </label>

          <label className="field">
            <span>المحور</span>
            <select
              value={settings.topic}
              onChange={(event) =>
                setSettings((prev) => ({
                  ...prev,
                  topic: event.target.value,
                }))
              }
            >
              {topics.map((topic) => (
                <option key={topic} value={topic}>
                  {topic}
                </option>
              ))}
            </select>
          </label>

          <label className="field">
            <span>الصعوبة</span>
            <select
              value={settings.difficulty}
              onChange={(event) =>
                setSettings((prev) => ({
                  ...prev,
                  difficulty: event.target.value as ExamSettings["difficulty"],
                }))
              }
            >
              {difficulties.map((difficulty) => (
                <option key={difficulty} value={difficulty}>
                  {difficulty}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="settings-grid settings-grid-single">
          <label className="field-inline">
            <input
              type="checkbox"
              checked={settings.timerEnabled}
              onChange={(event) =>
                setSettings((prev) => ({
                  ...prev,
                  timerEnabled: event.target.checked,
                }))
              }
            />
            <span>تفعيل المؤقت</span>
          </label>

          <label className="field">
            <span>وقت عرض الشرح</span>
            <select
              value={settings.explanationMode}
              onChange={(event) =>
                setSettings((prev) => ({
                  ...prev,
                  explanationMode: event.target.value as ExamSettings["explanationMode"],
                }))
              }
            >
              <option value="afterExam">بعد نهاية الاختبار</option>
              <option value="afterEach">بعد كل سؤال مباشرة</option>
            </select>
          </label>
        </div>

        <div className="row-wrap">
          <button type="button" className="primary-btn" onClick={startExam}>
            ابدأ الاختبار
          </button>
          <button type="button" className="ghost-btn" onClick={() => void fetchQuestionBank()}>
            تحديث بنك الأسئلة
          </button>
          <Link href="/flashcards" className="ghost-btn">
            افتح البطاقات
          </Link>
        </div>

        <p className="meta-line">عدد الأسئلة المتاحة حاليًا: {questionBank.length}</p>
      </div>

      {error ? <p className="alert-text">{error}</p> : null}
      {notice ? <p className="notice-text">{notice}</p> : null}
    </section>
  );
}
