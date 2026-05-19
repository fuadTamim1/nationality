import fs from "node:fs";
import path from "node:path";
import { PDFParse } from "pdf-parse";
import { createWorker } from "tesseract.js";

const OPTION_KEYS = ["A", "B", "C", "D"];
const inputPath = path.join(process.cwd(), "assets", "source.pdf");
const outputDirectory = path.join(process.cwd(), "data");
const outputPath = path.join(outputDirectory, "generated-candidates.json");

function shuffle(items) {
  const cloned = [...items];
  for (let i = cloned.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [cloned[i], cloned[j]] = [cloned[j], cloned[i]];
  }
  return cloned;
}

function trimForPrompt(text, maxLength = 90) {
  const cleaned = text.replace(/\s+/g, " ").trim();
  if (cleaned.length <= maxLength) {
    return cleaned;
  }
  return `${cleaned.slice(0, maxLength)}...`;
}

function arabicRatio(text) {
  const cleaned = text.replace(/\s+/g, "");
  if (!cleaned) {
    return 0;
  }
  const arabicChars = cleaned.match(/[\u0600-\u06FF]/g) ?? [];
  return arabicChars.length / cleaned.length;
}

function normalizeLine(value) {
  return value
    .replace(/[\u200E\u200F]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function extractSentences(pdfText) {
  return pdfText
    .split(/[\n.!؟]+/)
    .map(normalizeLine)
    .filter((line) => line.length >= 45 && line.length <= 220)
    .filter((line) => arabicRatio(line) >= 0.55);
}

function makeCandidate(correctStatement, distractorPool, index) {
  const distractors = shuffle(distractorPool).filter((item) => item !== correctStatement);
  const candidateOptions = [...new Set([correctStatement, ...distractors])].slice(0, 4);

  if (candidateOptions.length < 4) {
    return null;
  }

  const shuffledOptions = shuffle(candidateOptions);
  const correctOption = OPTION_KEYS[shuffledOptions.indexOf(correctStatement)];

  return {
    id: `GEN-${String(index + 1).padStart(4, "0")}`,
    question: `أي عبارة أدق في التعبير عن الفكرة التالية: "${trimForPrompt(correctStatement)}"؟`,
    options: shuffledOptions.map((text, optionIndex) => ({
      key: OPTION_KEYS[optionIndex],
      text,
    })),
    correctOption,
    explanation: `العبارة الصحيحة مأخوذة من النص المستخرج من المادة وتعرض المعنى بشكل مباشر: ${trimForPrompt(correctStatement, 120)}`,
    sourceSnippet: correctStatement,
    confidence: Number((arabicRatio(correctStatement) * 100).toFixed(2)),
    generationMethod: "pdf-text-extraction-local",
    generatedAt: new Date().toISOString(),
  };
}

async function extractTextFromPdfLayer(pdfBuffer) {
  const parser = new PDFParse({ data: pdfBuffer });
  try {
    const parsedText = await parser.getText();
    return parsedText.text ?? "";
  } finally {
    await parser.destroy();
  }
}

async function extractTextWithOcr(pdfBuffer) {
  const parser = new PDFParse({ data: pdfBuffer });
  let screenshots;

  try {
    screenshots = await parser.getScreenshot({
      desiredWidth: 1600,
      imageDataUrl: false,
      imageBuffer: true,
    });
  } finally {
    await parser.destroy();
  }

  if (!screenshots.pages.length) {
    return "";
  }

  const worker = await createWorker("ara+eng");
  const pageTexts = [];

  try {
    for (const page of screenshots.pages) {
      const result = await worker.recognize(page.data);
      pageTexts.push(result.data.text ?? "");
      console.log(`[OCR] تمت معالجة الصفحة ${page.pageNumber} من ${screenshots.pages.length}`);
    }
  } finally {
    await worker.terminate();
  }

  return pageTexts.join("\n");
}

async function run() {
  if (!fs.existsSync(inputPath)) {
    throw new Error(
      `لم يتم العثور على ملف PDF. ضع الملف في المسار التالي: ${inputPath}`,
    );
  }

  const pdfBuffer = fs.readFileSync(inputPath);
  const directText = await extractTextFromPdfLayer(pdfBuffer);
  let extractionMode = "text-layer";
  let sentences = extractSentences(directText);

  if (sentences.length < 12) {
    console.log("النص المباشر غير كافٍ، بدء OCR محلي...");
    const ocrText = await extractTextWithOcr(pdfBuffer);
    sentences = extractSentences(`${directText}\n${ocrText}`);
    extractionMode = "ocr-fallback";
  }

  if (sentences.length < 12) {
    throw new Error(
      "النص المستخرج من PDF غير كافٍ لإنشاء أسئلة حتى بعد OCR.",
    );
  }

  const pool = shuffle(sentences).slice(0, 1200);
  const candidates = [];

  for (let i = 0; i < pool.length; i += 1) {
    const candidate = makeCandidate(pool[i], pool, i);
    if (!candidate) {
      continue;
    }
    candidates.push(candidate);
  }

  fs.mkdirSync(outputDirectory, { recursive: true });
  fs.writeFileSync(outputPath, JSON.stringify(candidates, null, 2), "utf8");

  console.log(`تم توليد ${candidates.length} مرشح سؤال في:`);
  console.log(outputPath);
  console.log(`طريقة الاستخراج المستخدمة: ${extractionMode}`);
}

run().catch((error) => {
  console.error("فشل توليد المرشحين:", error.message);
  process.exitCode = 1;
});
