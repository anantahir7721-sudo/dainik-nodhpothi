import React, { useState, useEffect, useRef, useMemo } from "react";
import { 
  Download, 
  Sparkles, 
  RefreshCw, 
  School as SchoolIcon, 
  User as UserIcon, 
  Calendar as CalendarIcon, 
  CheckCircle2, 
  Info, 
  AlertCircle, 
  FileSpreadsheet, 
  Edit, 
  ClipboardList, 
  Trash2, 
  FolderOpen, 
  Save,
  ChevronDown,
  ArrowRight,
  ArrowLeft,
  Clock,
  Settings,
  LogOut,
  Sliders,
  CalendarRange,
  CalendarDays,
  HelpCircle,
  QrCode,
  ShieldCheck,
  Loader2,
  Lock
} from "lucide-react";
import { motion } from "motion/react";
import { onAuthStateChanged, signOut, User as FirebaseUser } from "firebase/auth";
import { doc, getDoc, onSnapshot, serverTimestamp, setDoc, updateDoc } from "firebase/firestore";
import { auth, db, handleFirestoreError, OperationType, testConnection } from "./firebase";
import {
  ADMIN_BOOTSTRAP_EMAIL,
  DEMO_DAYS,
  SUBJECT_PRICE_INR,
  UserProfileDoc,
  addDaysYmd,
  computeAccessState,
  formatLocalYmd,
} from "./utils/accessControl";

import { LessonPlanRow, LessonPlanMeta, DatabaseRow, SavedLessonPlan, UserSession, WeeklyTimetable } from "./types";
import { StepOneProfile } from "./components/StepOneProfile";
import { StepTwoPlanner } from "./components/StepTwoPlanner";
import { StepThreeExport } from "./components/StepThreeExport";
import { AuthPortal } from "./components/AuthPortal";
import { AdminDashboard } from "./components/AdminDashboard";
import { DemoActivationCard } from "./components/DemoActivationCard";
import { PaymentModal } from "./components/PaymentModal";
import { WeeklyTimetableGenerator } from "./components/WeeklyTimetableGenerator";
import { MonthlyPlannerModal } from "./components/MonthlyPlannerModal";
import { HomeworkCombobox } from "./components/HomeworkCombobox";
import { UpdateNotifier } from "./components/UpdateNotifier";
import { HelpGuideModal } from "./components/HelpGuideModal";
import { markTrainingAndShiftPlans, saveTrainingLeaveRecord } from "./utils/trainingShift";

import { jsPDF } from "jspdf";
import html2canvas from "html2canvas";
import { 
  LESSON_DATABASE as HARDCODED_LESSON_DATABASE, 
  STANDARDS, 
  SUBJECTS, 
  TEACHING_AIDS, 
  GUJARATI_DAYS 
} from "./data";

// Helper to convert YYYY-MM-DD date to Gujarat Day Index and name
function getGujaratiDay(dateStr: string): string {
  if (!dateStr) return "";
  const date = new Date(dateStr);
  if (isNaN(date.getTime())) return "";
  const dayIndex = date.getDay(); // 0 is Sunday, 1 is Monday ...
  return GUJARATI_DAYS[dayIndex] || "";
}

// Timezone-neutral sequence of YYYY-MM-DD dates in a range
function getDatesInRange(startStr: string, endStr: string): string[] {
  const dates: string[] = [];
  if (!startStr || !endStr || startStr > endStr) return dates;
  
  const startParts = startStr.split("-").map(Number);
  const endParts = endStr.split("-").map(Number);
  
  if (startParts.length !== 3 || endParts.length !== 3) return dates;
  
  const start = new Date(startParts[0], startParts[1] - 1, startParts[2]);
  const end = new Date(endParts[0], endParts[1] - 1, endParts[2]);
  
  let current = new Date(start);
  let loopCount = 0;
  while (current <= end && loopCount < 32) {
    const y = current.getFullYear();
    const m = String(current.getMonth() + 1).padStart(2, '0');
    const d = String(current.getDate()).padStart(2, '0');
    dates.push(`${y}-${m}-${d}`);
    current.setDate(current.getDate() + 1);
    loopCount++;
  }
  return dates;
}

// Helper to format Date for screen (e.g. 03/06/2026)
function formatDateGujarati(dateStr: string): string {
  if (!dateStr) return "";
  const p = dateStr.split("-");
  if (p.length === 3) {
    return `${p[2]}/${p[1]}/${p[0]}`;
  }
  return dateStr;
}

// Generates a fully self-contained offline-capable beautiful HTML report with vector tables & CSS
function generateHtmlVectorContent(plans: SavedLessonPlan[], titleText: string): string {
  const planRowsToHtml = (plan: SavedLessonPlan, idx: number) => {
    return `
      <div class="a4-page" style="font-family: 'Anek Gujarati', 'Inter', sans-serif; box-sizing: border-box; width: 210mm; height: 297mm; padding: 15mm; margin: 0 auto; background: white; page-break-after: always; position: relative;">
        <div>
          <!-- Header Portion with border style -->
          <div style="border: 4px solid #312e81; text-align: center; border-radius: 12px; margin-bottom: 14px; background-color: #f5f7ff; padding: 10px; position: relative;">
            <h2 style="font-size: 24px; font-weight: 800; color: #1e1b4b; margin: 0 0 4px 0;">દૈનિક આયોજન પોથી</h2>
            
            <div style="display: flex; align-items: center; justify-content: center; gap: 6px; font-size: 14px; font-weight: bold; color: #334155; margin: 0 0 4px 0; line-height: 1.2;">
              <span style="font-size: 12px; font-weight: 800; color: #4338ca;">શાળા:</span>
              <span>${plan.meta.schoolName || "(શાળાનું નામ)"}</span>
            </div>
            
            <div style="display: flex; align-items: center; justify-content: center; gap: 4px; font-size: 12px; font-weight: bold; color: #64748b; margin: 0; line-height: 1.2;">
              <span>વિષય શિક્ષક:</span>
              <span style="color: #3730a3; font-weight: 800;">${plan.meta.teacherName || "(નામ)"}</span>
            </div>
          </div>

          <!-- Date / Day Bar -->
          <div style="display: grid; grid-template-columns: 1fr 1fr; background-color: #1e1b4b; color: white; font-weight: 600; padding: 8px 16px; border-radius: 8px; margin-bottom: 12px; font-size: 13px;">
            <div>તારીખ: <span style="color: #f59e0b; font-weight: bold;">${formatDateGujarati(plan.date)}</span></div>
            <div style="text-align: right;">વાર: <span style="color: #f59e0b; font-weight: bold;">${plan.meta.dayOfWeek || "—"}</span></div>
          </div>

          <!-- 8-Period Table -->
          <div style="border: 1px solid #1e1b4b; border-radius: 8px; overflow: hidden; margin-top: 10px;">
            <table style="width: 100%; border-collapse: collapse; text-align: left;">
              <thead>
                <tr style="background-color: #1e1b4b; color: white; font-size: 11px; text-transform: uppercase;">
                  <th style="padding: 8px 4px; text-align: center; border-right: 1px solid #312e81; width: 7%">તાસ</th>
                  <th style="padding: 8px 4px; text-align: center; border-right: 1px solid #312e81; width: 13%">ધોરણ/વિષય</th>
                  <th style="padding: 8px 6px; border-right: 1px solid #312e81; width: 18%">પ્રકરણ / પાઠ</th>
                  <th style="padding: 8px 6px; border-right: 1px solid #312e81; width: 35%">શીખવવાનો મુદ્દો & અધ્યયન નિષ્પત્તિ</th>
                  <th style="padding: 8px 6px; border-right: 1px solid #312e81; width: 13%">સાધન</th>
                  <th style="padding: 8px 6px; width: 14%">ગૃહકાર્ય</th>
                </tr>
              </thead>
              <tbody>
                ${plan.rows.map((row, rIdx) => {
                  const bg = rIdx % 2 === 0 ? "#ffffff" : "#f8fafc";
                  const hasContent = !!(row.subject || row.chapter || row.topic);
                  return `
                    <tr style="background-color: ${bg}; border-bottom: 1px solid #e2e8f0; font-size: 11px; color: #1e293b; height: 90px;">
                      <td style="padding: 10px 4px; text-align: center; font-weight: bold; background-color: #eef2ff; border-right: 1px solid #1e1b4b; color: #1e1b4b; vertical-align: top;">${row.periodNo}</td>
                      <td style="padding: 10px 4px; text-align: center; font-weight: bold; border-right: 1px solid #1e1b4b; color: #0f172a; vertical-align: top;">
                        ${hasContent ? `
                          <div style="display: flex; flex-direction: column; align-items: center; gap: 2px; width: 100%; box-sizing: border-box;">
                            <div style="font-size: 11px; font-weight: 800; color: #4338ca; line-height: 1.2;">ધોરણ ${row.standard || ""}</div>
                            <div style="font-size: 11.5px; font-weight: 800; color: #111827; line-height: 1.2;">${row.subject}</div>
                          </div>
                        ` : '<span style="color: #cbd5e1; font-weight: normal;">—</span>'}
                      </td>
                      <td style="padding: 10px 6px; border-right: 1px solid #1e1b4b; font-weight: 600; line-height: 1.2; vertical-align: top;">
                        ${row.chapter ? row.chapter : '<span style="color: #cbd5e1; font-weight: normal;">—</span>'}
                      </td>
                      <td style="padding: 10px 6px; border-right: 1px solid #1e1b4b; line-height: 1.2; vertical-align: top;">
                        ${row.topic ? `
                          <div style="font-weight: bold; color: #020617; margin-bottom: 4px;">${row.topic}</div>
                          ${row.learningOutcome ? `
                            <div style="font-size: 9.5px; color: #047857; border-top: 1px dashed #cbd5e1; padding-top: 4px; margin-top: 5px; line-height: 1.3;">
                              <strong style="font-weight: 800; color: #047857;">અધ્યયન નિષ્પત્તિ:</strong> ${row.learningOutcome}
                            </div>
                          ` : ''}
                        ` : '<span style="color: #cbd5e1; font-weight: normal;">—</span>'}
                      </td>
                      <td style="padding: 10px 4px; border-right: 1px solid #1e1b4b; font-weight: 500; vertical-align: top; text-align: center;">
                        ${row.teachingAid ? `
                          <div style="font-size: 11px; font-weight: bold; color: #b45309; line-height: 1.2;">
                            ${row.teachingAid}
                          </div>
                        ` : '<span style="color: #cbd5e1; font-weight: normal;">—</span>'}
                      </td>
                      <td style="padding: 10px 6px; background-color: #fffbeb; font-weight: 600; line-height: 1.2; vertical-align: top;">
                        ${row.homework ? `<div style="color: #78350f;">${row.homework}</div>` : '<span style="color: #cbd5e1; font-weight: normal;">—</span>'}
                      </td>
                    </tr>
                  `;
                }).join("")}
              </tbody>
            </table>
          </div>
        </div>

        <!-- Footer signatures (Positioned Absolutely at bottom to prevent html2canvas alignment compression) -->
        <div style="position: absolute; bottom: 15mm; left: 15mm; right: 15mm;">
          <div style="display: flex; justify-content: space-between; align-items: center; border-top: 1px solid #e2e8f0; padding-top: 8px; margin-bottom: 20px; font-size: 10px; color: #94a3b8;">
            <span>* સંયુક્ત દૈનિક પાઠ આયોજન અહેવાલ (પત્રક પેજ ${idx + 1})</span>
            <span>પત્રક આઈડી: LP-${plan.date?.replace(/-/g, "")}</span>
          </div>

          <div style="display: flex; justify-content: space-between; align-items: flex-end; padding: 0 10px;">
            <div style="text-align: center; width: 180px;">
              <div style="border-bottom: 1.5px solid #1e1b4b; width: 100%; margin-bottom: 6px;"></div>
              <p style="font-size: 11px; font-weight: bold; color: #1e293b; margin: 0 0 2px 0;">શિક્ષકની સહી</p>
              <p style="font-size: 10px; color: #4338ca; font-weight: bold; margin: 0;">${plan.meta.teacherName}</p>
            </div>
            <div style="text-align: center; width: 180px;">
              <div style="border-bottom: 1.5px solid #1e1b4b; width: 100%; margin-bottom: 6px;"></div>
              <p style="font-size: 11px; font-weight: bold; color: #1e293b; margin: 0 0 2px 0;">આચાર્યશ્રીની સહી</p>
              <p style="font-size: 10px; color: #64748b; margin: 0;">${plan.meta.schoolName || "સરકારી શાળા"}</p>
            </div>
          </div>
        </div>
      </div>
    `;
  };

  const pagesHtml = plans.map((p, i) => planRowsToHtml(p, i)).join("");

  return `
    <!DOCTYPE html>
    <html lang="gu">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>${titleText}</title>
      <style>
        @import url('https://fonts.googleapis.com/css2?family=Anek+Gujarati:wght@400;600;800&family=Inter:wght@400;600;700&display=swap');
        
        body {
          margin: 0;
          padding: 0;
          background-color: #f1f5f9;
          font-family: 'Anek Gujarati', 'Inter', sans-serif;
          -webkit-print-color-adjust: exact;
          print-color-adjust: exact;
        }

        /* Floating interaction bar */
        .no-print-bar {
          background: #1e1b4b;
          color: white;
          padding: 12px 20px;
          position: sticky;
          top: 0;
          z-index: 9999;
          box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1);
          font-family: 'Inter', sans-serif;
          display: flex;
          justify-content: space-between;
          align-items: center;
          border-bottom: 2px solid #4338ca;
        }

        .bar-title {
          font-weight: bold;
          font-size: 14px;
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .bar-desc {
          font-size: 11px;
          color: #c7d2fe;
          margin-top: 2px;
        }

        .print-btn {
          background: #f59e0b;
          color: #0f172a;
          border: none;
          padding: 10px 18px;
          border-radius: 8px;
          font-weight: 800;
          font-size: 13px;
          cursor: pointer;
          transition: background 0.15s;
          box-shadow: 0 2px 4px rgba(0,0,0,0.15);
          display: flex;
          align-items: center;
          gap: 6px;
        }

        .print-btn:hover {
          background: #fbbf24;
        }

        /* Page layout */
        .document-container {
          padding: 20px 0;
          display: flex;
          flex-direction: column;
          gap: 30px;
        }

        @media print {
          body {
            background-color: white;
          }
          .no-print-bar {
            display: none !important;
          }
          .document-container {
            padding: 0;
            gap: 0;
          }
          .a4-page {
            box-shadow: none !important;
            border: none !important;
            margin: 0 !important;
            page-break-after: always;
          }
        }

        .a4-page {
          box-shadow: 0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1);
          border: 1px solid #cbd5e1;
          border-radius: 4px;
        }
      </style>
    </head>
    <body>
      <div class="no-print-bar">
        <div>
          <div class="bar-title">✨ આયોજન પત્રક વેક્ટર ફાઈલ (૧૦૦% સચોટ પ્રિન્ટ)</div>
          <div class="bar-desc">મોબાઈલ અને કોમ્પ્યુટરમાં બિલકુલ સાચું અને હાઈ-ક્વોલિટી પ્રિન્ટ મેળવવા તથા PDF બચાવવા નીચેનું બટન દબાવો.</div>
        </div>
        <button class="print-btn" onclick="window.print()">
          🖨️ PDF સેવ કરો / પ્રિન્ટ મેળવો
        </button>
      </div>

      <div class="document-container">
        ${pagesHtml}
      </div>
    </body>
    </html>
  `;
}

