import fs from "node:fs";
import path from "node:path";
import pkg from "xlsx"; const { readFile, utils, writeFile } = pkg;

const approvedPath = path.join(process.cwd(), "data", "generated-approved.json");
const workbookPath = path.join(process.cwd(), "data", "questions.xlsx");
const mergeLogPath = path.join(process.cwd(), "data", "generated-merge-log.json");

function normalizeForDedup(text) {
  return String(text ?? "")
    .replace(/[\u064B-\u065F]/g, "")
    .replace(/[^\u0600-\u06FF\d\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function ensureWorkbook() {
  if (!fs.existsSync(workbookPath)) {
    throw new Error("ملف الأسئلة غير موجود. شغّل seed:questions أولًا.");
  }

  const workbook = readFile(workbookPath);
  const firstSheet = workbook.SheetNames[0];
  if (!firstSheet) {
    throw new Error("ملف questions.xlsx لا يحتوي على أوراق.");
  }

  return {
    workbook,
    sheetName: firstSheet,
    rows: utils.sheet_to_json(workbook.Sheets[firstSheet], { defval: "" }),
  };
}

function run() {
  if (!fs.existsSync(approvedPath)) {
    throw new Error("لا يوجد generated-approved.json. شغّل ocr:review أولًا.");
  }

  const approved = JSON.parse(fs.readFileSync(approvedPath, "utf8"));
  if (!Array.isArray(approved) || approved.length === 0) {
    throw new Error("لا توجد أسئلة معتمدة للدمج.");
  }

  const { workbook, sheetName, rows } = ensureWorkbook();

  const existingQuestions = new Set(rows.map((row) => normalizeForDedup(row.question)));
  const existingIds = new Set(rows.map((row) => String(row.id)));

  const datePrefix = new Date().toISOString().slice(0, 10).replaceAll("-", "");
  let counter = 1;
  const inserted = [];
  let skippedDuplicate = 0;

  for (const candidate of approved) {
    const normalizedQuestion = normalizeForDedup(candidate.question);
    if (!normalizedQuestion || existingQuestions.has(normalizedQuestion)) {
      skippedDuplicate += 1;
      continue;
    }

    let generatedId = `OCR-${datePrefix}-${String(counter).padStart(4, "0")}`;
    while (existingIds.has(generatedId)) {
      counter += 1;
      generatedId = `OCR-${datePrefix}-${String(counter).padStart(4, "0")}`;
    }

    counter += 1;
    existingIds.add(generatedId);
    existingQuestions.add(normalizedQuestion);

    const optionsByKey = new Map((candidate.options ?? []).map((option) => [option.key, option.text]));

    const row = {
      id: generatedId,
      topic: "مولد آليًا",
      difficulty: "متوسط",
      question: candidate.question,
      option1: optionsByKey.get("A") ?? "",
      option2: optionsByKey.get("B") ?? "",
      option3: optionsByKey.get("C") ?? "",
      option4: optionsByKey.get("D") ?? "",
      correctOption: candidate.correctOption,
      explanation: candidate.explanation,
      source: "OCR-local-reviewed",
    };

    rows.push(row);
    inserted.push(generatedId);
  }

  const updatedSheet = utils.json_to_sheet(rows, {
    header: [
      "id",
      "topic",
      "difficulty",
      "question",
      "option1",
      "option2",
      "option3",
      "option4",
      "correctOption",
      "explanation",
      "source",
    ],
  });

  workbook.Sheets[sheetName] = updatedSheet;
  writeFile(workbook, workbookPath);

  const log = {
    mergedAt: new Date().toISOString(),
    insertedCount: inserted.length,
    skippedDuplicate,
    insertedIds: inserted,
    workbookPath,
  };

  fs.writeFileSync(mergeLogPath, JSON.stringify(log, null, 2), "utf8");

  console.log(`تمت إضافة ${inserted.length} سؤالًا جديدًا إلى بنك الأسئلة.`);
  console.log(`عدد العناصر المتجاوزة بسبب التكرار: ${skippedDuplicate}`);
}

try {
  run();
} catch (error) {
  console.error("فشل الدمج:", error.message);
  process.exitCode = 1;
}

