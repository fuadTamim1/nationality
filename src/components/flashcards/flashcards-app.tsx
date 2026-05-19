"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

import { getFlashcards, saveFlashcards } from "@/lib/client-storage";
import { optionLabel } from "@/lib/exam-utils";
import type { Flashcard, FlashcardLevel } from "@/lib/types";

type FilterMode = "all" | FlashcardLevel;

export default function FlashcardsApp() {
  const [cards, setCards] = useState<Flashcard[]>([]);
  const [filter, setFilter] = useState<FilterMode>("all");
  const [activeIndex, setActiveIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setCards(getFlashcards());
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) {
      return;
    }
    saveFlashcards(cards);
  }, [cards, hydrated]);

  const filteredCards = useMemo(() => {
    if (filter === "all") {
      return cards;
    }
    return cards.filter((card) => card.level === filter);
  }, [cards, filter]);

  useEffect(() => {
    if (activeIndex >= filteredCards.length) {
      setActiveIndex(Math.max(filteredCards.length - 1, 0));
    }
  }, [activeIndex, filteredCards.length]);

  const currentCard = filteredCards[activeIndex];

  const applyLevel = (level: FlashcardLevel) => {
    if (!currentCard) {
      return;
    }

    setCards((prev) =>
      prev.map((card) => {
        if (card.id !== currentCard.id) {
          return card;
        }

        return {
          ...card,
          level,
          reviewCount: card.reviewCount + 1,
          updatedAt: new Date().toISOString(),
        };
      }),
    );

    setRevealed(false);
    setActiveIndex((index) => (filteredCards.length > 0 ? (index + 1) % filteredCards.length : 0));
  };

  if (!hydrated) {
    return <section className="panel">جاري تحميل البطاقات...</section>;
  }

  if (cards.length === 0) {
    return (
      <section className="hero-card stack-md">
        <h1 className="section-title">لا توجد بطاقات بعد</h1>
        <p className="section-subtitle">
          البطاقات تُنشأ تلقائيًا من الأسئلة التي تحتاج مراجعة بعد إنهاء الاختبار.
        </p>
        <Link href="/exam" className="primary-btn">
          ابدأ اختبارًا الآن
        </Link>
      </section>
    );
  }

  return (
    <section className="stack-lg">
      <div className="panel stack-sm">
        <h1 className="section-title">البطاقات التعليمية</h1>
        <p className="section-subtitle">
          اختر الفئة ثم اقلب البطاقة لتراجع الإجابة الصحيحة والشرح.
        </p>

        <div className="row-wrap">
          <button
            type="button"
            className={filter === "all" ? "chip active" : "chip"}
            onClick={() => {
              setFilter("all");
              setRevealed(false);
              setActiveIndex(0);
            }}
          >
            الكل
          </button>
          <button
            type="button"
            className={filter === "new" ? "chip active" : "chip"}
            onClick={() => {
              setFilter("new");
              setRevealed(false);
              setActiveIndex(0);
            }}
          >
            جديد
          </button>
          <button
            type="button"
            className={filter === "learning" ? "chip active" : "chip"}
            onClick={() => {
              setFilter("learning");
              setRevealed(false);
              setActiveIndex(0);
            }}
          >
            قيد التعلّم
          </button>
          <button
            type="button"
            className={filter === "mastered" ? "chip active" : "chip"}
            onClick={() => {
              setFilter("mastered");
              setRevealed(false);
              setActiveIndex(0);
            }}
          >
            متقن
          </button>
        </div>
      </div>

      {currentCard ? (
        <article className="flashcard-shell">
          <div className={revealed ? "flashcard reveal" : "flashcard"}>
            <div className="flashcard-face front stack-md">
              <p className="meta-line">
                بطاقة {activeIndex + 1} من {filteredCards.length}
              </p>
              <h2 className="question-title">{currentCard.prompt}</h2>
              <p className="meta-line">
                {currentCard.topic} • {currentCard.difficulty}
              </p>
            </div>

            <div className="flashcard-face back stack-sm">
              <h3 className="question-title">الإجابة الصحيحة</h3>
              <ul className="options-grid compact">
                {currentCard.options.map((option) => (
                  <li
                    key={option.key}
                    className={
                      option.key === currentCard.correctOption
                        ? "option-item correct"
                        : "option-item"
                    }
                  >
                    <span className="option-key">{optionLabel(option.key)}</span>
                    <span>{option.text}</span>
                  </li>
                ))}
              </ul>
              <p className="explanation-box">{currentCard.explanation}</p>
            </div>
          </div>

          <div className="row-wrap">
            <button type="button" className="ghost-btn" onClick={() => setRevealed((v) => !v)}>
              {revealed ? "إخفاء الوجه الخلفي" : "إظهار الإجابة"}
            </button>

            {revealed ? (
              <>
                <button type="button" className="chip" onClick={() => applyLevel("learning")}>
                  أحتاج مراجعة
                </button>
                <button type="button" className="chip" onClick={() => applyLevel("mastered")}>
                  أتقنته
                </button>
              </>
            ) : null}
          </div>
        </article>
      ) : (
        <div className="panel">
          لا توجد بطاقات ضمن هذا الفلتر حاليًا. جرّب فئة أخرى أو أضف بطاقات من صفحة الاختبار.
        </div>
      )}
    </section>
  );
}
