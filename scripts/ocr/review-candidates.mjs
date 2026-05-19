import fs from "node:fs";
import path from "node:path";

const inputPath = path.join(process.cwd(), "data", "generated-candidates.json");
const approvedPath = path.join(process.cwd(), "data", "generated-approved.json");
const reportPath = path.join(process.cwd(), "data", "generated-review-report.json");

function arabicRatio(text) {
  const compact = String(text ?? "").replace(/\s+/g, "");
  if (!compact) {
    return 0;
  }
  const chars = compact.match(/[\u0600-\u06FF]/g) ?? [];
  return chars.length / compact.length;
}

function normalizeForDedup(text) {
  return String(text ?? "")
    .replace(/[\u064B-\u065F]/g, "")
    .replace(/[^\u0600-\u06FF\d\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function evaluateCandidate(candidate) {
  let score = 0;
  const reasons = [];

  const question = String(candidate.question ?? "").trim();
  const explanation = String(candidate.explanation ?? "").trim();
  const sourceSnippet = String(candidate.sourceSnippet ?? "").trim();
  const options = Array.isArray(candidate.options) ? candidate.options : [];

  if (question.length >= 16 && question.length <= 230) {
    score += 15;
  } else {
    reasons.push("صياغة السؤال غير مناسبة طولًا.");
  }

  if (arabicRatio(question) >= 0.5) {
    score += 10;
  } else {
    reasons.push("نسبة اللغة العربية في السؤال منخفضة.");
  }

  if (options.length === 4) {
    score += 15;
  } else {
    reasons.push("عدد الخيارات ليس أربعة.");
  }

  const optionTexts = options.map((option) => String(option.text ?? "").trim());
  const uniqueOptionTexts = new Set(optionTexts.map(normalizeForDedup));

  if (uniqueOptionTexts.size === 4) {
    score += 15;
  } else {
    reasons.push("الخيارات تحتوي على تكرار.");
  }

  const optionsHaveReasonableLength = optionTexts.every((text) => text.length >= 8);
  if (optionsHaveReasonableLength) {
    score += 10;
  } else {
    reasons.push("يوجد خيار قصير جدًا أو غير واضح.");
  }

  if (explanation.length >= 30) {
    score += 10;
  } else {
    reasons.push("الشرح قصير ولا يكفي للتحقق.");
  }

  const optionKeys = new Set(options.map((option) => option.key));
  if (optionKeys.has(candidate.correctOption)) {
    score += 10;
  } else {
    reasons.push("مفتاح الإجابة الصحيحة غير متطابق مع الخيارات.");
  }

  if (sourceSnippet.length >= 30) {
    score += 5;
  } else {
    reasons.push("المصدر النصي المقتبس ضعيف.");
  }

  const confidence = Number(candidate.confidence ?? 0);
  if (confidence >= 55) {
    score += 10;
  } else {
    reasons.push("درجة الثقة منخفضة.");
  }

  return { score, reasons };
}

function run() {
  if (!fs.existsSync(inputPath)) {
    throw new Error("لا يوجد ملف generated-candidates.json. شغّل ocr:generate أولًا.");
  }

  const raw = fs.readFileSync(inputPath, "utf8");
  const candidates = JSON.parse(raw);

  if (!Array.isArray(candidates)) {
    throw new Error("صيغة ملف المرشحين غير صحيحة.");
  }

  const seenQuestions = new Set();
  const reviewed = [];

  for (const candidate of candidates) {
    const evaluation = evaluateCandidate(candidate);
    const normalizedQuestion = normalizeForDedup(candidate.question);

    if (seenQuestions.has(normalizedQuestion)) {
      evaluation.score = Math.max(0, evaluation.score - 25);
      evaluation.reasons.push("السؤال مكرر ضمن المرشحين.");
    } else {
      seenQuestions.add(normalizedQuestion);
    }

    const approved = evaluation.score >= 70 && evaluation.reasons.length <= 2;
    reviewed.push({
      ...candidate,
      reviewScore: evaluation.score,
      reviewReasons: evaluation.reasons,
      approved,
      reviewedAt: new Date().toISOString(),
    });
  }

  const approved = reviewed.filter((item) => item.approved);
  const rejected = reviewed.filter((item) => !item.approved);

  const report = {
    totalCandidates: reviewed.length,
    approvedCount: approved.length,
    rejectedCount: rejected.length,
    approvalRate: reviewed.length > 0 ? Number(((approved.length / reviewed.length) * 100).toFixed(2)) : 0,
    generatedAt: new Date().toISOString(),
    topRejectionReasons: rejected
      .flatMap((item) => item.reviewReasons)
      .reduce((acc, reason) => {
        acc[reason] = (acc[reason] ?? 0) + 1;
        return acc;
      }, {}),
  };

  fs.writeFileSync(approvedPath, JSON.stringify(approved, null, 2), "utf8");
  fs.writeFileSync(reportPath, JSON.stringify(report, null, 2), "utf8");

  console.log(`إجمالي المرشحين: ${report.totalCandidates}`);
  console.log(`المعتمد: ${report.approvedCount}`);
  console.log(`المرفوض: ${report.rejectedCount}`);
  console.log(`نسبة الاعتماد: ${report.approvalRate}%`);
}

try {
  run();
} catch (error) {
  console.error("فشل مراجعة المرشحين:", error.message);
  process.exitCode = 1;
}