// Triggers download of formatted content string as .html file
function downloadHtmlFile(content: string, filename: string) {
  const blob = new Blob([content], { type: "text/html;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

// Triggers direct download of jsPDF instance as a local browser download without opening any separate window or tab
function downloadPdfDirectly(pdf: jsPDF, filename: string) {
  try {
    const rawBlob = pdf.output("blob");
    const blob = new Blob([rawBlob], { type: "application/pdf" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", filename);
    link.target = "_self"; // Force inline processing/saving
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  } catch (err) {
    console.warn("Direct download failed, using standard fallback", err);
    pdf.save(filename);
  }
}

// Convert HTML vector content string into PDF and trigger direct download natively in precise rasterized format with perfect font/encoding rendering on every device
function convertHtmlToPdfDirectly(htmlContent: string, filename: string): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    try {
      // Create off-screen rendering container inside the main document context
      // This ensures loaded web fonts (like Anek Gujarati) and system styles have full access
      const tempContainer = document.createElement("div");
      tempContainer.id = "pdf-render-sandbox-temp-" + Date.now();
      tempContainer.style.position = "fixed";
      tempContainer.style.left = "-9999px";
      tempContainer.style.top = "0";
      tempContainer.style.width = "794px"; // Precise A4 width matching standard scale (8.27in * 96dpi = ~794px)
      tempContainer.style.backgroundColor = "white";
      tempContainer.style.zIndex = "-9999";
      tempContainer.innerHTML = htmlContent;
      document.body.appendChild(tempContainer);

      const runExporter = async () => {
        try {
          if (document.fonts) {
            // Wait for all system and Google fonts to be 100% loaded and ready in the active window
            await document.fonts.ready;
          }
        } catch (fontErr) {
          console.warn("Fonts ready query fallback:", fontErr);
        }

        // Buffer wait to allow standard DOM layout recalculations to finish cleanly to absolute precision
        setTimeout(async () => {
          try {
            const pages = tempContainer.querySelectorAll(".a4-page");
            if (pages.length === 0) {
              throw new Error("Could not find any A4 pages to print inside rendered HTML content.");
            }

            const pdf = new jsPDF({
              orientation: "p",
              unit: "mm",
              format: "a4",
              compress: true
            });

            for (let i = 0; i < pages.length; i++) {
              const pageElement = pages[i] as HTMLElement;

              // Ensure clean layouts without margin gaps or shadow boxes inside the high-res rendering
              pageElement.style.width = "210mm";
              pageElement.style.height = "297mm";
              pageElement.style.boxSizing = "border-box";
              pageElement.style.overflow = "hidden";
              pageElement.style.position = "relative";
              pageElement.style.background = "#ffffff";
              pageElement.style.margin = "0";
              pageElement.style.boxShadow = "none";
              pageElement.style.border = "none";

              // Capture perfect pixel layout with standard canvas 2.2x scaling ratio for great desktop sharpness
              const canvas = await html2canvas(pageElement, {
                scale: 2.2, 
                useCORS: true,
                logging: false,
                backgroundColor: "#ffffff",
                allowTaint: false,
              });

              const imgData = canvas.toDataURL("image/jpeg", 0.96); // High-quality JPEG output 96%

              if (i > 0) {
                pdf.addPage();
              }

              // Bind the high-res image directly onto the exact A4 layout coordinates
              pdf.addImage(imgData, "JPEG", 0, 0, 210, 297, undefined, "FAST");
            }

            downloadPdfDirectly(pdf, filename);
            resolve();
          } catch (innerErr) {
            reject(innerErr);
          } finally {
            // Cleanup the off-screen template division safely
            if (document.body.contains(tempContainer)) {
              document.body.removeChild(tempContainer);
            }
          }
        }, 350);
      };

      runExporter();
    } catch (outerErr) {
      reject(outerErr);
    }
  });
}



export default function App() {
  // Dynamic syllabus database state, defaults to hardcoded data
  const [LESSON_DATABASE, setLessonDatabase] = useState<DatabaseRow[]>(HARDCODED_LESSON_DATABASE);

  // Show Weekly Timetable Generator modal
  const [showTimetable, setShowTimetable] = useState(false);

  // Show Monthly / Annual Planner Modal (GSEB 2026-27)
  const [showMonthlyModal, setShowMonthlyModal] = useState(false);

  // Show simple Step-by-Step Help Guide Modal
  const [showHelpGuide, setShowHelpGuide] = useState(false);

  // Firebase Auth, Profile, Demo & Admin states
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfileDoc | null>(null);
  const [profileLoaded, setProfileLoaded] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loginIntent, setLoginIntent] = useState<"teacher" | "admin">("teacher");
  const [adminAccessDeniedMsg, setAdminAccessDeniedMsg] = useState<string | null>(null);
  const [showAdminPanel, setShowAdminPanel] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);

  // Subscribe to Firebase Auth state
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setFirebaseUser(u);
      setAuthReady(true);
      if (!u) {
        setUserProfile(null);
        setProfileLoaded(false);
        setIsAdmin(false);
        setShowAdminPanel(false);
        setShowPaymentModal(false);
      } else {
        testConnection();
      }
    });
    return unsub;
  }, []);

  // Load/Create user profile & listen live for admin unlocks
  useEffect(() => {
    if (!authReady || !firebaseUser) return;
    const uid = firebaseUser.uid;
    const email = firebaseUser.email || "";
    const emailVerified = firebaseUser.emailVerified === true;
    let active = true;
    let unsubProfile: (() => void) | null = null;

    const initUser = async () => {
      setProfileLoaded(false);
      setAdminAccessDeniedMsg(null);

      // Determine admin access (bootstrapped email or /admins/{uid} allowlist doc)
      let adminFlag =
        emailVerified && email.toLowerCase() === ADMIN_BOOTSTRAP_EMAIL.toLowerCase();
      if (!adminFlag && emailVerified) {
        try {
          const admDoc = await getDoc(doc(db, "admins", uid));
          if (admDoc.exists()) adminFlag = true;
        } catch {
          // Non-admin or denied read
        }
      }

      if (!active) return;
      setIsAdmin(adminFlag);
      let storedIntent: string | null = null;
      try {
        storedIntent = sessionStorage.getItem("lp_login_intent");
      } catch {
        // ignore
      }
      const effectiveIntent = storedIntent === "admin" ? "admin" : loginIntent;
      if (effectiveIntent === "admin") {
        if (adminFlag) {
          setShowAdminPanel(true);
        } else {
          setAdminAccessDeniedMsg(
            `આ Google એકાઉન્ટ (${email}) ને એડમિન પરવાનગી નથી. કૃપા કરીને અધિકૃત એડમિન એકાઉન્ટથી લોગિન કરો અથવા શિક્ષક તરીકે આગળ વધો.`
          );
        }
      }

      const userDocRef = doc(db, "users", uid);
      try {
        const snap = await getDoc(userDocRef);
        if (!snap.exists()) {
          await setDoc(userDocRef, {
            uid,
            email,
            displayName: (firebaseUser.displayName || email.split("@")[0] || "શિક્ષક").slice(0, 120),
            photoURL: (firebaseUser.photoURL || "").slice(0, 500),
            schoolName: (localStorage.getItem("lp_school_name") || "").slice(0, 160),
            role: "user",
            demoUsed: false,
            demoSubject: "",
            demoStartDate: "",
            demoEndDate: "",
            demoActivatedAt: null,
            unlockedSubjects: [],
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${uid}`);
      }

      unsubProfile = onSnapshot(
        userDocRef,
        (docSnap) => {
          if (!active) return;
          if (docSnap.exists()) {
            const data = docSnap.data() as UserProfileDoc;
            setUserProfile(data);
            setProfileLoaded(true);
          }
        },
        (err) => {
          handleFirestoreError(err, OperationType.GET, `users/${uid}`);
        }
      );
    };

    initUser().catch((err) => {
      console.error("Failed to initialize user profile:", err);
      if (active) setProfileLoaded(true);
    });

    return () => {
      active = false;
      if (unsubProfile) unsubProfile();
    };
  }, [authReady, firebaseUser, loginIntent]);

  const access = useMemo(
    () => computeAccessState(userProfile, isAdmin),
    [userProfile, isAdmin]
  );

  const handleActivateDemo = async (subject: string) => {
    if (!firebaseUser) return;
    const todayStr = formatLocalYmd(new Date());
    const endStr = addDaysYmd(todayStr, DEMO_DAYS - 1);
    const uid = firebaseUser.uid;
    try {
      await updateDoc(doc(db, "users", uid), {
        demoUsed: true,
        demoSubject: subject,
        demoStartDate: todayStr,
        demoEndDate: endStr,
        demoActivatedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setSelectedTeacherSubjects([subject]);
      setStatusMsg({
        type: "success",
        msg: `🎁 અભિનંદન! '${subject}' માટે તમારો ${DEMO_DAYS} દિવસનો ફ્રી ડેમો (${formatDateGujarati(todayStr)} થી ${formatDateGujarati(endStr)}) શરૂ થઈ ગયો છે!`,
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      setLoginIntent("teacher");
      setAdminAccessDeniedMsg(null);
      setShowAdminPanel(false);
      setShowPaymentModal(false);
    } catch (err) {
      console.error("Logout failed:", err);
    }
  };

  // Master Timetable accessor
  const getMasterTimetable = (): WeeklyTimetable => {
    try {
      const saved = localStorage.getItem("lp_master_timetable_v1");
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error("Failed to load master timetable", e);
    }
    const gujDays = ["સોમવાર", "મંગળવાર", "બુધવાર", "ગુરુવાર", "શુક્રવાર", "શનિવાર"];
    const initial: WeeklyTimetable = {};
    gujDays.forEach((day) => {
      initial[day] = Array.from({ length: 8 }, (_, i) => ({
        type: "free",
        value: "",
        standard: "9"
      }));
    });
    return initial;
  };

  // Main Metadata States (stored in localStorage for convenience)
  const [meta, setMeta] = useState<LessonPlanMeta>(() => {
    const today = new Date().toISOString().split("T")[0];
    const savedName = localStorage.getItem("lp_user_name");
    const savedSchool = localStorage.getItem("lp_school_name");
    return {
      date: today,
      dayOfWeek: getGujaratiDay(today),
      teacherName: savedName || "આનંદ આહીર",
      schoolName: savedSchool || "સરકારી માધ્યમિક શાળા"
    };
  });

  // State for the 8 period rows
  const [rows, setRows] = useState<LessonPlanRow[]>(() => {
    return Array.from({ length: 8 }, (_, i) => ({
      periodNo: i + 1,
      standard: "9",
      subject: "",
      chapter: "",
      topic: "",
      learningOutcome: "",
      teachingAid: "",
      homework: "",
      isManualMode: false
    }));
  });

  // State to store which subjects are selected as taught by the teacher
  const [selectedTeacherSubjects, setSelectedTeacherSubjects] = useState<string[]>(() => {
    try {
      const stored = localStorage.getItem("lp_subjects");
      if (stored) {
        const parsed: string[] = JSON.parse(stored);
        // Normalize any old English keys to only "English (S.L.)" and deduplicate
        const normalized = parsed.map(s => 
          (s === "અંગ્રેજી" || s === "English" || s === "અંગ્રેજી (S.L.)") ? "English (S.L.)" : s
        );
        return Array.from(new Set(normalized));
      }
    } catch (e) {
      console.error("Failed to load subjects", e);
    }
    return ["ગણિત", "વિજ્ઞાન", "સામાજિક વિજ્ઞાન", "ગુજરાતી", "English (S.L.)", "હિન્દી", "સંસ્કૃત"];
  });

  // Persist selected subjects to localStorage
  useEffect(() => {
    localStorage.setItem("lp_subjects", JSON.stringify(selectedTeacherSubjects));
  }, [selectedTeacherSubjects]);

  // Synchronize latest syllabus database from backend
  useEffect(() => {
    const loadSubjects = async () => {
      try {
        const res = await fetch("/api/subjects");
        if (res.ok) {
          const data = await res.json();
          if (data.subjects && data.subjects.length > 0) {
            setLessonDatabase(data.subjects);
          }
        }
      } catch (err) {
        console.warn("Could not load database rows from backend", err);
      }
    };
    loadSubjects();
  }, []);

  // Restrict subjects shown in planner dropdowns strictly to allowed (unlocked or active demo) subjects
  const effectiveTeacherSubjects = useMemo(() => {
    if (!access.hasAnyActiveAccess) return [];
    const allowedSet = new Set(access.allowedSubjects);
    const intersection = selectedTeacherSubjects.filter((s) => allowedSet.has(s));
    if (intersection.length > 0) return intersection;
    return access.allowedSubjects;
  }, [access.hasAnyActiveAccess, access.allowedSubjects, selectedTeacherSubjects]);

  const toggleTeacherSubject = (subj: string) => {
    if (!access.isAdmin && !access.allowedSubjects.includes(subj)) {
      setShowPaymentModal(true);
      return;
    }
    setSelectedTeacherSubjects(prev => {
      if (prev.includes(subj)) {
        if (prev.length <= 1) return prev;
        return prev.filter(s => s !== subj);
      } else {
        return [...prev, subj];
      }
    });
  };

  // State for Saved Lesson Plans
  const [savedPlans, setSavedPlans] = useState<SavedLessonPlan[]>(() => {
    try {
      const saved = localStorage.getItem("saved_lesson_plans");
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      console.error("Failed to load saved plans:", e);
      return [];
    }
  });

  // Sync saved plans to localStorage
  useEffect(() => {
    localStorage.setItem("saved_lesson_plans", JSON.stringify(savedPlans));
  }, [savedPlans]);

  // Date Range selections
  const [rangeStartDate, setRangeStartDate] = useState<string>(() => {
    return new Date().toISOString().split("T")[0];
  });
  const [rangeEndDate, setRangeEndDate] = useState<string>(() => {
    return new Date().toISOString().split("T")[0];
  });
  
  // Print Mode State Setup
  const [printScope, setPrintScope] = useState<"single" | "range">("single");
  const [includeEmptyDays, setIncludeEmptyDays] = useState<boolean>(true);

  // Multi-page Range PDF States
  const [rangePdfActivePlan, setRangePdfActivePlan] = useState<SavedLessonPlan | null>(null);
  const [isGeneratingRangePdf, setIsGeneratingRangePdf] = useState(false);
  const [rangePdfProgress, setRangePdfProgress] = useState({ current: 0, total: 0 });

  // Track status message
  const [statusMsg, setStatusMsg] = useState<{ type: "success" | "error" | "info"; msg: string } | null>({
    type: "info",
    msg: "તમારા રોજના ૮ તાસનું આયોજન નીચેના ટેબલમાં કરો. ડેટા ઓટો-ફીલ પણ કરી શકો છો અને સેવ પણ કરી શકો છો!"
  });

  const [activeStep, setActiveStep] = useState<1 | 2 | 3>(1);
  const [openAidIndex, setOpenAidIndex] = useState<number | null>(null);

  // Save active lesson plan to lists
  const saveCurrentPlan = () => {
    if (!meta.date) {
      setStatusMsg({
        type: "error",
        msg: "કૃપા કરીને આયોજન સેવ કરવા માટે તારીખ પસંદ કરો."
      });
      return;
    }

    const hasAnyContent = rows.some(r => r.subject || r.chapter || r.topic);
    if (!hasAnyContent) {
      setStatusMsg({
        type: "error",
        msg: "કોઈ પણ વિગત ભર્યા વગર ખાલી આયોજન પત્રક સેવ કરી ન શકાય!"
      });
      return;
    }

    const existingIndex = savedPlans.findIndex(p => p.date === meta.date);
    const newPlan: SavedLessonPlan = {
      date: meta.date,
      meta: { ...meta },
      rows: rows.map(r => ({ ...r }))
    };

    setSavedPlans(prev => {
      let updated = [...prev];
      if (existingIndex > -1) {
        updated[existingIndex] = newPlan;
      } else {
        updated.push(newPlan);
      }
      // Sort plans chronologically descending
      return updated.sort((a, b) => b.date.localeCompare(a.date));
    });

    setStatusMsg({
      type: "success",
      msg: `તારીખ ${formatDateGujarati(meta.date)} નું દૈનિક આયોજન પત્રક સફળતાપૂર્વક સાચવવામાં (Save) આવ્યું છે! નીચે ઇતિહાસમાં તે જોવા મળશે.`
    });
  };

  // Mark current day as Training and automatically shift its 8-period plan to the next school day
  const handleMarkTrainingAndShift = (trainingNote: string) => {
    if (!meta.date) {
      setStatusMsg({
        type: "error",
        msg: "કૃપા કરીને પહેલા તારીખ પસંદ કરો."
      });
      return;
    }

    const skipSet = new Set<string>();
    try {
      const savedLeaves = localStorage.getItem("lp_teacher_leaves_2026");
      if (savedLeaves) {
        const parsed = JSON.parse(savedLeaves);
        if (Array.isArray(parsed)) {
          parsed.forEach((l: { date?: string }) => {
            if (l?.date) skipSet.add(l.date);
          });
        }
      }
    } catch {
      // ignore parse errors
    }

    const result = markTrainingAndShiftPlans({
      plans: savedPlans,
      targetDate: meta.date,
      targetRowsOverride: rows,
      targetMeta: meta,
      trainingNote,
      skipDates: skipSet,
      sortOrder: "desc",
    });

    setSavedPlans(result.updatedPlans);
    saveTrainingLeaveRecord(meta.date, trainingNote);

    if (result.movedToDate && result.movedRows) {
      setMeta({
        ...meta,
        date: result.movedToDate,
        dayOfWeek: getGujaratiDay(result.movedToDate),
      });
      setRows(result.movedRows.map((r, i) => ({ ...r, periodNo: i + 1 })));
      setStatusMsg({
        type: "success",
        msg: `✅ ${formatDateGujarati(meta.date)} ને 'તાલીમ (Training): ${trainingNote}' તરીકે સેવ કરી દીધું છે અને તેનું આયોજન આગળના દિવસે ${formatDateGujarati(result.movedToDate)} પર સુરક્ષિત ખસેડી દીધું છે!`
      });
    } else {
      setRows(result.trainingPlan.rows.map((r) => ({ ...r })));
      setStatusMsg({
        type: "success",
        msg: `✅ ${formatDateGujarati(meta.date)} ને 'તાલીમ (Training): ${trainingNote}' તરીકે સેવ કરી દીધું છે!`
      });
    }
  };

  // Load selected plan back into editing form
  const loadSavedPlan = (plan: SavedLessonPlan) => {
    setMeta({ ...plan.meta });
    setRows(plan.rows.map(r => ({ ...r })));
    setStatusMsg({
      type: "success",
      msg: `તારીખ ${formatDateGujarati(plan.date)} નું સેવ કરેલ આયોજન પત્રક સફળતાપૂર્વક લોડ કરવામાં આવ્યું છે. તમો એમાં સુધારા-વધારા કરીને ફરીથી સેવ કરી શકો છો.`
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Delete plan from lists
  const deleteSavedPlan = (dateStr: string) => {
    if (confirm(`શું તમે ખરેખર તારીખ ${formatDateGujarati(dateStr)} નું સેવ કરેલ આયોજન લિસ્ટમાંથી કાઢી નાખવા ઈચ્છો છો?`)) {
      setSavedPlans(prev => prev.filter(p => p.date !== dateStr));
      setStatusMsg({
        type: "info",
        msg: `તારીખ ${formatDateGujarati(dateStr)} નું સેવ કરેલ આયોજન પત્રક કાઢી નાખવામાં આવ્યું છે.`
      });
    }
  };

  // Filter and build plans for each date in selected range (inclusive)
  const matchingPlansForRange = useMemo(() => {
    const dates = getDatesInRange(rangeStartDate, rangeEndDate);
    const plans: SavedLessonPlan[] = [];
    
    for (const dateStr of dates) {
      // 1. Try to find an existing saved plan
      const saved = savedPlans.find(p => p.date === dateStr);
      if (saved) {
        plans.push(saved);
        continue;
      }
      
      // 2. Try to match currently edited active plan if its date is this dateStr
      if (meta.date === dateStr) {
        plans.push({
          date: dateStr,
          meta: { ...meta },
          rows: rows.map(r => ({ ...r }))
        });
        continue;
      }
      
      // 3. Fallback: If includeEmptyDays is true, generate a beautiful empty daily lesson plan template
      if (includeEmptyDays) {
        const dayName = getGujaratiDay(dateStr);
        const emptyRows = Array.from({ length: 8 }, (_, i) => ({
          periodNo: i + 1,
          standard: "",
          subject: "",
          chapter: "",
          topic: "",
          learningOutcome: "",
          teachingAid: "",
          homework: ""
        }));
        
        plans.push({
          date: dateStr,
          meta: {
            ...meta,
            date: dateStr,
            dayOfWeek: dayName
          },
          rows: emptyRows
        });
      }
    }
    
    return plans.sort((a, b) => a.date.localeCompare(b.date));
  }, [rangeStartDate, rangeEndDate, savedPlans, meta, rows, includeEmptyDays]);

  // Generate combined PDF report for dates in range via direct high-fidelity canvas compilation
  const downloadRangePdf = async () => {
    if (matchingPlansForRange.length === 0) {
      setStatusMsg({
        type: "error",
        msg: "પસંદ કરેલ તારીખ ગાળામાં કોઈ સેવ કરેલા આયોજન પત્રકો મળ્યા નથી."
      });
      return;
    }

    if (access.isDemoOnlyMode && matchingPlansForRange.length > DEMO_DAYS) {
      setStatusMsg({
        type: "error",
        msg: `ફ્રી ડેમોમાં એકસાથે વધુમાં વધુ ${DEMO_DAYS} દિવસની PDF જ ડાઉનલોડ કરી શકાય છે. સંપૂર્ણ ઍક્સેસ માટે ₹${SUBJECT_PRICE_INR}/વિષય અનલોક કરો.`
      });
      setShowPaymentModal(true);
      return;
    }

    setIsGeneratingRangePdf(true);
    setStatusMsg({
      type: "info",
      msg: `બધા આયોજન પત્રકો તૈયાર થઈ રહ્યાં છે અને પીડીએફ ડાયરેક્ટ ડાઉનલોડ ચાલુ છે... કૃપા કરીને થોડી સેકન્ડ રાહ જુઓ! ⏳`
    });

    try {
      const title = `સંયુક્ત આયોજન પત્રક અહેવાલ (${rangeStartDate} થી ${rangeEndDate})`;
      const content = generateHtmlVectorContent(matchingPlansForRange, title);
      const filename = `Lesson_Plans_${rangeStartDate}_to_${rangeEndDate}.pdf`;

      await convertHtmlToPdfDirectly(content, filename);

      setStatusMsg({
        type: "success",
        msg: `અભિનંદન! પસંદ કરેલ ગાળાના ${matchingPlansForRange.length} દિવસોની ૧૦૦% આબેહૂબ સુંદર સંયુક્ત PDF ફાઈલ સફળતાપૂર્વક ડાઉનલોડ થઈ ગઈ છે! 📥`
      });
    } catch (err) {
      console.error("Failed to generate range PDF:", err);
      setStatusMsg({
        type: "error",
        msg: "પીડીએફ ડાયરેક્ટ બનાવવામાં સમસ્યા આવી. કૃપા કરીને ફરી ટ્રાય કરો."
      });
    } finally {
      setIsGeneratingRangePdf(false);
    }
  };

  // Reference to A4 Print Div
  const printAreaRef = useRef<HTMLDivElement>(null);

  // Update Gujarati Day of Week automatically when Date changes
  useEffect(() => {
    const calculatedDay = getGujaratiDay(meta.date);
    setMeta(prev => ({
      ...prev,
      dayOfWeek: calculatedDay
    }));
  }, [meta.date]);

  // Handle meta text inputs
  const handleMetaChange = (field: keyof LessonPlanMeta, value: string) => {
    setMeta(prev => ({
      ...prev,
      [field]: value
    }));
    if (field === "teacherName") {
      localStorage.setItem("lp_user_name", value);
    } else if (field === "schoolName") {
      localStorage.setItem("lp_school_name", value);
    }
  };

  // Pre-populate sample entries strictly from allowed (unlocked/demo) subjects
  const autoFillSampleData = () => {
    const allowedSet = new Set(effectiveTeacherSubjects);
    const matchingDb = LESSON_DATABASE.filter((item) => allowedSet.has(item.Subject));
    if (matchingDb.length === 0) {
      setStatusMsg({
        type: "info",
        msg: "તમારા અનલોક કરેલા વિષય માટે ઓટો-સેમ્પલ ડેટા હાલમાં ઉપલબ્ધ નથી — તમે 'જાતે લખો' મોડથી આયોજન ભરી શકો છો."
      });
      return;
    }
    const updatedRows = rows.map((row, i) => {
      const csvItem = matchingDb[i % matchingDb.length];
      return {
        ...row,
        standard: csvItem.Standard || "9",
        subject: csvItem.Subject,
        chapter: csvItem.Chapter,
        topic: csvItem.Topic,
        learningOutcome: csvItem.Learning_Outcome,
        teachingAid: csvItem.Teaching_Aid,
        homework: csvItem.Homework,
        teachingTime: csvItem.Teaching_Time || "",
        isManualMode: false
      };
    });
    setRows(updatedRows);
    setStatusMsg({
      type: "success",
      msg: `તમારા વિષય મુજબ 8 તાસનું નમૂના આયોજન સફળતાપૂર્વક લોડ કરવામાં આવ્યું છે!`
    });
  };

  // Reset/Clear everything
  const clearAllRows = () => {
    setRows(
      Array.from({ length: 8 }, (_, i) => ({
        periodNo: i + 1,
        standard: "9",
        subject: "",
        chapter: "",
        topic: "",
        learningOutcome: "",
        teachingAid: "",
        homework: "",
        isManualMode: false
      }))
    );
    setStatusMsg({
      type: "info",
      msg: "બધા જ ખાનાઓ ખાલી કરવામાં આવ્યા છે."
    });
  };

  // Handle updating a single field in a row
  const updateRowField = (index: number, field: keyof LessonPlanRow, value: any) => {
    setRows(prevRows => {
      const newRows = [...prevRows];
      const target = { ...newRows[index] };
      
      // Update the specific field
      (target as any)[field] = value;

      // Reset nested dropdown fields if parents changed
      if (field === "subject") {
        target.chapter = "";
        target.topic = "";
        target.learningOutcome = "";
        target.teachingAid = "";
        target.homework = "";
        if (value === "અન્ય") {
          target.chapter = "અન્ય શૈક્ષણિક/વહીવટી પ્રવૃત્તિઓ";
        }
      } else if (field === "chapter") {
        target.topic = "";
        target.learningOutcome = "";
        target.teachingAid = "";
        target.homework = "";
      } else if (field === "topic") {
        if (target.subject === "અન્ય") {
          const anyTopicRecord: Record<string, { lo: string; aid: string; hw: string }> = {
            "નોટબુક તપાસવી": { 
              lo: "", 
              aid: "—", 
              hw: "—" 
            },
            "વહીવટી કામગીરી": { 
              lo: "", 
              aid: "—", 
              hw: "—" 
            },
            "ઓનલાઇન કામગીરી": { 
              lo: "", 
              aid: "—", 
              hw: "—" 
            },
            "ઓફિસ વર્ક": { 
              lo: "", 
              aid: "—", 
              hw: "—" 
            },
            "શિષ્યવૃતિ કામગીરી": { 
              lo: "", 
              aid: "—", 
              hw: "—" 
            },
            "Udice+ કામગીરી": { 
              lo: "", 
              aid: "—", 
              hw: "—" 
            },
            "અન્ય વિશેષ પ્રવૃત્તિ": { 
              lo: "", 
              aid: "—", 
              hw: "—" 
            }
          };
          const matched = anyTopicRecord[value];
          if (matched) {
            target.learningOutcome = matched.lo;
            target.teachingAid = matched.aid;
            target.homework = matched.hw;
          } else {
            target.learningOutcome = "";
            target.teachingAid = "";
            target.homework = "";
          }
        } else {
          // Find matching record from database to auto-fill Learning Outcome, Aid, Homework
          const matchedRecord = LESSON_DATABASE.find(
            item => 
              item.Standard === target.standard && 
              item.Subject === target.subject && 
              item.Chapter === target.chapter && 
              item.Topic === value
          );

          if (matchedRecord) {
            target.learningOutcome = matchedRecord.Learning_Outcome;
            target.teachingAid = matchedRecord.Teaching_Aid;
            target.homework = matchedRecord.Homework;
            target.teachingTime = matchedRecord.Teaching_Time || "";
          } else {
            target.learningOutcome = "";
            target.teachingAid = "";
            target.homework = "";
            target.teachingTime = "";
          }
        }
      }

      newRows[index] = target;
      return newRows;
    });
  };

  // Toggle Edit Mode (Manual override vs Dropdown cascading)
  const toggleRowMode = (index: number) => {
    setRows(prevRows => {
      const newRows = [...prevRows];
      const isManual = !!newRows[index].isManualMode;
      newRows[index] = {
        ...newRows[index],
        isManualMode: !isManual,
        // Keep values or reset if changing
      };
      return newRows;
    });
  };

  const handleSubjectChange = (index: number, subject: string) => {
    setRows(prevRows => {
      const newRows = [...prevRows];
      newRows[index] = {
        ...newRows[index],
        subject,
        chapter: "",
        topic: "",
        learningOutcome: "",
        teachingAid: "",
      };
      return newRows;
    });
  };

  const handleChapterChange = (index: number, chapter: string) => {
    setRows(prevRows => {
      const newRows = [...prevRows];
      newRows[index] = {
        ...newRows[index],
        chapter,
        topic: "",
        learningOutcome: "",
        teachingAid: "",
      };
      return newRows;
    });
  };

  const handleTopicChange = (index: number, topic: string) => {
    setRows(prevRows => {
      const newRows = [...prevRows];
      const matched = LESSON_DATABASE.find(
        item => 
          item.Standard === newRows[index].standard && 
          item.Subject === newRows[index].subject && 
          item.Chapter === newRows[index].chapter && 
          item.Topic === topic
      );
      newRows[index] = {
        ...newRows[index],
        topic,
        learningOutcome: matched ? matched.Learning_Outcome : "",
        teachingAid: matched ? matched.Teaching_Aid || "" : "",
        teachingTime: matched ? matched.Teaching_Time || "" : "",
      };
      return newRows;
    });
  };

  // Trigger Direct High-Fidelity PDF download/save for the current active daily calendar plan
  const downloadLessonPlanPdf = async () => {
    setStatusMsg({
      type: "info",
      msg: "દૈનિક આયોજન પત્રકની હાઈ-ક્વોલિટી PDF ડાયરેક્ટ ડાઉનલોડ માટે તૈયાર થઈ રહી છે... ⏳"
    });

    try {
      const currentPlan: SavedLessonPlan = {
        date: meta.date,
        meta: { ...meta },
        rows: [...rows]
      };

      const title = `દૈનિક આયોજન પત્રક (${formatDateGujarati(meta.date)})`;
      const content = generateHtmlVectorContent([currentPlan], title);
      const filename = `Lesson_Plan_${meta.date}.pdf`;

      await convertHtmlToPdfDirectly(content, filename);

      setStatusMsg({
        type: "success",
        msg: "દૈનિક આયોજન પત્રક પીડીએફ તરીકે સફળતાપૂર્વક ડાઉનલોડ થઈ ગયું છે! 📥"
      });
    } catch (err) {
      console.error("Failed to generate daily PDF:", err);
      setStatusMsg({
        type: "error",
        msg: "પીડીએફ ડાયરેક્ટ ડાઉનલોડ કરવામાં સમસ્યા આવી. પ્રિન્ટર વિન્ડો પણ વાપરી શકો છો."
      });
    }
  };

  // Trigger Native high-fidelity print for the current active daily calendar plan via print window
  const triggerDirectPrint = () => {
    setPrintScope("single");
    setStatusMsg({
      type: "success",
      msg: "આયોજન પત્રક પ્રિન્ટ કરવા માટે સિસ્ટમ પ્રિન્ટર વિન્ડો શરુ કરેલ છે! 🖨️"
    });
    setTimeout(() => {
      window.print();
    }, 150);
  };

  // Automatically restore print scope to 'single' after print dialog is closed
  useEffect(() => {
    const handleAfterPrint = () => {
      setPrintScope("single");
    };
    window.addEventListener("afterprint", handleAfterPrint);
    return () => {
      window.removeEventListener("afterprint", handleAfterPrint);
    };
  }, []);

  // Wait for Firebase Auth & Profile hydration
  if (!authReady || (firebaseUser && !profileLoaded)) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center gap-3 p-4 font-sans text-slate-700">
        <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
        <p className="text-sm font-bold">દૈનિક આયોજન પોથી લોડ થઈ રહી છે...</p>
      </div>
    );
  }

  // Gate 1: Not logged in (or failed admin login attempt)
  if (!firebaseUser || adminAccessDeniedMsg) {
    return (
      <AuthPortal
        adminAccessDeniedMessage={adminAccessDeniedMsg}
        currentEmail={firebaseUser?.email}
        onModeSelected={(mode) => setLoginIntent(mode)}
        onClearNotice={() => setAdminAccessDeniedMsg(null)}
      />
    );
  }

  // Gate 2: Admin Dashboard view
  if (isAdmin && showAdminPanel) {
    return (
      <AdminDashboard
        adminEmail={firebaseUser.email || ""}
        onClose={() => setShowAdminPanel(false)}
      />
    );
  }

  // Gate 3: New user (demo not yet used, no subjects unlocked) -> Offer 1-time demo OR direct ₹99 payment
  if (!isAdmin && !access.hasAnyActiveAccess && !access.demoUsed) {
    if (showPaymentModal) {
      return (
        <PaymentModal
          isOpen={true}
          onClose={() => setShowPaymentModal(false)}
          userId={firebaseUser.uid}
          userEmail={firebaseUser.email || ""}
          userName={userProfile?.displayName || firebaseUser.displayName || ""}
          schoolName={meta.schoolName}
          unlockedSubjects={access.unlockedSubjects}
          onLogout={handleLogout}
        />
      );
    }
    return (
      <DemoActivationCard
        userName={userProfile?.displayName || firebaseUser.displayName || ""}
        userEmail={firebaseUser.email || ""}
        onActivateDemo={handleActivateDemo}
        onOpenPayment={() => setShowPaymentModal(true)}
        onLogout={handleLogout}
      />
    );
  }

  // Gate 4: Demo expired & no unlocked subjects -> Blocking ₹99 UPI QR payment screen
  if (!isAdmin && !access.hasAnyActiveAccess && access.demoUsed) {
    return (
      <PaymentModal
        isOpen={true}
        blockingMode={true}
        onClose={() => {}}
        userId={firebaseUser.uid}
        userEmail={firebaseUser.email || ""}
        userName={userProfile?.displayName || firebaseUser.displayName || ""}
        schoolName={meta.schoolName}
        unlockedSubjects={access.unlockedSubjects}
        demoExpiredMessage={`તમારો ${DEMO_DAYS} દિવસનો ફ્રી ડેમો (${access.demoSubject}) પૂરો થઈ ગયો છે. આગળ વાપરવા માટે ₹${SUBJECT_PRICE_INR}/વિષય UPI QR થી પેમેન્ટ કરી સ્ક્રીનશોટ મોકલો.`}
        onLogout={handleLogout}
      />
    );
  }

  return (
    <div 
      data-print-scope={printScope}
      className="min-h-screen bg-slate-50 text-slate-800 pb-16 safe-bottom outline-none font-sans antialiased selection:bg-indigo-100"
    >
      <UpdateNotifier />

      <PaymentModal
        isOpen={showPaymentModal}
        onClose={() => setShowPaymentModal(false)}
        userId={firebaseUser.uid}
        userEmail={firebaseUser.email || ""}
        userName={userProfile?.displayName || firebaseUser.displayName || ""}
        schoolName={meta.schoolName}
        unlockedSubjects={access.unlockedSubjects}
      />
      
      {/* Premium Elegant Header Banner */}
      <header className="bg-gradient-to-r from-blue-700 via-indigo-800 to-indigo-900 border-b border-indigo-700 shadow-lg text-white safe-top no-print">
        <div className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-6 py-4 sm:py-6 md:py-7 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3 sm:gap-4 w-full lg:w-auto">
            <div className="p-2.5 sm:p-3 bg-white/10 rounded-2xl backdrop-blur-md shadow-inner border border-white/20 shrink-0">
              <ClipboardList className="w-6 h-6 sm:w-8 sm:h-8 text-amber-300" />
            </div>
            <div className="min-w-0">
              <span className="text-[11px] sm:text-xs uppercase tracking-wider text-indigo-200 font-bold block mb-0.5 truncate">શિક્ષક શૈક્ષણિક સહાયક • {meta.teacherName || firebaseUser.displayName || "ગુજરાત શિક્ષક મિત્ર"}</span>
              <h1 className="text-xl sm:text-2xl md:text-3xl font-extrabold tracking-tight font-display mb-0.5">દૈનિક આયોજન પોથી</h1>
              <p className="text-[11px] sm:text-xs md:text-sm text-indigo-100/90 font-medium font-sans truncate flex items-center gap-2 flex-wrap">
                <span className="truncate">{firebaseUser.email}</span>
                <button
                  type="button"
                  onClick={() => window.dispatchEvent(new CustomEvent("app:check-update"))}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white/15 hover:bg-white/25 text-amber-200 text-[10px] sm:text-[11px] font-bold cursor-pointer transition shrink-0"
                  title="અપડેટ તપાસો"
                >
                  v{import.meta.env.VITE_APP_VERSION || "1.0.0"} • અપડેટ તપાસો
                </button>
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:flex lg:flex-wrap items-stretch lg:items-center gap-2 sm:gap-2.5 w-full lg:w-auto">
            <button
              onClick={() => setShowMonthlyModal(true)}
              className="flex items-center justify-center gap-2 px-3 sm:px-4 py-2.5 bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 font-black rounded-xl shadow-lg border border-amber-300/60 transition-all duration-200 text-xs sm:text-sm active:scale-95 cursor-pointer ring-2 ring-amber-400/30"
            >
              <CalendarRange className="w-4 h-4 text-slate-950 shrink-0" />
              માસવાર આયોજન 📅
            </button>

            <button
              onClick={() => setShowTimetable(prev => !prev)}
              className="flex items-center justify-center gap-2 px-3 sm:px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold rounded-xl shadow-md border border-indigo-500/30 transition-all duration-200 text-xs sm:text-sm active:scale-95 cursor-pointer"
            >
              <Clock className="w-4 h-4 text-amber-300 animate-pulse shrink-0" />
              ટાઇમ ટેબલ ⚡
            </button>

            <button
              onClick={autoFillSampleData}
              className="flex items-center justify-center gap-2 px-3 sm:px-4 py-2.5 bg-white/10 hover:bg-white/20 text-white font-bold rounded-xl shadow-md border border-white/20 transition-all duration-200 text-xs sm:text-sm active:scale-95 cursor-pointer"
            >
              <Sparkles className="w-4 h-4 fill-current text-amber-300 shrink-0" />
              નમૂનો ભરો
            </button>

            <button
              onClick={() => setShowHelpGuide(true)}
              className="flex items-center justify-center gap-1.5 px-3 sm:px-3.5 py-2.5 bg-emerald-500/90 hover:bg-emerald-400 text-slate-950 font-black rounded-xl shadow-md border border-emerald-300/50 transition-all duration-200 text-xs sm:text-sm active:scale-95 cursor-pointer"
            >
              <HelpCircle className="w-4 h-4 shrink-0" />
              મદદ
            </button>

            {!isAdmin && access.lockedSubjects.length > 0 && (
              <button
                onClick={() => setShowPaymentModal(true)}
                className="flex items-center justify-center gap-1.5 px-3 sm:px-3.5 py-2.5 bg-rose-500 hover:bg-rose-400 text-white font-black rounded-xl shadow-md border border-rose-300/50 transition-all duration-200 text-xs sm:text-sm active:scale-95 cursor-pointer"
              >
                <QrCode className="w-4 h-4 shrink-0" />
                અનલોક (₹{SUBJECT_PRICE_INR})
              </button>
            )}

            {isAdmin && (
              <button
                onClick={() => setShowAdminPanel(true)}
                className="flex items-center justify-center gap-1.5 px-3 sm:px-3.5 py-2.5 bg-amber-300 hover:bg-amber-200 text-indigo-950 font-black rounded-xl shadow-md border border-white/40 transition-all duration-200 text-xs sm:text-sm active:scale-95 cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4 shrink-0" />
                એડમિન પેનલ
              </button>
            )}

            <button
              onClick={handleLogout}
              className="flex items-center justify-center gap-1.5 px-3 py-2.5 bg-white/10 hover:bg-white/20 text-indigo-100 font-bold rounded-xl border border-white/20 transition-all duration-200 text-xs sm:text-sm active:scale-95 cursor-pointer"
              title="લોગઆઉટ કરો"
            >
              <LogOut className="w-4 h-4 shrink-0" />
              લોગઆઉટ
            </button>
          </div>
        </div>

        {/* Active Demo Banner */}
        {!isAdmin && access.isDemoOnlyMode && (
          <div className="bg-amber-400 text-slate-950 px-4 py-2 text-xs font-extrabold flex flex-wrap items-center justify-center gap-2 border-t border-amber-300">
            <Lock className="w-3.5 h-3.5 shrink-0" />
            <span>
              ફ્રી ડેમો ચાલુ છે: <strong>{access.demoSubject}</strong> •{" "}
              <strong>{access.demoDaysRemaining} દિવસ બાકી</strong> (મહત્તમ ૧ અઠવાડિયું અને ૧ વિષય)
            </span>
            <button
              type="button"
              onClick={() => setShowPaymentModal(true)}
              className="px-2.5 py-0.5 rounded-full bg-indigo-950 text-amber-300 text-[11px] font-black cursor-pointer hover:bg-indigo-900"
            >
              ₹{SUBJECT_PRICE_INR} થી અનલોક કરો
            </button>
          </div>
        )}
      </header>

      {/* Main Content Area */}
      <main className="max-w-7xl mx-auto px-4 mt-6">
        <HelpGuideModal
          isOpen={showHelpGuide}
          onClose={() => setShowHelpGuide(false)}
        />
        
        {/* Monthly & Annual Planner Modal (GSEB Std 9 & 10 Maths/Science with Holidays & CL Popup) */}
        <MonthlyPlannerModal 
          isOpen={showMonthlyModal}
          onClose={() => setShowMonthlyModal(false)}
          userSubjects={effectiveTeacherSubjects}
          subjectDatabase={LESSON_DATABASE}
          timetable={getMasterTimetable()}
          demoMaxDays={access.isDemoOnlyMode ? DEMO_DAYS : undefined}
          onPlansGenerated={(generatedPlans) => {
            setSavedPlans(prev => {
              const datesMap = new Map<string, SavedLessonPlan>();
              prev.forEach(p => datesMap.set(p.date, p));
              generatedPlans.forEach(p => datesMap.set(p.date, p));
              return Array.from(datesMap.values()).sort((a, b) => b.date.localeCompare(a.date));
            });
            setStatusMsg({
              type: "success",
              msg: `અભિનંદન! સત્તાવાર માસવાર આયોજન (૨૦૨૬-૨૭) અનુસાર ${generatedPlans.length} દિવસોનું આયોજન પત્રક સફળતાપૂર્વક તૈયાર થઈ ગયું છે! નીચે ઇતિહાસમાં જોઈ શકો છો. 🚀`
            });
            setShowMonthlyModal(false);
          }}
        />

        {showTimetable && (
          <WeeklyTimetableGenerator 
            userSubjects={effectiveTeacherSubjects}
            subjectDatabase={LESSON_DATABASE}
            demoMaxDays={access.isDemoOnlyMode ? DEMO_DAYS : undefined}
            onGenerationComplete={(generatedPlans) => {
              setSavedPlans(prev => {
                const datesMap = new Map<string, SavedLessonPlan>();
                prev.forEach(p => datesMap.set(p.date, p));
                generatedPlans.forEach(p => datesMap.set(p.date, p));
                return Array.from(datesMap.values()).sort((a, b) => b.date.localeCompare(a.date));
              });
              setStatusMsg({
                type: "success",
                msg: "અભિનંદન! ટાઇમ ટેબલ અનુસાર આખા સમયગાળાનું આયોજન પત્રક ૧-ક્લિકમાં સફળતાપૂર્વક જનરેટ થઈ ગયું છે અને ક્લાઉડમાં સેવ કરાયેલું છે. 🚀"
              });
              setShowTimetable(false);
            }}
            onClose={() => setShowTimetable(false)}
          />
        )}
        
        {/* Status Message Panel */}
        {statusMsg && (
          <motion.div 
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className={`p-4 rounded-xl mb-6 shadow-sm flex items-start gap-3 border no-print ${
              statusMsg.type === "success" 
                ? "bg-emerald-50 border-emerald-200 text-emerald-800" 
                : statusMsg.type === "error" 
                ? "bg-rose-50 border-rose-200 text-rose-800" 
                : "bg-blue-50 border-blue-200 text-blue-800"
            }`}
          >
            {statusMsg.type === "success" && <CheckCircle2 className="w-5 h-5 mt-0.5 shrink-0 text-emerald-600" />}
            {statusMsg.type === "error" && <AlertCircle className="w-5 h-5 mt-0.5 shrink-0 text-rose-600" />}
            {statusMsg.type === "info" && <Info className="w-5 h-5 mt-0.5 shrink-0 text-blue-600" />}
            <div>
              <p className="text-sm font-semibold">{statusMsg.msg}</p>
            </div>
            <button 
              onClick={() => setStatusMsg(null)}
              className="ml-auto text-xs hover:underline font-bold opacity-70"
            >
              બંધ કરો
            </button>
          </motion.div>
        )}

        {/* Step Guide Progress Header */}
        <div className="mb-8 max-w-3xl mx-auto no-print">
          <div className="flex items-center justify-between relative bg-white border border-slate-200/80 p-4 rounded-2xl shadow-sm text-right">
            {/* Step 1 Button */}
            <button
              onClick={() => setActiveStep(1)}
              className="flex items-center gap-2 group focus:outline-none cursor-pointer"
            >
              <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm transition-all duration-200 ${
                activeStep === 1 
                  ? "bg-indigo-600 text-white shadow-md ring-4 ring-indigo-150 scale-105" 
                  : "bg-indigo-100 text-indigo-700 font-extrabold"
              }`}>
                ૧
              </div>
              <span className={`text-[11px] sm:text-xs md:text-sm font-extrabold transition-all duration-200 ${
                activeStep === 1 ? "text-indigo-950" : "text-slate-400 group-hover:text-slate-600"
              }`}>
                તમારી માહિતી
              </span>
            </button>

            {/* Line connector */}
            <div className="flex-1 mx-2 sm:mx-3 h-0.5 bg-slate-200" />

            {/* Step 2 Button */}
            <button
              disabled={activeStep < 1}
              onClick={() => setActiveStep(2)}
              className="flex items-center gap-2 group focus:outline-none cursor-pointer"
            >
              <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm transition-all duration-200 ${
                activeStep === 2 
                  ? "bg-indigo-600 text-white shadow-md ring-4 ring-indigo-150 scale-105" 
                  : activeStep > 2
                  ? "bg-indigo-100 text-indigo-700 font-extrabold"
                  : "bg-white text-slate-400 border border-slate-200 hover:border-slate-300"
              }`}>
                ૨
              </div>
              <span className={`text-[11px] sm:text-xs md:text-sm font-extrabold transition-all duration-200 ${
                activeStep === 2 ? "text-indigo-950" : "text-slate-400 group-hover:text-slate-600"
              }`}>
                આજનું આયોજન
              </span>
            </button>

            {/* Line connector */}
            <div className="flex-1 mx-2 sm:mx-3 h-0.5 bg-slate-200" />

            {/* Step 3 Button */}
            <button
              disabled={activeStep < 2}
              onClick={() => setActiveStep(3)}
              className="flex items-center gap-2 group focus:outline-none cursor-pointer"
            >
              <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm transition-all duration-200 ${
                activeStep === 3 
                  ? "bg-indigo-600 text-white shadow-md ring-4 ring-indigo-150 scale-105" 
                  : "bg-white text-slate-400 border border-slate-200 hover:border-slate-300"
              }`}>
                ૩
              </div>
              <span className={`text-[11px] sm:text-xs md:text-sm font-extrabold transition-all duration-200 ${
                activeStep === 3 ? "text-indigo-950" : "text-slate-400 group-hover:text-slate-600"
              }`}>
                જુઓ &amp; PDF લો
              </span>
            </button>
          </div>
        </div>

        {/* Dynamic Wizard Step Content Render */}
        <div className={printScope === "range" ? "no-print" : ""}>
          {activeStep === 1 && (
            <StepOneProfile
              meta={meta}
              handleMetaChange={handleMetaChange}
              subjectsList={SUBJECTS}
              selectedTeacherSubjects={effectiveTeacherSubjects}
              toggleTeacherSubject={toggleTeacherSubject}
              setActiveStep={setActiveStep}
              isLocked={false}
              lockedSubjects={access.lockedSubjects}
              onLockedSubjectClick={() => setShowPaymentModal(true)}
            />
          )}

          {activeStep === 2 && (
            <StepTwoPlanner
              meta={meta}
              handleMetaChange={handleMetaChange}
              rows={rows}
              updateRowField={updateRowField}
              toggleManualMode={toggleRowMode}
              handleSubjectChange={handleSubjectChange}
              handleChapterChange={handleChapterChange}
              handleTopicChange={handleTopicChange}
              selectedTeacherSubjects={effectiveTeacherSubjects}
              autoFillSampleData={autoFillSampleData}
              clearAllRows={clearAllRows}
              saveCurrentPlan={saveCurrentPlan}
              setActiveStep={setActiveStep}
              LESSON_DATABASE={LESSON_DATABASE}
              STANDARDS={STANDARDS}
              TEACHING_AIDS={TEACHING_AIDS}
              openAidIndex={openAidIndex}
              setOpenAidIndex={setOpenAidIndex}
              onOpenMonthlyModal={() => setShowMonthlyModal(true)}
              onOpenTimetable={() => setShowTimetable(true)}
              onMarkTraining={handleMarkTrainingAndShift}
            />
          )}

          {activeStep === 3 && (
            <StepThreeExport
              meta={meta}
              rows={rows}
              savedPlans={savedPlans}
              loadSavedPlan={loadSavedPlan}
              deleteSavedPlan={deleteSavedPlan}
              downloadLessonPlanPdf={downloadLessonPlanPdf}
              triggerDirectPrint={triggerDirectPrint}
              downloadRangePdf={downloadRangePdf}
              rangeStartDate={rangeStartDate}
              setRangeStartDate={setRangeStartDate}
              rangeEndDate={rangeEndDate}
              setRangeEndDate={setRangeEndDate}
              includeEmptyDays={includeEmptyDays}
              setIncludeEmptyDays={setIncludeEmptyDays}
              matchingPlansForRange={matchingPlansForRange}
              formatDateGujarati={formatDateGujarati}
              printAreaRef={printAreaRef}
              setActiveStep={setActiveStep}
              setStatusMsg={setStatusMsg}
            />
          )}
        </div>

        {/* Hidden Container for old unneeded grid layout to satisfy compilation and variables references */}
        <div className="hidden" style={{ display: "none" }}>
          {/* Outer Split Layout: Form on Left (Interactive Panel), A4 Paper Preview on Right */}
          <div className={`grid grid-cols-1 lg:grid-cols-12 gap-8 items-start ${printScope === "range" ? "no-print" : ""}`}>
            
            {/* Interactive Lesson Plan Form Sheet (Left 7 Cols on lg) */}
            <section className="lg:col-span-12 xl:col-span-7 bg-white p-5 md:p-6 rounded-2xl shadow-md border border-slate-200 no-print">
              
              {/* Form Section Header */}
              <div className="border-b border-slate-100 pb-4 mb-6">
                <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2 font-display">
                  <span className="w-1.5 h-6 bg-indigo-600 rounded-full inline-block"></span>
                  દૈનિક આયોજન વિગતો (તારીખ અને શાળા વિગત સહિત)
                </h2>
              </div>

              {/* School & Teacher Metadata Inputs Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
              <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200/80">
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">શાળાનું નામ</label>
                <div className="relative">
                  <SchoolIcon className="absolute left-3 top-2.5 text-slate-400 w-4 h-4" />
                  <input
                    type="text"
                    value={meta.schoolName}
                    onChange={(e) => handleMetaChange("schoolName", e.target.value)}
                    placeholder="શાળાનું નામ અહીં લખો..."
                    className="w-full bg-white border border-slate-200 rounded-lg pl-9 pr-3 py-2 text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 font-medium transition"
                  />
                </div>
              </div>

              <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200/80">
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">શિક્ષકનું નામ</label>
                <div className="relative">
                  <UserIcon className="absolute left-3 top-2.5 text-slate-400 w-4 h-4" />
                  <input
                    type="text"
                    value={meta.teacherName}
                    onChange={(e) => handleMetaChange("teacherName", e.target.value)}
                    placeholder="તમારું આખું નામ અહીં લખો..."
                    className="w-full bg-white border border-slate-200 rounded-lg pl-9 pr-3 py-2 text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 font-medium transition"
                  />
                </div>
              </div>

              <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200/80">
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">તારીખ પસંદ કરો</label>
                <div className="relative">
                  <CalendarIcon className="absolute left-3 top-2.5 text-slate-400 w-4 h-4" />
                  <input
                    type="date"
                    value={meta.date}
                    onChange={(e) => handleMetaChange("date", e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-lg pl-9 pr-3 py-2 text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 font-medium transition"
                  />
                </div>
              </div>

              <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200/80">
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">વાર (ઓટો-મેળવેલ અથવા કસ્ટમ)</label>
                <div className="relative">
                  <CalendarIcon className="absolute left-3 top-2.5 text-slate-400 w-4 h-4" />
                  <input
                    type="text"
                    value={meta.dayOfWeek}
                    onChange={(e) => handleMetaChange("dayOfWeek", e.target.value)}
                    placeholder="વાર (દા.ત. બુધવાર)"
                    className="w-full bg-white border border-slate-200 rounded-lg pl-9 pr-3 py-2 text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 font-medium transition text-indigo-700 font-semibold"
                  />
                </div>
              </div>
            </div>            {/* Teacher's Subjects Selector */}
            <div className="bg-gradient-to-r from-indigo-50/50 to-blue-50/50 p-4 rounded-xl border border-indigo-150 mb-6 shadow-sm">
              <label className="block text-xs font-bold text-indigo-950 uppercase tracking-wider mb-2 flex items-center gap-1.5 font-display">
                <span className="w-2.5 h-2.5 bg-indigo-600 rounded-full inline-block animate-pulse"></span>
                તમે લેતા વિષયો સિલેક્ટ કરો (નીચે ફક્ત આ જ વિષયો બતાવાશે):
              </label>
              <div className="flex flex-wrap gap-2">
                {SUBJECTS.filter(subj => subj !== "અન્ય").map((subj) => {
                  const isSelected = selectedTeacherSubjects.includes(subj);
                  return (
                    <button
                      key={subj}
                      type="button"
                      onClick={() => toggleTeacherSubject(subj)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 select-none ${
                        isSelected
                          ? "bg-indigo-600 text-white shadow-sm ring-2 ring-indigo-200"
                          : "bg-white text-slate-600 hover:bg-slate-150 border border-slate-200"
                      }`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${isSelected ? "bg-white" : "bg-slate-300"}`} />
                      {subj}
                    </button>
                  );
                })}
              </div>
              <p className="text-[11px] text-indigo-700 mt-2 font-semibold">
                કોષ્ટકમાં ફક્ત તમોએ પસંદ કરેલા વિષયો જ બતાવશે. આ સિવાય "અન્ય" નો વિકલ્પ હંમેશા રહેશે જેમાં ફ્રી તાસની વહીવટી કામગીરીઓ ઓટો-સિસ્ટમથી ભરી શકાશે.
              </p>
            </div>

            {/* Form Section Header 2 */}
            <div className="border-b border-slate-100 pb-3 mb-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <h3 className="text-base font-bold text-slate-800 flex items-center gap-2 font-display">
                <span className="w-1.5 h-5 bg-indigo-600 rounded-full inline-block"></span>
                રોજનું દૈનિક આયોજન (8 તાસ આયોજન પત્રક)
              </h3>
              <div className="text-xs bg-indigo-50 text-indigo-700 px-3 py-1 font-semibold rounded-lg flex items-center gap-1.5">
                <Info className="w-3.5 h-3.5" />
                આયોજન પત્રકમાં ઓટો-સિલેક્ટ અથવા કસ્ટમ ડ્રાફ્ટિંગ કરી શકો છો
              </div>
            </div>

            {/* Table Entry Form - Excel-like comfortable grid */}
            <div className="overflow-x-auto rounded-xl border border-slate-200 shadow-sm bg-white">
              <table className="w-full text-left border-collapse min-w-[950px]">
                <thead>
                  <tr className="bg-slate-50 text-slate-700 font-bold text-xs uppercase border-b border-slate-200">
                    <th className="py-2.5 px-2 text-center w-[6%] border-r border-slate-200">તાસ</th>
                    <th className="py-2.5 px-2 text-center w-[10%] border-r border-slate-200">પદ્ધતિ</th>
                    <th className="py-2.5 px-3 w-[15%] border-r border-slate-200">ધોરણ / વિષય</th>
                    <th className="py-2.5 px-3 w-[20%] border-r border-slate-200">પ્રકરણ / પાઠ</th>
                    <th className="py-2.5 px-3 w-[30%] border-r border-slate-200">શીખવવાનો મુદ્દો અને અધ્યયન નિષ્પત્તિ</th>
                    <th className="py-2.5 px-3 w-[15%] border-r border-slate-200">સાધન (Teaching Aid)</th>
                    <th className="py-2.5 px-3 w-[14%]">ગૃહકાર્ય (Homework)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rows.map((row, index) => {
                    const isManual = !!row.isManualMode;
                    
                    // Chapters for selected standard & subject
                    const availableChapters = row.subject === "અન્ય"
                      ? ["અન્ય શૈક્ષણિક/વહીવટી પ્રવૃત્તિઓ"]
                      : Array.from(
                          new Set(
                            LESSON_DATABASE
                              .filter(item => item.Standard === row.standard && item.Subject === row.subject)
                              .map(item => item.Chapter)
                          )
                        );

                    // Topics for selected chapter
                    const availableTopics = row.subject === "અન્ય"
                      ? [
                          "નોટબુક તપાસવી",
                          "વહીવટી કામગીરી",
                          "ઓનલાઇન કામગીરી",
                          "ઓફિસ વર્ક",
                          "શિષ્યવૃતિ કામગીરી",
                          "Udice+ કામગીરી",
                          "અન્ય વિશેષ પ્રવૃત્તિ"
                        ].map(t => ({ Topic: t }))
                      : LESSON_DATABASE
                          .filter(
                            item => 
                              item.Standard === row.standard && 
                              item.Subject === row.subject && 
                              item.Chapter === row.chapter
                          );

                    return (
                      <tr 
                        key={index}
                        className={`text-slate-800 transition-colors ${
                          row.subject ? "bg-indigo-50/10 hover:bg-indigo-50/20" : "hover:bg-slate-50/50"
                        }`}
                      >
                        {/* Period No */}
                        <td className="py-2 px-1 text-center border-r border-slate-100 bg-slate-50/50 text-slate-800 font-bold font-mono">
                          {row.periodNo}
                        </td>

                        {/* Mode Toggle Button */}
                        <td className="py-2 px-1.5 text-center border-r border-slate-100">
                          <button
                            type="button"
                            onClick={() => toggleRowMode(index)}
                            className={`px-2 py-1 rounded text-[11px] font-bold transition-all w-full select-none ${
                              isManual 
                                ? "bg-amber-100 text-amber-800 border border-amber-200"
                                : "bg-indigo-100 text-indigo-800 border border-indigo-200"
                            }`}
                            title={isManual ? "કસ્ટમ ટાઈપીંગ મોડ ચાલુ છે" : "ઓટો પસંદગી મોડ ચાલુ છે"}
                          >
                            {isManual ? "કસ્ટમ ✎" : "ઓટો ⚡"}
                          </button>
                        </td>

                        {/* Standard + Subject Selection */}
                        <td className="py-2 px-2.5 border-r border-slate-100 space-y-1">
                          {isManual ? (
                            <>
                              <input
                                type="text"
                                value={row.standard}
                                onChange={(e) => updateRowField(index, "standard", e.target.value)}
                                placeholder="ધોરણ (દા.ત. 9)"
                                className="w-full bg-white border border-slate-200 rounded px-1.5 py-0.5 text-xs font-semibold focus:border-indigo-500"
                              />
                              <input
                                type="text"
                                value={row.subject}
                                onChange={(e) => updateRowField(index, "subject", e.target.value)}
                                placeholder="વિષય (દા.ત. ગણિત)"
                                className="w-full bg-white border border-slate-200 rounded px-1.5 py-0.5 text-xs font-bold text-indigo-700 focus:border-indigo-500"
                              />
                            </>
                          ) : (
                            <>
                              <select
                                value={row.standard}
                                onChange={(e) => updateRowField(index, "standard", e.target.value)}
                                className="w-full bg-white border border-slate-200 rounded px-1 py-0.5 text-xs font-semibold text-slate-700"
                              >
                                <option value="">ધોરણ...</option>
                                {STANDARDS.map(std => <option key={std} value={std}>ધોરણ {std}</option>)}
                              </select>
                              <select
                                value={row.subject}
                                onChange={(e) => updateRowField(index, "subject", e.target.value)}
                                className="w-full bg-white border border-slate-200 rounded px-1 py-0.5 text-xs font-bold text-indigo-700"
                              >
                                <option value="">વિષય...</option>
                                {SUBJECTS.filter(subj => selectedTeacherSubjects.includes(subj) || subj === "અન્ય" || subj === row.subject).map(subj => (
                                  <option key={subj} value={subj}>{subj}</option>
                                ))}
                              </select>
                            </>
                          )}
                        </td>

                        {/* Chapter / Lesson name */}
                        <td className="py-2 px-2.5 border-r border-slate-100">
                          {isManual ? (
                            <textarea
                              value={row.chapter}
                              rows={2}
                              onChange={(e) => updateRowField(index, "chapter", e.target.value)}
                              placeholder="પાઠ અથવા પ્રકરણ..."
                              className="w-full bg-white border border-slate-200 rounded px-1.5 py-1 text-xs font-medium focus:border-indigo-500 resize-none leading-normal text-slate-800"
                            />
                          ) : (
                            <select
                              value={row.chapter}
                              disabled={!row.subject}
                              onChange={(e) => updateRowField(index, "chapter", e.target.value)}
                              className="w-full bg-white border border-slate-200 rounded px-1 py-1 text-xs font-medium text-slate-800 disabled:bg-slate-100 disabled:text-slate-400"
                            >
                              <option value="">-- નવો પાઠ --</option>
                              {availableChapters.map(chap => <option key={chap} value={chap}>{chap}</option>)}
                            </select>
                          )}
                        </td>

                        {/* Topic & Learning Outcome */}
                        <td className="py-2 px-2.5 border-r border-slate-100 space-y-1.5">
                          {isManual ? (
                            <>
                              <textarea
                                value={row.topic}
                                rows={2}
                                onChange={(e) => updateRowField(index, "topic", e.target.value)}
                                placeholder="મુદ્દો લખો..."
                                className="w-full bg-white border border-slate-200 rounded px-1.5 py-1 text-xs font-semibold focus:border-indigo-500 resize-none leading-normal"
                              />
                              <textarea
                                value={row.learningOutcome}
                                rows={2}
                                onChange={(e) => updateRowField(index, "learningOutcome", e.target.value)}
                                placeholder="અધ્યયન નિષ્પત્તિ..."
                                className="w-full bg-slate-50 border border-slate-200 rounded px-1.5 py-1 text-[11px] font-medium text-emerald-800 focus:border-indigo-500 resize-none leading-normal"
                              />
                            </>
                          ) : (
                            <>
                              <select
                                value={row.topic}
                                disabled={!row.chapter}
                                onChange={(e) => updateRowField(index, "topic", e.target.value)}
                                className="w-full bg-white border border-slate-200 rounded px-1 py-1 text-xs font-semibold text-slate-800 disabled:bg-slate-100 disabled:text-slate-400"
                              >
                                <option value="">-- મુદ્દો પસંદ કરો --</option>
                                {availableTopics.map(item => <option key={item.Topic} value={item.Topic}>{item.Topic}</option>)}
                              </select>
                              {row.learningOutcome && (
                                <div className="text-[10px] leading-snug bg-emerald-50 text-emerald-950 px-2 py-1.5 rounded border border-emerald-100/60 font-sans">
                                  <span className="font-bold font-sans text-emerald-950">નિષ્પત્તિ:</span> {row.learningOutcome}
                                </div>
                              )}
                            </>
                          )}
                        </td>

                        {/* Teaching Aid Tooling */}
                        <td className="py-2 px-2.5 border-r border-slate-100">
                          {isManual ? (
                            <input
                              type="text"
                              value={row.teachingAid}
                              onChange={(e) => updateRowField(index, "teachingAid", e.target.value)}
                              placeholder="સાધન નું નામ..."
                              className="w-full bg-white border border-slate-200 rounded px-1.5 py-1 text-xs font-medium focus:border-indigo-500"
                            />
                          ) : (
                            <div className="relative">
                              <button
                                type="button"
                                disabled={!row.topic}
                                onClick={() => setOpenAidIndex(openAidIndex === index ? null : index)}
                                className="w-full bg-slate-50 hover:bg-slate-100 disabled:bg-slate-100 disabled:text-slate-400 border border-slate-200 rounded px-1.5 py-1 text-[11px] font-bold text-slate-800 flex items-center justify-between gap-1 transition-all cursor-pointer"
                              >
                                <span className="truncate max-w-[125px]">
                                  {row.teachingAid ? row.teachingAid : "-- સાધન પસંદ કરો --"}
                                </span>
                                <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                              </button>
                              {openAidIndex === index && (
                                <>
                                  {/* Overlay backdrop helper */}
                                  <div 
                                    className="fixed inset-0 z-40 bg-none" 
                                    onClick={() => setOpenAidIndex(null)}
                                  />
                                  <div className="absolute left-0 right-0 mt-1 max-h-[220px] overflow-y-auto bg-white border border-indigo-150 rounded-xl shadow-xl p-2 z-50 animate-in fade-in slide-in-from-top-1 text-right">
                                    <div className="text-[10px] font-extrabold text-indigo-950 border-b border-indigo-50 pb-1 mb-1.5 px-1 uppercase tracking-wide text-center">
                                      સાધનો પસંદ કરો (એક કે વધુ)
                                    </div>
                                    <div className="space-y-1">
                                      {TEACHING_AIDS.map((aid) => {
                                        const selectedAids = row.teachingAid ? row.teachingAid.split(", ").filter(Boolean) : [];
                                        const isSel = selectedAids.includes(aid);
                                        return (
                                          <button
                                            key={aid}
                                            type="button"
                                            onClick={() => {
                                              const next = isSel 
                                                ? selectedAids.filter(a => a !== aid)
                                                : [...selectedAids, aid];
                                              updateRowField(index, "teachingAid", next.join(", "));
                                            }}
                                            className={`w-full flex items-center gap-2 px-1.5 py-1.5 rounded text-[11px] font-semibold text-right transition cursor-pointer ${
                                              isSel 
                                                ? "bg-indigo-50 text-indigo-900 font-extrabold" 
                                                : "text-slate-600 hover:bg-slate-50"
                                            }`}
                                          >
                                            <span className={`w-3.5 h-3.5 rounded border flex items-center justify-center shrink-0 transition-all ${
                                              isSel 
                                                ? "bg-indigo-600 border-indigo-600" 
                                                : "border-slate-300 bg-white"
                                            }`}>
                                              {isSel && (
                                                <svg className="w-2.5 h-2.5 stroke-2 stroke-current text-white" viewBox="0 0 24 24" fill="none">
                                                  <polyline points="20 6 9 17 4 12" />
                                                </svg>
                                              )}
                                            </span>
                                            <span className="truncate flex-1 text-right">{aid}</span>
                                          </button>
                                        );
                                      })}
                                    </div>
                                  </div>
                                </>
                              )}
                            </div>
                          )}
                        </td>

                        {/* Homework (free editable across both) */}
                        <td className="py-2 px-2.5">
                          <HomeworkCombobox
                            value={row.homework}
                            onChange={(val) => updateRowField(index, "homework", val)}
                            subject={row.subject}
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="mt-3 text-xs text-slate-400 flex items-center gap-1.5">
              <Info className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
              <span>એક જ સ્ક્રીન પર આખા કોષ્ટકની એન્ટ્રી સરળતાથી કરી શકો છો. "ઓટો" બટન દબાવીને તે તાસ ઓન-ધ-ફ્લાય કસ્ટમ જાતે લખવામાં ફેરવાઈ જશે!</span>
            </div>

            {/* Save & Historic Plan Operations */}
            <div className="mt-8 bg-slate-50 p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col gap-6">
              
              {/* 1. Primary Save Action */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                <div>
                  <h3 className="text-sm font-extrabold text-slate-800 flex items-center gap-1.5 font-display mb-1">
                    <Save className="w-4 h-4 text-emerald-600" />
                    આજનું આયોજન પત્રક સાચવો (Save Plan)
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    આ કોષ્ટકમાં ભરેલી તમામ માહિતીને ડેટાબેઝ તારીખ <span className="font-bold text-indigo-700">{formatDateGujarati(meta.date)}</span> હેઠળ સેવ કરો.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={saveCurrentPlan}
                  className="flex items-center justify-center gap-1.5 px-5 py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs sm:text-sm rounded-xl shadow-md transition transform active:scale-95 shrink-0"
                >
                  <Save className="w-4 h-4" />
                  આયોજન સેવ કરો (Save Current) 💾
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                
                {/* 2. List of Saved Plans */}
                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col">
                  <h3 className="text-xs font-bold text-indigo-950 uppercase tracking-wider mb-2.5 flex items-center gap-1 font-display">
                    <ClipboardList className="w-4 h-4 text-indigo-700 font-bold" />
                    સેવ કરેલા આયોજન પત્રકો ({savedPlans.length})
                  </h3>
                  
                  {savedPlans.length === 0 ? (
                    <div className="flex-1 flex flex-col items-center justify-center text-center p-6 border-2 border-dashed border-slate-150 rounded-xl bg-slate-50/50">
                      <ClipboardList className="w-8 h-8 text-slate-300 mb-2" />
                      <p className="text-xs text-slate-400 font-bold">કોઈ પણ તારીખનું કોષ્ટક સેવ કરેલું નથી.</p>
                      <p className="text-[10px] text-slate-400 mt-0.5">ભરીને ઉપર આપવામાં આવેલા "આયોજન સેવ કરો" પર ક્લિક કરો.</p>
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
                      {savedPlans.map((plan) => (
                        <div 
                          key={plan.date} 
                          className="flex items-center justify-between p-2 rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200/60 transition"
                        >
                          <div className="flex flex-col">
                            <span className="text-xs font-bold text-slate-800">
                              📅 {formatDateGujarati(plan.date)}
                            </span>
                            <span className="text-[9px] font-semibold text-indigo-700 bg-indigo-50 px-1 py-0.5 rounded border border-indigo-100 mt-1 max-w-max">
                              {plan.meta.dayOfWeek}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => loadSavedPlan(plan)}
                              className="p-1.5 bg-indigo-50 hover:bg-indigo-150 text-indigo-700 rounded-md transition border border-indigo-100"
                              title="કોષ્ટકમાં લોડ કરો"
                            >
                              <FolderOpen className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteSavedPlan(plan.date)}
                              className="p-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-md transition border border-rose-100"
                              title="કાઢી નાખો"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* 3. Combined Multi-Day Range Report */}
                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between">
                  <div>
                    <h3 className="text-xs font-bold text-indigo-950 uppercase tracking-wider mb-2.5 flex items-center gap-1 font-display">
                      <CalendarIcon className="w-4 h-4 text-indigo-700" />
                      તારીખ ગાળા રિપોર્ટ (PDF ડાઉનલોડ એકસાથે)
                    </h3>
                    <p className="text-[10.5px] text-slate-500 mb-3 leading-normal">
                      પસંદ કરેલી બે તારીખો વચ્ચે આવતા તમામ સેવ કરેલા આયોજનોની એક સંયુક્ત સિંગલ ફાઇલ પીડીએફ ડાઉનલોડ કરો.
                    </p>
                    
                    <div className="grid grid-cols-2 gap-2 mb-3">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 mb-1">શરૂઆતની તારીખ</label>
                        <input
                          type="date"
                          value={rangeStartDate}
                          onChange={(e) => setRangeStartDate(e.target.value)}
                          className="w-full bg-slate-50 border border-slate-200 rounded px-2 py-1 text-xs font-medium focus:border-indigo-500"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 mb-1">અંતિમ તારીખ</label>
                        <input
                          type="date"
                          value={rangeEndDate}
                          onChange={(e) => setRangeEndDate(e.target.value)}
                          className="w-full bg-slate-50 border border-slate-200 rounded px-2 py-1 text-xs font-medium focus:border-indigo-500"
                        />
                      </div>
                    </div>

                    <div className="mb-4 flex items-center gap-2">
                      <input
                        type="checkbox"
                        id="include-empty"
                        checked={includeEmptyDays}
                        onChange={(e) => setIncludeEmptyDays(e.target.checked)}
                        className="w-4.5 h-4.5 text-indigo-600 border-slate-300 rounded focus:ring-indigo-500 cursor-pointer accent-indigo-600"
                      />
                      <label htmlFor="include-empty" className="text-[11px] font-bold text-indigo-950 cursor-pointer select-none">
                        બધા દિવસો પ્રિન્ટ કરો (ખાલી/અન-સેવ્ડ દિવસો સહિત ૧૦૦% પત્રક)
                      </label>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="text-[11px] font-bold text-indigo-900 bg-indigo-50 border border-indigo-150 p-2 rounded-lg flex items-center justify-between">
                      <span>ગાળામાં મળ્યા: {matchingPlansForRange.length} દિવસો</span>
                      {matchingPlansForRange.length > 0 && (
                        <span className="text-[9.5px] bg-indigo-600 text-white px-2 py-0.5 rounded-full">
                          {matchingPlansForRange.length} પેજ PDF
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={downloadRangePdf}
                      disabled={matchingPlansForRange.length === 0}
                      className="w-full flex items-center justify-center gap-1.5 py-2.5 px-3 bg-indigo-900 hover:bg-indigo-950 text-white font-extrabold rounded-xl text-xs sm:text-sm shadow-md transition disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5 shrink-0" />
                      એકસાથે PDF રીપોર્ટ ડાઉનલોડ કરો
                    </button>
                  </div>
                </div>

              </div>
            </div>
          </section>

          {/* Quick Real-Time A4 Page Sheet Preview & PDF Generation Trigger (Right 5 Cols on lg) */}
          <section className="lg:col-span-12 xl:col-span-5 flex flex-col items-center">
            
            {/* Download control panel */}
            <div className="w-full bg-indigo-950/95 text-white p-5 rounded-2xl shadow-md border border-indigo-700/80 mb-6 flex flex-col gap-4 no-print">
              <div>
                <h3 className="text-base font-bold font-display flex items-center gap-2 mb-1">
                  <CheckCircle2 className="w-5 h-5 text-amber-300" />
                  તમારું દૈનિક આયોજન પત્રક તૈયાર છે!
                </h3>
                <p className="text-xs text-indigo-200">૮ તાસ ભરી લીધા પછી પીડીએફ ડાઉનલોડ કરો અથવા સીધી પ્રિન્ટ મેળવો.</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full mt-2">
                <button
                  type="button"
                  onClick={downloadLessonPlanPdf}
                  className="flex items-center justify-center gap-2 px-4 py-3 bg-amber-500 hover:bg-amber-400 text-slate-900 font-extrabold rounded-xl transition duration-200 active:scale-95 text-xs sm:text-sm shadow-md cursor-pointer"
                >
                  <Download className="w-4 h-4 shrink-0" />
                  પ્રિન્ટ PDF સેવ કરો
                </button>
                <button
                  type="button"
                  onClick={triggerDirectPrint}
                  className="flex items-center justify-center gap-2 px-4 py-3 bg-white/10 hover:bg-white/20 text-white font-extrabold rounded-xl border border-white/20 transition duration-200 active:scale-95 text-xs sm:text-sm shadow-md cursor-pointer"
                >
                  <FileSpreadsheet className="w-4 h-4 shrink-0 text-emerald-300" />
                  ડાયરેક્ટ પ્રિન્ટ કરો
                </button>
              </div>
            </div>

            {/* A4 WYSIWYG Rendering Box Header */}
            <div className="w-full mb-3 flex items-center justify-between no-print">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
                લાઈવ A4 કાગળ પ્રિન્ટ પ્રિવ્યુ (WYSIWYG)
              </span>
              <span className="text-xs text-indigo-600 font-bold bg-indigo-50 px-2.5 py-0.5 rounded-full">
                Single Page Standard A4 Scale
              </span>
            </div>

            {/* Outer scale container to fit the A4 794px element in narrow mobile layouts */}
            <div className="w-full overflow-x-auto bg-slate-100 rounded-3xl p-4 md:p-6 border border-slate-200 flex justify-center max-h-[85vh]">
              
              {/* Actual A4 Page Div with exactly 794px width / 1123px height to match A4 ratio in portrait */}
              <div 
                ref={printAreaRef}
                id="print-a4-preview-node"
                className="print-preview-a4 w-[794px] h-[1123px] bg-white text-[13px] leading-relaxed p-[32px] shadow-2xl relative flex flex-col justify-between select-none shrink-0"
                style={{
                  fontFamily: '"Anek Gujarati", "Inter", sans-serif',
                }}
              >
                
                {/* 1. Header Portion with Double Border Accent */}
                <div>
                  <div className="border-4 text-center rounded-xl mb-4 relative overflow-hidden" style={{ borderColor: "#312e81", backgroundColor: "#f5f7ff", padding: "10px" }}>
                    {/* Tiny watermark backgrounds in PDF */}
                    <div className="absolute right-2 top-2 opacity-5">
                      <ClipboardList className="w-24 h-24 text-indigo-900" />
                    </div>

                    <h2 className="text-3xl font-extrabold text-indigo-950 font-display tracking-tight mb-1">
                      દૈનિક આયોજન પોથી
                    </h2>
                    
                    {/* Customizable School Name */}
                    <p className="text-sm font-bold text-slate-700 tracking-wide mb-1 flex items-center justify-center gap-1">
                      <span className="text-indigo-800 font-extrabold mr-1">શાળા:</span> {meta.schoolName || "(શાળાનું નામ)"}
                    </p>

                    {/* Customizable Teacher's Name */}
                    <p className="text-xs font-bold text-slate-500 flex items-center justify-center gap-1">
                      <span className="text-slate-400">વિષય શિક્ષક:</span> <span className="text-indigo-800 font-semibold">{meta.teacherName || "(નામ)"}</span>
                    </p>
                  </div>

                  {/* 2. Date / Day Bar (તારીખ & વાર) */}
                  <div className="grid grid-cols-2 text-white font-semibold py-2 px-4 rounded-lg mb-4 text-xs" style={{ backgroundColor: "#1e1b4b" }}>
                    <div className="flex items-center gap-1 font-display">
                      <span>તારીખ:</span>
                      <span className="font-bold tracking-wider text-amber-300">
                        {meta.date ? formatDateGujarati(meta.date) : "—"}
                      </span>
                    </div>
                    <div className="text-right flex items-center justify-end gap-1 font-display">
                      <span>વાર:</span>
                      <span className="font-bold text-amber-300">{meta.dayOfWeek || "—"}</span>
                    </div>
                  </div>

                  {/* 3. 8-Period Table */}
                  <div className="overflow-hidden border rounded-lg shadow-sm" style={{ borderColor: "#1e1b4b" }}>
                    <table className="w-full text-left border-collapse">
                      
                      {/* Table Header Row with Deep Navy Bold look */}
                      <thead>
                        <tr className="text-white text-[11px] uppercase tracking-wide" style={{ backgroundColor: "#1e1b4b" }}>
                          <th className="py-2.5 px-2 text-center border-r font-display w-[7%]" style={{ borderColor: "#312e81" }}>
                            તાસ
                          </th>
                          <th className="py-2.5 px-2 text-center border-r font-display w-[12%]" style={{ borderColor: "#312e81" }}>
                            ધોરણ / વિષય
                          </th>
                          <th className="py-2.5 px-2 text-left border-r font-display w-[18%]" style={{ borderColor: "#312e81" }}>
                            પ્રકરણ / પાઠ
                          </th>
                          <th className="py-2.5 px-2 text-left border-r font-display w-[36%]" style={{ borderColor: "#312e81" }}>
                            શીખવવાનો મુદ્દો અને અધ્યયન નિષ્પત્તિ
                          </th>
                          <th className="py-2.5 px-2 text-left border-r font-display w-[13%]" style={{ borderColor: "#312e81" }}>
                            સાધન
                          </th>
                          <th className="py-2.5 px-2 text-left font-display w-[14%]">
                            ગૃહકાર્ય
                          </th>
                        </tr>
                      </thead>

                      {/* Custom A4 Colorful Rows */}
                      <tbody>
                        {rows.map((row, idx) => {
                          const bgHex = idx % 2 === 0 ? "#ffffff" : "#f8fafc";
                          const hasContent = !!(row.subject || row.chapter || row.topic);

                          return (
                            <tr 
                              key={idx} 
                              className="text-[11.5px] hover:bg-slate-50"
                              style={{ 
                                backgroundColor: bgHex, 
                                borderBottom: "1px solid #1e1b4b",
                                height: "90px"
                              }}
                            >
                              {/* Period No */}
                              <td 
                                className="py-2.5 px-1 text-center font-bold border-r text-indigo-950 text-[12px] font-mono align-top"
                                style={{ backgroundColor: "#eef2ff", borderColor: "#1e1b4b" }}
                              >
                                {row.periodNo}
                              </td>

                              {/* Standard / Subject */}
                              <td 
                                className="py-2.5 px-1.5 text-center font-bold border-r text-slate-800 hyphens-auto align-top"
                                style={{ borderColor: "#1e1b4b" }}
                              >
                                {hasContent ? (
                                  <div>
                                    <div className="text-[11.5px] text-indigo-800 font-extrabold">ધોરણ {row.standard || "9"}</div>
                                    <div className="text-[12px] text-slate-900 font-extrabold mt-0.5">{row.subject || "ગણિત"}</div>
                                  </div>
                                ) : (
                                  <span className="text-slate-300 font-normal">—</span>
                                )}
                              </td>

                              {/* Chapter */}
                              <td 
                                className="py-2.5 px-2 border-r text-slate-900 font-semibold leading-snug align-top"
                                style={{ borderColor: "#1e1b4b" }}
                              >
                                {row.chapter ? (
                                  <span className="line-clamp-3">{row.chapter}</span>
                                ) : (
                                  <span className="text-slate-300 font-normal">—</span>
                                )}
                              </td>

                              {/* Topic & Learning Outcome (Crucial same cell display) */}
                              <td 
                                className="py-2.5 px-2 border-r text-slate-900 leading-snug align-top"
                                style={{ borderColor: "#1e1b4b" }}
                              >
                                {row.topic ? (
                                  <div className="space-y-1.5">
                                    <div className="font-bold text-slate-950 line-clamp-2">
                                      {row.topic} {row.teachingTime ? `(સમય: ${row.teachingTime})` : ""}
                                    </div>
                                    {row.learningOutcome && (
                                      <div className="text-[10px] leading-snug text-emerald-800 pt-1 mt-1 border-t border-dashed border-slate-200 font-sans">
                                        <span className="font-extrabold text-emerald-900">અધ્યયન નિષ્પત્તિ:</span> {row.learningOutcome}
                                      </div>
                                    )}
                                  </div>
                                ) : (
                                  <span className="text-slate-300 font-normal">—</span>
                                )}
                              </td>

                              {/* Teaching Aid */}
                              <td 
                                className="py-2.5 px-2 border-r text-slate-900 font-medium align-top text-center"
                                style={{ borderColor: "#1e1b4b" }}
                              >
                                {row.teachingAid ? (
                                  <span className="text-[11px] font-extrabold text-amber-800">
                                    {row.teachingAid}
                                  </span>
                                ) : (
                                  <span className="text-slate-300 font-normal">—</span>
                                )}
                              </td>

                              {/* Homework */}
                              <td className="py-2.5 px-2 text-slate-900 font-semibold leading-tight animate-none align-top" style={{ backgroundColor: "#fffbeb" }}>
                                {row.homework ? (
                                  <div className="text-amber-950 line-clamp-3 text-[11px]">
                                    {row.homework}
                                  </div>
                                ) : (
                                  <span className="text-slate-300 font-normal">—</span>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* 4. Footer Section with Off-sign Lines exactly at bottom of A4 page */}
                <div className="mt-auto">
                   {/* Decorative quote/stamp section */}
                  <div className="text-center text-[10px] text-slate-400 font-bold mb-8 border-t border-slate-150 pt-3 flex items-center justify-between font-sans">
                    <span>* ધોરણ 9 ગણિત દૈનિક પાઠ આયોજન (GCERT પેટર્ન મુજબ)</span>
                    <span>પત્રક આઈડી: LP-{meta.date?.replace(/-/g, "")}</span>
                  </div>

                  {/* Signatures Left & Right */}
                  <div className="flex justify-between items-end px-12 font-sans">
                    {/* Left side Signature */}
                    <div className="text-center w-[180px] font-sans">
                      <div className="w-full mb-2" style={{ borderBottom: "1px dotted #1e1b4b" }}></div>
                      <p className="text-[11.5px] font-bold text-slate-800">
                        શિક્ષકની સહી
                      </p>
                      <p className="text-[10px] text-indigo-700 font-semibold font-sans">
                        ({meta.teacherName})
                      </p>
                    </div>

                    {/* Right side Signature */}
                    <div className="text-center w-[180px]">
                      <div className="w-full mb-2" style={{ borderBottom: "1px dotted #1e1b4b" }}></div>
                      <p className="text-[11.5px] font-bold text-slate-800">
                        આચાર્યશ્રીની સહી
                      </p>
                      <p className="text-[10px] text-slate-500">
                        ({meta.schoolName || "સરકારી શાળા"})
                      </p>
                    </div>
                  </div>
                </div>

              </div>
            </div>

          </section>

        </div>
      </div>

        {/* Hidden print-only wrapper to print dynamic range plans sequentially */}
        <div id="print-range-wrapper" className="hidden print:block">
          {matchingPlansForRange.map((plan, idx) => (
            <div key={plan.date} className="print-page-a4">
              <div>
                {/* 1. Header Portion with Double Border Accent */}
                <div className="border-4 text-center rounded-xl mb-4 relative overflow-hidden" style={{ borderColor: "#312e81", backgroundColor: "#f5f7ff", padding: "10px" }}>
                  <div className="absolute right-2 top-2 opacity-5">
                    <ClipboardList className="w-24 h-24 text-indigo-900" />
                  </div>

                  <h2 className="text-3xl font-extrabold text-indigo-950 font-display tracking-tight mb-1">
                    દૈનિક આયોજન પોથી
                  </h2>
                  
                  {/* School Name */}
                  <p className="text-sm font-bold text-slate-700 tracking-wide mb-1 flex items-center justify-center gap-1">
                    <span className="text-indigo-800 font-extrabold mr-1">શાળા:</span> {plan.meta.schoolName || "(શાળાનું નામ)"}
                  </p>

                  {/* Teacher's Name */}
                  <p className="text-xs font-bold text-slate-500 flex items-center justify-center gap-1">
                    <span className="text-slate-400">વિષય શિક્ષક:</span> <span className="text-indigo-800 font-semibold">{plan.meta.teacherName || "(નામ)"}</span>
                  </p>
                </div>

                {/* 2. Date / Day Bar (તારીખ & વાર) */}
                <div className="grid grid-cols-2 text-white font-semibold py-2 px-4 rounded-lg mb-4 text-xs" style={{ backgroundColor: "#1e1b4b" }}>
                  <div className="flex items-center gap-1 font-display">
                    <span>તારીખ:</span>
                    <span className="font-bold tracking-wider text-amber-300">
                      {plan.date ? formatDateGujarati(plan.date) : "—"}
                    </span>
                  </div>
                  <div className="text-right flex items-center justify-end gap-1 font-display">
                    <span>વાર:</span>
                    <span className="font-bold text-amber-300">{plan.meta.dayOfWeek || "—"}</span>
                  </div>
                </div>

                {/* 3. 8-Period Table */}
                <div className="overflow-hidden border rounded-lg shadow-sm" style={{ borderColor: "#1e1b4b" }}>
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="text-white text-[11px] uppercase tracking-wide" style={{ backgroundColor: "#1e1b4b" }}>
                        <th className="py-2.5 px-2 text-center border-r font-display w-[7%]" style={{ borderColor: "#312e81" }}>
                          તાસ
                        </th>
                        <th className="py-2.5 px-2 text-center border-r font-display w-[12%]" style={{ borderColor: "#312e81" }}>
                          ધોરણ / વિષય
                        </th>
                        <th className="py-2.5 px-2 text-left border-r font-display w-[18%]" style={{ borderColor: "#312e81" }}>
                          પ્રકરણ / પાઠ
                        </th>
                        <th className="py-2.5 px-2 text-left border-r font-display w-[36%]" style={{ borderColor: "#312e81" }}>
                          શીખવવાનો મુદ્દો અને અધ્યયન નિષ્પત્તિ
                        </th>
                        <th className="py-2.5 px-2 text-left border-r font-display w-[13%]" style={{ borderColor: "#312e81" }}>
                          સાધન
                        </th>
                        <th className="py-2.5 px-2 text-left font-display w-[14%]">
                          ગૃહકાર્ય
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {plan.rows.map((row, rIdx) => {
                        const bgHex = rIdx % 2 === 0 ? "#ffffff" : "#f8fafc";
                        const hasContent = !!(row.subject || row.chapter || row.topic);

                        return (
                          <tr 
                            key={rIdx} 
                            className="text-[11.5px] text-slate-900"
                            style={{ 
                              backgroundColor: bgHex, 
                              borderBottom: "1px solid #1e1b4b",
                              height: "90px"
                            }}
                          >
                            <td 
                              className="py-2.5 px-1 text-center font-bold border-r text-indigo-950 text-[12px] font-mono align-top"
                              style={{ backgroundColor: "#eef2ff", borderColor: "#1e1b4b" }}
                            >
                              {row.periodNo}
                            </td>
                            <td 
                              className="py-2.5 px-1.5 text-center font-bold border-r text-slate-800 align-top"
                              style={{ borderColor: "#1e1b4b" }}
                            >
                              {hasContent ? (
                                <div>
                                  <div className="text-[11.5px] text-indigo-800 font-extrabold">ધોરણ {row.standard || "9"}</div>
                                  <div className="text-[12px] text-slate-900 font-extrabold mt-0.5">{row.subject}</div>
                                </div>
                              ) : (
                                <span className="text-slate-300 font-normal">—</span>
                              )}
                            </td>
                            <td 
                              className="py-2.5 px-2 border-r text-slate-900 font-semibold leading-snug align-top"
                              style={{ borderColor: "#1e1b4b" }}
                            >
                              {row.chapter ? (
                                <span className="line-clamp-3">{row.chapter}</span>
                              ) : (
                                <span className="text-slate-300 font-normal">—</span>
                              )}
                            </td>
                            <td 
                              className="py-2.5 px-2 border-r text-slate-900 leading-snug align-top"
                              style={{ borderColor: "#1e1b4b" }}
                            >
                              {row.topic ? (
                                <div className="space-y-1.5">
                                  <div className="font-bold text-slate-950 line-clamp-2">
                                    {row.topic} {row.teachingTime ? `(સમય: ${row.teachingTime})` : ""}
                                  </div>
                                  {row.learningOutcome && (
                                    <div className="text-[10px] leading-snug text-emerald-800 pt-1 mt-1 border-t border-dashed border-slate-200 font-sans">
                                      <span className="font-extrabold text-emerald-900">અધ્યયન નિષ્પત્તિ:</span> {row.learningOutcome}
                                    </div>
                                  )}
                                </div>
                              ) : (
                                <span className="text-slate-300 font-normal">—</span>
                              )}
                            </td>
                            <td 
                              className="py-2.5 px-2 border-r text-slate-900 font-medium align-top text-center"
                              style={{ borderColor: "#1e1b4b" }}
                            >
                              {row.teachingAid ? (
                                <span className="text-[11px] font-extrabold text-amber-800">
                                  {row.teachingAid}
                                </span>
                              ) : (
                                <span className="text-slate-300 font-normal">—</span>
                              )}
                            </td>
                            <td className="py-2.5 px-2 text-slate-900 font-semibold leading-tight animate-none align-top" style={{ backgroundColor: "#fffbeb" }}>
                              {row.homework ? (
                                <div className="text-amber-950 line-clamp-3 text-[11px]">
                                  {row.homework}
                                </div>
                              ) : (
                                <span className="text-slate-300 font-normal">—</span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* 4. Footer Section with Off-sign Lines exactly at bottom of A4 page */}
              <div className="mt-auto">
                <div className="text-center text-[10px] text-slate-400 font-bold mb-8 border-t border-slate-150 pt-3 flex items-center justify-between font-sans">
                  <span>* સંયુક્ત દૈનિક પાઠ આયોજન અહેવાલ (પત્રક પેજ {idx + 1})</span>
                  <span>પત્રક આઈડી: LP-{plan.date?.replace(/-/g, "")}</span>
                </div>

                <div className="flex justify-between items-end px-6 font-sans">
                  {/* Left side Signature */}
                  <div className="text-center font-sans">
                    <div className="w-[140px] mb-2" style={{ borderBottom: "1.5px solid #1e1b4b" }}></div>
                    <p className="text-[11.5px] font-bold text-slate-800">
                      શિક્ષકની સહી
                    </p>
                    <p className="text-[10px] text-indigo-700 font-semibold font-sans">
                      {plan.meta.teacherName}
                    </p>
                  </div>

                  {/* Right side Signature */}
                  <div className="text-center">
                    <div className="w-[140px] mb-2" style={{ borderBottom: "1.5px solid #1e1b4b" }}></div>
                    <p className="text-[11.5px] font-bold text-slate-800">
                      આચાર્યશ્રીની સહી
                    </p>
                    <p className="text-[10px] text-slate-400">
                      {plan.meta.schoolName || "સરકારી માધ્યમિક શાળા"}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* High-Fidelity Single Day PDF Offscreen Rendering */}
        <div
          id="offscreen-single-pdf-wrapper"
          className="no-print"
          style={{
            position: "fixed",
            left: "-9999px",
            top: "-9999px",
            width: "794px",
            zIndex: -150,
            opacity: 0.1,
            pointerEvents: "none"
          }}
        >
          <div 
            id="offscreen-single-pdf-page"
            className="bg-white text-slate-800 relative"
            style={{
              boxSizing: "border-box",
              width: "794px",
              height: "1123px",
              padding: "56px", 
              backgroundColor: "#ffffff",
              fontFamily: "'Anek Gujarati', 'Inter', sans-serif",
              position: "relative",
              overflow: "hidden"
            }}
          >
            <div>
              {/* Header Portion */}
              <div style={{ border: "4px solid #312e81", textAlign: "center", borderRadius: "12px", marginBottom: "14px", backgroundColor: "#f5f7ff", padding: "10px", position: "relative" }}>
                <h2 style={{ fontSize: "24px", fontWeight: 800, color: "#1e1b4b", margin: "0 0 4px 0" }}>દૈનિક આયોજન પોથી</h2>
                <p style={{ fontSize: "14px", fontWeight: "bold", color: "#334155", margin: "0 0 4px 0", textAlign: "center", lineHeight: "24px" }}>
                  <span style={{ fontSize: "12px", fontWeight: 800, color: "#4338ca", marginRight: "4px" }}>શાળા:</span>
                  <span style={{ display: "inline-block", verticalAlign: "middle", lineHeight: "20px" }}>{meta.schoolName || "(શાળાનું નામ)"}</span>
                </p>
                <p style={{ fontSize: "12px", fontWeight: "bold", color: "#64748b", margin: 0, textAlign: "center", lineHeight: "20px" }}>
                  <span style={{ display: "inline-block", verticalAlign: "middle" }}>વિષય શિક્ષક:</span> <span style={{ color: "#3730a3", fontWeight: "bold", display: "inline-block", verticalAlign: "middle" }}>{meta.teacherName || "(નામ)"}</span>
                </p>
              </div>

              {/* Date / Day Bar */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", backgroundColor: "#1e1b4b", color: "white", fontWeight: 600, padding: "8px 16px", borderRadius: "8px", marginBottom: "12px", fontSize: "13px" }}>
                <div>તારીખ: <span style={{ color: "#f59e0b", fontWeight: "bold" }}>{formatDateGujarati(meta.date)}</span></div>
                <div style={{ textAlign: "right" }}>વાર: <span style={{ color: "#f59e0b", fontWeight: "bold" }}>{meta.dayOfWeek || "—"}</span></div>
              </div>

              {/* Table wrapper */}
              <div style={{ border: "1px solid #1e1b4b", borderRadius: "8px", overflow: "hidden", marginTop: "10px" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
                  <thead>
                    <tr style={{ backgroundColor: "#1e1b4b", color: "white", fontSize: "11px", textTransform: "uppercase" }}>
                      <th style={{ padding: "8px 4px", textAlign: "center", borderRight: "1px solid #312e81", width: "7%" }}>તાસ</th>
                      <th style={{ padding: "8px 4px", textAlign: "center", borderRight: "1px solid #312e81", width: "13%" }}>ધોરણ/વિષય</th>
                      <th style={{ padding: "8px 6px", borderRight: "1px solid #312e81", width: "18%" }}>પ્રકરણ / પાઠ</th>
                      <th style={{ padding: "8px 6px", borderRight: "1px solid #312e81", width: "35%" }}>શીખવવાનો મુદ્દો & અધ્યયન નિષ્પત્તિ</th>
                      <th style={{ padding: "8px 6px", borderRight: "1px solid #312e81", width: "13%" }}>સાધન</th>
                      <th style={{ padding: "8px 6px", width: "14%" }}>ગૃહકાર્ય</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((row, rIdx) => {
                      const bg = rIdx % 2 === 0 ? "#ffffff" : "#f8fafc";
                      const hasContent = !!(row.subject || row.chapter || row.topic);
                      return (
                        <tr key={rIdx} style={{ backgroundColor: bg, borderBottom: "1px solid #e2e8f0", fontSize: "11px", color: "#1e293b", height: "90px" }}>
                          <td style={{ padding: "10px 4px", textAlign: "center", fontWeight: "bold", backgroundColor: "#eef2ff", borderRight: "1px solid #1e1b4b", color: "#1e1b4b", verticalAlign: "top" }}>{row.periodNo}</td>
                          <td style={{ padding: "10px 4px", textAlign: "center", fontWeight: "bold", borderRight: "1px solid #1e1b4b", color: "#0f172a", verticalAlign: "top" }}>
                            {hasContent ? (
                              <>
                                <div style={{ fontSize: "11px", fontWeight: "bold", color: "#4338ca", marginBottom: "3px" }}>ધોરણ {row.standard || ""}</div>
                                <div style={{ fontSize: "11.5px", fontWeight: 800, color: "#1e1b4b", lineHeight: "1.1" }}>{row.subject}</div>
                              </>
                            ) : (
                              <span style={{ color: "#cbd5e1", fontWeight: "normal" }}>—</span>
                            )}
                          </td>
                          <td style={{ padding: "10px 6px", borderRight: "1px solid #1e1b4b", fontWeight: "600", lineHeight: "1.2", verticalAlign: "top" }}>
                            {row.chapter ? row.chapter : <span style={{ color: "#cbd5e1", fontWeight: "normal" }}>—</span>}
                          </td>
                          <td style={{ padding: "10px 6px", borderRight: "1px solid #1e1b4b", lineHeight: "1.2", verticalAlign: "top" }}>
                            {row.topic ? (
                              <>
                                <div style={{ fontWeight: "bold", color: "#020617", marginBottom: "4px" }}>
                                  {row.topic} {row.teachingTime ? `(સમય: ${row.teachingTime})` : ""}
                                </div>
                                {row.learningOutcome ? (
                                  <div style={{ fontSize: "9.5px", color: "#047857", borderTop: "1px dashed #cbd5e1", paddingTop: "4px", marginTop: "5px", lineHeight: "1.3", boxSizing: "border-box" }}>
                                    <span style={{ fontWeight: 800, color: "#047857", marginRight: "2px" }}>અધ્યયન નિષ્પત્તિ:</span> {row.learningOutcome}
                                  </div>
                                ) : null}
                              </>
                            ) : (
                              <span style={{ color: "#cbd5e1", fontWeight: "normal" }}>—</span>
                            )}
                          </td>
                          <td style={{ padding: "10px 6px", borderRight: "1px solid #1e1b4b", fontWeight: "500", verticalAlign: "top", textAlign: "center" }}>
                            {row.teachingAid ? (
                              <div style={{ color: "#b45309", fontSize: "11px", fontWeight: 800, lineHeight: "1.2" }}>
                                {row.teachingAid}
                              </div>
                            ) : (
                              <span style={{ color: "#cbd5e1", fontWeight: "normal" }}>—</span>
                            )}
                          </td>
                          <td style={{ padding: "10px 6px", backgroundColor: "#fffbeb", fontWeight: "600", lineHeight: "1.2", verticalAlign: "top" }}>
                            {row.homework ? <div style={{ color: "#78350f" }}>{row.homework}</div> : <span style={{ color: "#cbd5e1", fontWeight: "normal" }}>—</span>}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Footer signatures */}
            <div style={{ position: "absolute", bottom: "56px", left: "56px", right: "56px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderTop: "1px solid #e2e8f0", paddingTop: "8px", marginBottom: "20px", fontSize: "10px", color: "#94a3b8" }}>
                <span>* સંયુક્ત દૈનિક પાઠ આયોજન અહેવાલ (પત્રક પેજ 1)</span>
                <span>પત્રક આઈડી: LP-{meta.date?.replace(/-/g, "")}</span>
              </div>

              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", padding: "0 10px" }}>
                <div style={{ textAlign: "center", width: "180px" }}>
                  <div style={{ borderBottom: "1.5px solid #1e1b4b", width: "100%", marginBottom: "6px" }}></div>
                  <p style={{ fontSize: "11px", fontWeight: "bold", color: "#1e293b", margin: "0 0 2px 0" }}>શિક્ષકની સહી</p>
                  <p style={{ fontSize: "10px", color: "#4338ca", fontWeight: "bold", margin: 0 }}>{meta.teacherName}</p>
                </div>
                <div style={{ textAlign: "center", width: "180px" }}>
                  <div style={{ borderBottom: "1.5px solid #1e1b4b", width: "100%", marginBottom: "6px" }}></div>
                  <p style={{ fontSize: "11px", fontWeight: "bold", color: "#1e293b", margin: "0 0 2px 0" }}>આચાર્યશ્રીની સહી</p>
                  <p style={{ fontSize: "10px", color: "#64748b", margin: 0 }}>{meta.schoolName || "સરકારી શાળા"}</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Offscreen Multi-page Rendering Container for jsPDF + html2canvas */}
        <div 
          id="offscreen-pdf-renders"
          className="no-print"
          style={{
            position: "fixed",
            left: "-9999px",
            top: "-9999px",
            width: "794px",
            zIndex: -150,
            opacity: 0.1,
            pointerEvents: "none"
          }}
        >
          {matchingPlansForRange.map((plan, idx) => (
            <div 
              key={`offscreen-${plan.date}`}
              id={`offscreen-pdf-page-${idx}`}
              className="bg-white text-slate-800 relative"
              style={{
                boxSizing: "border-box",
                width: "794px",
                height: "1123px",
                padding: "56px", 
                backgroundColor: "#ffffff",
                fontFamily: "'Anek Gujarati', 'Inter', sans-serif",
                position: "relative",
                overflow: "hidden"
              }}
            >
              <div>
                {/* Header Portion */}
                <div style={{ border: "4px solid #312e81", textAlign: "center", borderRadius: "12px", marginBottom: "14px", backgroundColor: "#f5f7ff", padding: "10px", position: "relative" }}>
                  <h2 style={{ fontSize: "24px", fontWeight: 800, color: "#1e1b4b", margin: "0 0 4px 0" }}>દૈનિક આયોજન પોથી</h2>
                  <p style={{ fontSize: "14px", fontWeight: "bold", color: "#334155", margin: "0 0 4px 0", textAlign: "center", lineHeight: "24px" }}>
                    <span style={{ fontSize: "12px", fontWeight: 800, color: "#4338ca", marginRight: "4px" }}>શાળા:</span>
                    <span style={{ display: "inline-block", verticalAlign: "middle", lineHeight: "20px" }}>{plan.meta.schoolName || "(શાળાનું નામ)"}</span>
                  </p>
                  <p style={{ fontSize: "12px", fontWeight: "bold", color: "#64748b", margin: 0, textAlign: "center", lineHeight: "20px" }}>
                    <span style={{ display: "inline-block", verticalAlign: "middle" }}>વિષય શિક્ષક:</span> <span style={{ color: "#3730a3", fontWeight: "bold", display: "inline-block", verticalAlign: "middle" }}>{plan.meta.teacherName || "(નામ)"}</span>
                  </p>
                </div>

                {/* Date / Day Bar */}
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", backgroundColor: "#1e1b4b", color: "white", fontWeight: 600, padding: "8px 16px", borderRadius: "8px", marginBottom: "12px", fontSize: "13px" }}>
                  <div>તારીખ: <span style={{ color: "#f59e0b", fontWeight: "bold" }}>{formatDateGujarati(plan.date)}</span></div>
                  <div style={{ textAlign: "right" }}>વાર: <span style={{ color: "#f59e0b", fontWeight: "bold" }}>{plan.meta.dayOfWeek || "—"}</span></div>
                </div>

                {/* Table wrapper */}
                <div style={{ border: "1px solid #1e1b4b", borderRadius: "8px", overflow: "hidden", marginTop: "10px" }}>
                  <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
                    <thead>
                      <tr style={{ backgroundColor: "#1e1b4b", color: "white", fontSize: "11px", textTransform: "uppercase" }}>
                        <th style={{ padding: "8px 4px", textAlign: "center", borderRight: "1px solid #312e81", width: "7%" }}>તાસ</th>
                        <th style={{ padding: "8px 4px", textAlign: "center", borderRight: "1px solid #312e81", width: "13%" }}>ધોરણ/વિષય</th>
                        <th style={{ padding: "8px 6px", borderRight: "1px solid #312e81", width: "18%" }}>પ્રકરણ / પાઠ</th>
                        <th style={{ padding: "8px 6px", borderRight: "1px solid #312e81", width: "35%" }}>શીખવવાનો મુદ્દો & અધ્યયન નિષ્પત્તિ</th>
                        <th style={{ padding: "8px 6px", borderRight: "1px solid #312e81", width: "13%" }}>સાધન</th>
                        <th style={{ padding: "8px 6px", width: "14%" }}>ગૃહકાર્ય</th>
                      </tr>
                    </thead>
                    <tbody>
                      {plan.rows.map((row, rIdx) => {
                        const bg = rIdx % 2 === 0 ? "#ffffff" : "#f8fafc";
                        const hasContent = !!(row.subject || row.chapter || row.topic);
                        return (
                          <tr key={rIdx} style={{ backgroundColor: bg, borderBottom: "1px solid #e2e8f0", fontSize: "11px", color: "#1e293b", height: "90px" }}>
                            <td style={{ padding: "10px 4px", textAlign: "center", fontWeight: "bold", backgroundColor: "#eef2ff", borderRight: "1px solid #1e1b4b", color: "#1e1b4b", verticalAlign: "top" }}>{row.periodNo}</td>
                            <td style={{ padding: "10px 4px", textAlign: "center", fontWeight: "bold", borderRight: "1px solid #1e1b4b", color: "#0f172a", verticalAlign: "top" }}>
                              {hasContent ? (
                                <>
                                  <div style={{ fontSize: "11px", fontWeight: "bold", color: "#4338ca", marginBottom: "3px" }}>ધોરણ {row.standard || ""}</div>
                                  <div style={{ fontSize: "11.5px", fontWeight: 800, color: "#1e1b4b", lineHeight: "1.1" }}>{row.subject}</div>
                                </>
                              ) : (
                                <span style={{ color: "#cbd5e1", fontWeight: "normal" }}>—</span>
                              )}
                            </td>
                            <td style={{ padding: "10px 6px", borderRight: "1px solid #1e1b4b", fontWeight: "600", lineHeight: "1.2", verticalAlign: "top" }}>
                              {row.chapter ? row.chapter : <span style={{ color: "#cbd5e1", fontWeight: "normal" }}>—</span>}
                            </td>
                            <td style={{ padding: "10px 6px", borderRight: "1px solid #1e1b4b", lineHeight: "1.2", verticalAlign: "top" }}>
                              {row.topic ? (
                                <>
                                  <div style={{ fontWeight: "bold", color: "#020617", marginBottom: "4px" }}>
                                    {row.topic} {row.teachingTime ? `(સમય: ${row.teachingTime})` : ""}
                                  </div>
                                  {row.learningOutcome ? (
                                    <div style={{ fontSize: "9.5px", color: "#047857", borderTop: "1px dashed #cbd5e1", paddingTop: "4px", marginTop: "5px", lineHeight: "1.3", boxSizing: "border-box" }}>
                                      <span style={{ fontWeight: 800, color: "#047857", marginRight: "2px" }}>અધ્યયન નિષ્પત્તિ:</span> {row.learningOutcome}
                                    </div>
                                  ) : null}
                                </>
                              ) : (
                                <span style={{ color: "#cbd5e1", fontWeight: "normal" }}>—</span>
                              )}
                            </td>
                            <td style={{ padding: "10px 6px", borderRight: "1px solid #1e1b4b", fontWeight: "500", verticalAlign: "top", textAlign: "center" }}>
                              {row.teachingAid ? (
                                <div style={{ color: "#b45309", fontSize: "11px", fontWeight: 800, lineHeight: "1.2" }}>
                                  {row.teachingAid}
                                </div>
                              ) : (
                                <span style={{ color: "#cbd5e1", fontWeight: "normal" }}>—</span>
                              )}
                            </td>
                            <td style={{ padding: "10px 6px", backgroundColor: "#fffbeb", fontWeight: "600", lineHeight: "1.2", verticalAlign: "top" }}>
                              {row.homework ? <div style={{ color: "#78350f" }}>{row.homework}</div> : <span style={{ color: "#cbd5e1", fontWeight: "normal" }}>—</span>}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Footer signatures */}
              <div style={{ position: "absolute", bottom: "56px", left: "56px", right: "56px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderTop: "1px solid #e2e8f0", paddingTop: "8px", marginBottom: "20px", fontSize: "10px", color: "#94a3b8" }}>
                  <span>* સંયુક્ત દૈનિક પાઠ આયોજન અહેવાલ (પત્રક પેજ {idx + 1})</span>
                  <span>પત્રક આઈડી: LP-{plan.date?.replace(/-/g, "")}</span>
                </div>

                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", padding: "0 10px" }}>
                  <div style={{ textAlign: "center", width: "180px" }}>
                    <div style={{ borderBottom: "1.5px solid #1e1b4b", width: "100%", marginBottom: "6px" }}></div>
                    <p style={{ fontSize: "11px", fontWeight: "bold", color: "#1e293b", margin: "0 0 2px 0" }}>શિક્ષકની સહી</p>
                    <p style={{ fontSize: "10px", color: "#4338ca", fontWeight: "bold", margin: 0 }}>{plan.meta.teacherName}</p>
                  </div>
                  <div style={{ textAlign: "center", width: "180px" }}>
                    <div style={{ borderBottom: "1.5px solid #1e1b4b", width: "100%", marginBottom: "6px" }}></div>
                    <p style={{ fontSize: "11px", fontWeight: "bold", color: "#1e293b", margin: "0 0 2px 0" }}>આચાર્યશ્રીની સહી</p>
                    <p style={{ fontSize: "10px", color: "#64748b", margin: 0 }}>{meta.schoolName || "સરકારી શાળા"}</p>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
