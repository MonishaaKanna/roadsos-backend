import express from "express";
import multer from "multer";
import cors from "cors";
import fs from "fs";
import dotenv from "dotenv";
import { GoogleGenerativeAI } from "@google/generative-ai";

dotenv.config();

const app = express();
app.use(cors());

// Check API key
console.log("🔑 GEMINI KEY LOADED:", !!process.env.GEMINI_API_KEY);

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// File upload setup
const upload = multer({ dest: "uploads/" });

app.post("/analyze", upload.single("image"), async (req, res) => {
console.log("🔥 /analyze HIT");
try {
if (!req.file) {
return res.status(400).json({ error: "No image uploaded" });
}

// Read image
const imageBuffer = fs.readFileSync(req.file.path);
const base64Image = imageBuffer.toString("base64");

const model = genAI.getGenerativeModel({
model: "gemini-1.5-flash",
});

const prompt = `
Return ONLY valid JSON:
{
"severity": "low|medium|high",
"description": "short description",
"steps": ["step1", "step2"]
}
`;

const result = await model.generateContent({
contents: [
{
role: "user",
parts: [
{ text: prompt },
{
inlineData: {
mimeType: req.file.mimetype,
data: base64Image,
},
},
],
},
],
});

let text = result.response.text();
// clean markdown formatting
text = text.replace(/```json|```/g, "").trim();

const json = JSON.parse(text);

// delete temp file
fs.unlinkSync(req.file.path);

res.json(json);
} catch (err) {
console.error("🔥 ERROR:", err.message);
res.status(500).json({
error: err.message,
});
}
});

app.listen(3000, () => {
console.log("🚀 Server running on http://localhost:3000");
});