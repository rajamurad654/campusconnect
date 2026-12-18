import "dotenv/config";
import dns from "node:dns";
import { readFile } from "node:fs/promises";
import mongoose from "mongoose";
import MisId from "../models/MisId.js";

dns.setServers(["8.8.8.8", "1.1.1.1"]);

function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = "";
  let quoted = false;

  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    if (char === '"') {
      if (quoted && text[i + 1] === '"') {
        field += '"';
        i += 1;
      } else {
        quoted = !quoted;
      }
    } else if (char === "," && !quoted) {
      row.push(field);
      field = "";
    } else if ((char === "\n" || char === "\r") && !quoted) {
      if (char === "\r" && text[i + 1] === "\n") i += 1;
      row.push(field);
      if (row.some((value) => value.trim())) rows.push(row);
      row = [];
      field = "";
    } else {
      field += char;
    }
  }

  if (quoted) throw new Error("CSV contains an unclosed quoted field");
  row.push(field);
  if (row.some((value) => value.trim())) rows.push(row);
  return rows;
}

function parseRoster(text) {
  const [headerRow, ...dataRows] = parseCsv(text);
  if (!headerRow) throw new Error("CSV file is empty");

  const headers = headerRow.map((value) =>
    value.replace(/^\uFEFF/, "").trim().toLowerCase()
  );
  const misIndex = headers.indexOf("misid");
  const nameIndex = headers.indexOf("studentname");
  if (misIndex < 0 || nameIndex < 0) {
    throw new Error('CSV must have "misId" and "studentName" columns');
  }

  const seenIds = new Set();
  return dataRows.map((row, index) => {
    const misId = (row[misIndex] ?? "").trim();
    const studentName = (row[nameIndex] ?? "").trim().replace(/\s+/g, " ");
    if (!misId || !studentName) {
      throw new Error(`CSV row ${index + 2} must include MIS ID and student name`);
    }
    if (seenIds.has(misId)) {
      throw new Error(`CSV contains duplicate MIS ID on row ${index + 2}`);
    }
    seenIds.add(misId);
    return { misId, studentName };
  });
}

const filePath = process.argv[2];
if (!filePath) {
  console.error("Usage: npm run import:mis -- <student-roster.csv>");
  process.exitCode = 1;
} else {
  try {
    const roster = parseRoster(await readFile(filePath, "utf8"));
    if (roster.length === 0) throw new Error("CSV contains no student records");

    await mongoose.connect(process.env.MONGO_URI);
    const operations = roster.map(({ misId, studentName }) => ({
      updateOne: {
        filter: { misId },
        update: {
          $set: { studentName },
          $setOnInsert: { misId, isUsed: false },
        },
        upsert: true,
      },
    }));
    const result = await MisId.bulkWrite(operations);
    console.log(
      `Imported ${roster.length} students; added ${result.upsertedCount}, updated ${result.modifiedCount}.`
    );
  } catch (error) {
    console.error(`MIS roster import failed: ${error.message}`);
    process.exitCode = 1;
  } finally {
    if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
  }
}
