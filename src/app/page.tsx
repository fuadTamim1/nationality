import Link from "next/link";

export default function Home() {
  return (
    <section className="stack-lg">
      <article className="hero-card stack-md">
        <p className="hero-badge">تربية وطنية 2025</p>
        <h1 className="hero-title">
          منصة تدريب عربية لاختبارات التربية الوطنية
        </h1>
        <p className="section-subtitle">
          اختبارات موقّتة بإعدادات مرنة، شروحات دقيقة بعد كل اختبار، وبطاقات مراجعة ذكية
          للأسئلة التي تحتاج تعزيز.
        </p>

        <div className="row-wrap">
          <Link href="/exam" className="primary-btn">
            ابدأ اختبارًا الآن
          </Link>
          <Link href="/flashcards" className="ghost-btn">
            افتح البطاقات التعليمية
          </Link>
        </div>
      </article>

      <div className="feature-grid">
        <article className="panel stack-sm">
          <h2 className="question-title">اختبار موقّت وقابل للتخصيص</h2>
          <p className="section-subtitle">
            العدد الافتراضي 30 سؤالًا مع إمكانية تعديل الوقت والعدد والمحور والصعوبة.
          </p>
        </article>

        <article className="panel stack-sm">
          <h2 className="question-title">أربعة خيارات لكل سؤال</h2>
          <p className="section-subtitle">
            بنية ثابتة لكل سؤال مع آلية تقييم فورية وشرح واضح بعد الاختبار أو بعد السؤال.
          </p>
        </article>

        <article className="panel stack-sm">
          <h2 className="question-title">بطاقات للمراجعة المركّزة</h2>
          <p className="section-subtitle">
            يتم إنشاء البطاقات تلقائيًا من الإجابات غير الدقيقة لمساعدتك على تحسين الأداء.
          </p>
        </article>
      </div>
    </section>
  );
}
