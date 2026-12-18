import XLSX from "xlsx";
import MisId from "../models/MisId.js";

// 1. Excel Upload Controller
export const uploadMisIdExcel = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ message: "No file uploaded." });

    const workbook = XLSX.read(req.file.buffer, { type: "buffer" });
    const sheetName = workbook.SheetNames[0];
    const sheet = workbook.Sheets[sheetName];
    const rows = XLSX.utils.sheet_to_json(sheet, { defval: "" });

    if (!rows.length) return res.status(400).json({ message: "Excel sheet is empty." });

    let inserted = 0, duplicates = 0, invalid = 0;
    const errors = [];

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      
      // Headers ko dhoondna (Name aur MIS ID)
      const keyName = Object.keys(row).find(k => k.trim().toLowerCase() === "name");
      const keyMis = Object.keys(row).find(k => ["mis id", "misid", "mis_id"].includes(k.trim().toLowerCase()));

      const rawName = keyName ? String(row[keyName]).trim() : "";
      const rawMis = keyMis ? String(row[keyMis]).trim() : "";

      if (!rawName || !rawMis) {
        invalid++;
        errors.push(`Row ${i + 2}: Missing Name or MIS ID`);
        continue;
      }

      // Check if MIS ID already exists
      const existing = await MisId.findOne({ misId: rawMis });
      if (existing) {
        duplicates++;
        continue;
      }

      await MisId.create({
        name: rawName,
        misId: rawMis,
        isUsed: false,
      });
      inserted++;
    }

    return res.status(200).json({
      message: "Excel processed successfully.",
      summary: { total: rows.length, inserted, duplicates, invalid },
      errors: errors.slice(0, 20),
    });
  } catch (err) {
    console.error("MIS Upload Error:", err);
    return res.status(500).json({ message: "Server error while uploading." });
  }
};

// 2. Get All MIS IDs (For Admin List)
export const getMisIds = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const search = req.query.search?.trim() || "";

    const filter = {};
    if (search) {
      filter.$or = [
        { misId: { $regex: search, $options: "i" } },
        { name: { $regex: search, $options: "i" } },
      ];
    }

    const total = await MisId.countDocuments(filter);
    const items = await MisId.find(filter)
      .sort({ misId: 1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate("assignedTo", "name email");

    return res.status(200).json({ items, total, page, pages: Math.ceil(total / limit) });
  } catch (err) {
    return res.status(500).json({ message: "Server error." });
  }
};

// 3. Delete MIS ID
export const deleteMisId = async (req, res) => {
  try {
    const item = await MisId.findById(req.params.id);
    if (!item) return res.status(404).json({ message: "MIS ID not found." });
    if (item.isUsed) return res.status(400).json({ message: "Cannot delete: MIS ID already used." });

    await item.deleteOne();
    return res.status(200).json({ message: "MIS ID deleted." });
  } catch (err) {
    return res.status(500).json({ message: "Server error." });
  }
};