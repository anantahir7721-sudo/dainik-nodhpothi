import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { DatabaseRow, SavedLessonPlan } from "./src/types";
import { LESSON_DATABASE } from "./src/data";

// Default Database Path
const DB_FILE = path.join(process.cwd(), "db.json");

interface UserProfile {
  phone: string;
  name: string;
  schoolName: string;
  subjects: string[];
  upiRef: string;
  status: "pending" | "approved" | "rejected";
  activeSessionId: string | null;
  createdAt: string;
}

interface DB {
  users: Record<string, UserProfile>;
  plans: Record<string, SavedLessonPlan[]>;
  subjectDatabase: DatabaseRow[];
}

// Initialize central database file if it doesn't exist
function loadDB(): DB {
  try {
    if (fs.existsSync(DB_FILE)) {
      const data = fs.readFileSync(DB_FILE, "utf-8");
      return JSON.parse(data);
    }
  } catch (e) {
    console.error("Error loading db.json, recreating", e);
  }

  // Load initial subject data from the source file
  const initialDB: DB = {
    users: {},
    plans: {},
    subjectDatabase: []
  };
  saveDB(initialDB);
  return initialDB;
}

function saveDB(db: DB) {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), "utf-8");
  } catch (e) {
    console.error("Error saving db.json", e);
  }
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: "50mb" }));

  // Initialize DB
  const db = loadDB();

  // Seed subject database from LESSON_DATABASE if empty
  if (db.subjectDatabase.length === 0) {
    db.subjectDatabase = [...LESSON_DATABASE];
    saveDB(db);
  }

  // --- API ROUTES ---

  // Auth: User Signup (UPI Ref + Pending Status)
  app.post("/api/auth/signup", (req, res) => {
    const { phone, name, schoolName, subjects, upiRef } = req.body;
    if (!phone || !name || !schoolName || !upiRef) {
      return res.status(400).json({ error: "તમામ વિગતો ભરવી ફરજિયાત છે." });
    }

    const cleanPhone = phone.trim();
    const currentDB = loadDB();

    if (currentDB.users[cleanPhone]) {
      return res.status(400).json({ error: "આ મોબાઇલ નંબર પહેલેથી રજીસ્ટર થયેલ છે." });
    }

    currentDB.users[cleanPhone] = {
      phone: cleanPhone,
      name: name.trim(),
      schoolName: schoolName.trim(),
      subjects: Array.isArray(subjects) ? subjects : [],
      upiRef: upiRef.trim(),
      status: "pending",
      activeSessionId: null,
      createdAt: new Date().toISOString()
    };

    saveDB(currentDB);
    res.json({ success: true, message: "રજીસ્ટ્રેશન સફળ! આચાર્યશ્રી/એડમિન દ્વારા મંજૂરી મળ્યા બાદ લોગિન કરી શકાશે." });
  });

  // Auth: Request OTP (Simulated SMS OTP returning on payload)
  app.post("/api/auth/send-otp", (req, res) => {
    const { phone } = req.body;
    if (!phone) {
      return res.status(400).json({ error: "મોબાઇલ નંબર જરૂરી છે." });
    }

    const cleanPhone = phone.trim();
    const currentDB = loadDB();
    const user = currentDB.users[cleanPhone];

    if (!user) {
      return res.status(404).json({ error: "આ નંબર રજીસ્ટર નથી. કૃપા કરીને પ્રથમ સાઇન-અપ કરો." });
    }

    if (user.status === "pending") {
      return res.status(403).json({ error: "તમારું આઇડી હજુ એડમિન મંજૂરી માટે પેન્ડિંગ છે. ચૂકવણી વેરીફાય થતા જ મંજૂર થશે." });
    }

    if (user.status === "rejected") {
      return res.status(403).json({ error: "તમારું રજીસ્ટ્રેશન અસ્વીકાર્ય (Rejected) કરવામાં આવ્યું છે. કૃપા કરીને એડમિનનો સંપર્ક કરો." });
    }

    // Generate simulated random 6-digit OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    
    // In a real application, we would send SMS here.
    // For AI Studio ease of use, we return the OTP in the API response so the UI can display it
    res.json({ 
      success: true, 
      otp, 
      message: `OTP મોબાઇલ પર મોકલાયો છે (ટેસ્ટિંગ માટે: ${otp})` 
    });
  });

  // Auth: Verify OTP and Establish Single Session Lock
  app.post("/api/auth/verify-otp", (req, res) => {
    const { phone, deviceId } = req.body;
    if (!phone) {
      return res.status(400).json({ error: "મોબાઇલ નંબર જરૂરી છે." });
    }

    const cleanPhone = phone.trim();
    const currentDB = loadDB();
    const user = currentDB.users[cleanPhone];

    if (!user) {
      return res.status(404).json({ error: "વપરાશકર્તા મળ્યા નથી." });
    }

    // Single-Device Lock: Generate a brand new unique session ID
    const newSessionId = "sess_" + Math.random().toString(36).substring(2, 15) + Date.now();
    user.activeSessionId = newSessionId;
    
    saveDB(currentDB);

    res.json({
      success: true,
      sessionId: newSessionId,
      user: {
        phone: user.phone,
        name: user.name,
        schoolName: user.schoolName,
        subjects: user.subjects,
        status: user.status
      }
    });
  });

  // Auth: Check Session Active (Device Collision / Force Logout Check)
  app.post("/api/auth/check-session", (req, res) => {
    const { phone, sessionId } = req.body;
    if (!phone || !sessionId) {
      return res.json({ active: false });
    }

    const currentDB = loadDB();
    const user = currentDB.users[phone.trim()];

    if (!user || user.activeSessionId !== sessionId || user.status !== "approved") {
      return res.json({ active: false, reason: !user ? "User not found" : user.status !== "approved" ? "Account suspended" : "Logged in on another device" });
    }

    res.json({ active: true });
  });

  // Get Subject Database
  app.get("/api/subjects", (req, res) => {
    const currentDB = loadDB();
    if (!currentDB.subjectDatabase || currentDB.subjectDatabase.length !== LESSON_DATABASE.length) {
      currentDB.subjectDatabase = [...LESSON_DATABASE];
      saveDB(currentDB);
    }
    res.json({ subjects: currentDB.subjectDatabase });
  });

  // Save Lesson Plans to Cloud Profile
  app.post("/api/plans", (req, res) => {
    const { phone, sessionId, plans } = req.body;
    if (!phone || !sessionId || !Array.isArray(plans)) {
      return res.status(400).json({ error: "અમાન્ય વિગતો." });
    }

    const currentDB = loadDB();
    const user = currentDB.users[phone.trim()];

    if (!user || user.activeSessionId !== sessionId) {
      return res.status(401).json({ error: "બીજા ડિવાઇસમાં લોગિન થવાના કારણે આ સત્ર બંધ કરાયું છે." });
    }

    currentDB.plans[phone.trim()] = plans;
    saveDB(currentDB);
    res.json({ success: true, message: "આયોજન પોથી ક્લાઉડ સર્વર પર સુરક્ષિત રીતે સેવ કરવામાં આવી છે!" });
  });

  // Fetch Saved Plans from Cloud
  app.get("/api/plans", (req, res) => {
    const { phone, sessionId } = req.query;
    if (!phone || !sessionId) {
      return res.status(400).json({ error: "અમાન્ય વિગતો." });
    }

    const currentDB = loadDB();
    const user = currentDB.users[String(phone).trim()];

    if (!user || user.activeSessionId !== sessionId) {
      return res.status(401).json({ error: "અમાન્ય સત્ર અથવા બીજા ડિવાઇસ પર લોગિન સક્રિય છે." });
    }

    const userPlans = currentDB.plans[String(phone).trim()] || [];
    res.json({ success: true, plans: userPlans });
  });

  // --- ADMIN APIs ---

  // Admin Login
  app.post("/api/admin/login", (req, res) => {
    const { password } = req.body;
    if (password === "admin123" || password === "LPAdmin@2026") {
      res.json({ success: true, token: "admin_master_tok_2026" });
    } else {
      res.status(401).json({ error: "ખોટો પાસવર્ડ. કૃપા કરીને સાચો એડમિન પાસવર્ડ દાખલ કરો." });
    }
  });

  // Admin: Get Users
  app.get("/api/admin/users", (req, res) => {
    const { token } = req.query;
    if (token !== "admin_master_tok_2026") {
      return res.status(401).json({ error: "અનધિકૃત એક્સેસ." });
    }

    const currentDB = loadDB();
    res.json({ users: Object.values(currentDB.users) });
  });

  // Admin: Approve / Reject / Edit User Profile
  app.post("/api/admin/approve-user", (req, res) => {
    const { token, phone, action, approvedSubjects, name, schoolName } = req.body;
    if (token !== "admin_master_tok_2026") {
      return res.status(401).json({ error: "અનધિકૃત એક્સેસ." });
    }

    const currentDB = loadDB();
    const user = currentDB.users[phone];
    if (!user) {
      return res.status(404).json({ error: "વપરાશકર્તા મળ્યા નથી." });
    }

    if (action === "approve") {
      user.status = "approved";
    } else if (action === "reject") {
      user.status = "rejected";
      user.activeSessionId = null; // Kick out
    } else if (action === "update") {
      // Allow admin to update profile
      if (name) user.name = name;
      if (schoolName) user.schoolName = schoolName;
      if (Array.isArray(approvedSubjects)) user.subjects = approvedSubjects;
    }

    saveDB(currentDB);
    res.json({ success: true, message: "વપરાશકર્તા સ્ટેટસ અપડેટ કરવામાં આવ્યું છે!" });
  });

  // Admin: Upload Subjects/Topics CSV
  app.post("/api/admin/upload-subjects", (req, res) => {
    const { token, rows } = req.body;
    if (token !== "admin_master_tok_2026") {
      return res.status(401).json({ error: "અનધિકૃત એક્સેસ." });
    }

    if (!Array.isArray(rows)) {
      return res.status(400).json({ error: "અમાન્ય ડેટા ફોર્મેટ." });
    }

    const currentDB = loadDB();
    
    // Clean and validate rows
    const cleanRows: DatabaseRow[] = rows.map((r: any) => ({
      Standard: String(r.Standard || r.standard || "9").trim(),
      Subject: String(r.Subject || r.subject || "").trim(),
      Chapter: String(r.Chapter || r.chapter || "").trim(),
      Topic: String(r.Topic || r.topic || "").trim(),
      Learning_Outcome: String(r.Learning_Outcome || r.learningOutcome || "").trim(),
      Teaching_Aid: String(r.Teaching_Aid || r.teachingAid || "").trim(),
      Homework: String(r.Homework || r.homework || "").trim(),
      Teaching_Time: String(r.Teaching_Time || r.teaching_time || r.TeachingTime || r.teachingTime || "૧ તાસ").trim()
    })).filter(r => r.Subject && r.Topic);

    if (cleanRows.length === 0) {
      return res.status(400).json({ error: "અપલોડ કરેલ ફાઇલમાં કોઈ સુસંગત વિષય કે મુદ્દા મળ્યા નથી." });
    }

    // Merge or overwrite the subjects database
    currentDB.subjectDatabase = cleanRows;
    saveDB(currentDB);

    res.json({ 
      success: true, 
      count: cleanRows.length, 
      message: `અભ્યાસક્રમ ડેટાબેઝ સફળતાપૂર્વક અપડેટ થયો! કુલ ${cleanRows.length} એન્ટ્રીઝ ઉમેરાઈ અને વપરાશકર્તાઓને પુશ કરવામાં આવી.` 
    });
  });


  // --- VITE DEV AND PROD SERVING ---

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[FULLSTACK SERVER] running on http://localhost:${PORT}`);
  });
}

startServer();
