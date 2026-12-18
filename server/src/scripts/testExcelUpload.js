import mongoose from "mongoose";
import fs from "fs";
import path from "path";
import dotenv from "dotenv";
import XLSX from "xlsx";
import MisId from "../models/MisId.js";
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../../.env') }); 
const testExcel = async () => {
  try {
    // 1. Database Connect
    await mongoose.connect(process.env.MONGO_URI);
    console.log("✅ MongoDB Connected");

    // 2. Excel File Path (Aapki file src/seed/mis_ids.xlsx mein hai)
    // Current file scripts folder mein hai, isliye ../seed/ likha hai
   const filePath = "C:/Users/pc/campusconnect/server/src/seed/mis_ids.xlsx";

    if (!fs.existsSync(filePath)) {
      console.log("❌ Error: mis_ids.xlsx file nahi mili! Check karein ke file 'src/seed/' mein hai.");
      process.exit(1);
    }

    // 3. Excel Read Karein
    const workbook = XLSX.readFile(filePath);
    const sheetName = workbook.SheetNames[0];
    const sheet = workbook.Sheets[sheetName];
    const rows = XLSX.utils.sheet_to_json(sheet, { defval: "" });

    console.log(`📊 Excel mein total ${rows.length} rows mili hain.`);

    let inserted = 0;

    // 4. Data Database mein Save Karein
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      
      // Headers dhoondna
      const keyName = Object.keys(row).find(k => k.trim().toLowerCase() === "name");
      const keyMis = Object.keys(row).find(k => ["mis id", "misid", "mis_id"].includes(k.trim().toLowerCase()));

      const rawName = keyName ? String(row[keyName]).trim() : "";
      const rawMis = keyMis ? String(row[keyMis]).trim() : "";

      if (!rawName || !rawMis) {
        console.log(`⚠️ Row ${i + 2} skip ho gayi (Name ya MIS ID missing tha).`);
        continue;
      }

      // Check if already exists
      const existing = await MisId.findOne({ misId: rawMis });
      if (existing) {
        console.log(`⏩ MIS ID ${rawMis} (${rawName}) pehle se database mein hai.`);
        continue;
      }

      // Save to DB
      await MisId.create({
        name: rawName,
        misId: rawMis,
        isUsed: false,
      });
      inserted++;
    }

    console.log(`🎉 Total ${inserted} naye students database mein save ho gaye!`);

  } catch (error) {
    console.error("❌ Error aagaya:", error);
  } finally {
    // 5. Connection Close
    await mongoose.disconnect();
    console.log("🔌 MongoDB Disconnected");
    process.exit(0);
  }
};

testExcel();