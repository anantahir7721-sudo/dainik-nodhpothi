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
import { StepTwoPlanner, SpecialEventActionOptions } from "./components/StepTwoPlanner";
import { StepThreeExport } from "./components/StepThreeExport";
import { AuthPortal } from "./components/AuthPortal";
import { AdminDashboard } from "./components/AdminDashboard";
import { DemoActivationCard } from "./components/DemoActivationCard";
import { PaymentModal } from "./components/PaymentModal";
import { MonthlyPlannerModal } from "./components/MonthlyPlannerModal";
import { EasyMonthWizard } from "./components/EasyMonthWizard";
import { HomeworkCombobox } from "./components/HomeworkCombobox";
import { UpdateNotifier } from "./components/UpdateNotifier";
import {
  FileText,
  Moon,
  Sun,
  CheckCircle2 as CheckCircleIcon,
  Circle as CircleIcon,
  Wand2,
} from "lucide-react";
import { TimetableManager } from "./components/TimetableManager";
import {
  analyzeWeeklyTimetable,
  buildRowsFromTimetable,
  loadConfirmedFreeDays,
  loadMasterTimetable,
  saveConfirmedFreeDays,
  saveMasterTimetable,
} from "./utils/timetableUtils";
import { HelpGuideModal } from "./components/HelpGuideModal";
import {
  EVENT_CATEGORY_LABELS,
  asStr,
  hasAnyTeachingContent,
  hasPrintableContent,
  markTrainingAndShiftPlans,
  resolveSpecialEventForDisplay,
  sanitizeLessonPlanRow,
  sanitizeSavedPlans,
  sanitizeStringArray,
  saveTrainingLeaveRecord,
} from "./utils/trainingShift";
import {
  formatEventDateHeader,
  generateHtmlVectorContent,
} from "./utils/pdfExport";

function safeStorageGet(key: string): string | null {
  try {
    return typeof localStorage !== "undefined" ? localStorage.getItem(key) : null;
  } catch {
    return null;
  }
}

function safeStorageSet(key: string, value: string): void {
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.setItem(key, value);
    }
  } catch (err) {
    console.warn(`Storage write skipped for ${key}:`, err);
  }
}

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

// generateHtmlVectorContent is imported from ./utils/pdfExport so PDF, HTML, and Print stay identical.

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

  // Show Monthly / Annual Planner Modal (GSEB 2026-27)
  const [showMonthlyModal, setShowMonthlyModal] = useState(false);

  // Show Easy 1-Month Guided Wizard (with partial chapter % + skip notes)
  const [showEasyMonthWizard, setShowEasyMonthWizard] = useState(false);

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
            schoolName: (safeStorageGet("lp_school_name") || "").slice(0, 160),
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
      const w = window as unknown as {
        Capacitor?: {
          isNativePlatform?: () => boolean;
          Plugins?: { AppUpdater?: { nativeGoogleSignOut?: () => Promise<unknown> } };
        };
      };
      if (
        typeof w.Capacitor?.isNativePlatform === "function" &&
        w.Capacitor.isNativePlatform() &&
        typeof w.Capacitor.Plugins?.AppUpdater?.nativeGoogleSignOut === "function"
      ) {
        await Promise.resolve(w.Capacitor.Plugins.AppUpdater.nativeGoogleSignOut()).catch(() => {});
      }
      await signOut(auth);
      setLoginIntent("teacher");
      setAdminAccessDeniedMsg(null);
      setShowAdminPanel(false);
      setShowPaymentModal(false);
    } catch (err) {
      console.error("Logout failed:", err);
    }
  };

  // Theme state (persisted in localStorage, defaults to crisp light theme)
  const [isDarkTheme, setIsDarkTheme] = useState<boolean>(() => {
    return safeStorageGet("lp_theme") === "dark";
  });
  useEffect(() => {
    if (typeof document !== "undefined") {
      document.documentElement.classList.toggle("dark", isDarkTheme);
    }
    safeStorageSet("lp_theme", isDarkTheme ? "dark" : "light");
  }, [isDarkTheme]);

  // Master weekly timetable + confirmed free days state (gates all planning until full week is set)
  const [timetable, setTimetable] = useState<WeeklyTimetable>(() => loadMasterTimetable());
  const [confirmedFreeDays, setConfirmedFreeDays] = useState<string[]>(() => loadConfirmedFreeDays());

  const handleTimetableChange = (next: WeeklyTimetable) => {
    setTimetable(next);
    saveMasterTimetable(next);
  };

  const handleConfirmedFreeDaysChange = (next: string[]) => {
    setConfirmedFreeDays(next);
    saveConfirmedFreeDays(next);
  };

  const timetableStatus = useMemo(
    () => analyzeWeeklyTimetable(timetable, confirmedFreeDays),
    [timetable, confirmedFreeDays]
  );

  // Clean 4-tab navigation: plan | timetable | export | settings
  const [activeTab, setActiveTab] = useState<"plan" | "timetable" | "export" | "settings">(() => {
    const initialStatus = analyzeWeeklyTimetable(loadMasterTimetable(), loadConfirmedFreeDays());
    return initialStatus.isWeekComplete ? "plan" : "timetable";
  });

  // Master Timetable accessor (returns latest state)
  const getMasterTimetable = (): WeeklyTimetable => timetable;

  // Main Metadata States (stored in localStorage for convenience)
  const [meta, setMeta] = useState<LessonPlanMeta>(() => {
    const today = new Date().toISOString().split("T")[0];
    const savedName = safeStorageGet("lp_user_name");
    const savedSchool = safeStorageGet("lp_school_name");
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
      const stored = safeStorageGet("lp_subjects");
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          // Normalize any old English keys to only "English (S.L.)" and deduplicate
          const normalized = parsed
            .map((item) => asStr(item).trim())
            .filter(Boolean)
            .map(s => 
              (s === "અંગ્રેજી" || s === "English" || s === "અંગ્રેજી (S.L.)") ? "English (S.L.)" : s
            );
          if (normalized.length > 0) {
            return Array.from(new Set(normalized));
          }
        }
      }
    } catch (e) {
      console.error("Failed to load subjects", e);
    }
    return ["ગણિત", "વિજ્ઞાન", "સામાજિક વિજ્ઞાન", "ગુજરાતી", "English (S.L.)", "હિન્દી", "સંસ્કૃત"];
  });

  // Persist selected subjects to localStorage
  useEffect(() => {
    safeStorageSet("lp_subjects", JSON.stringify(selectedTeacherSubjects));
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
      const saved = safeStorageGet("saved_lesson_plans");
      if (!saved) return [];
      const parsed = JSON.parse(saved);
      return sanitizeSavedPlans(parsed);
    } catch (e) {
      console.error("Failed to load saved plans:", e);
      return [];
    }
  });

  // Sync saved plans to localStorage
  useEffect(() => {
    safeStorageSet("saved_lesson_plans", JSON.stringify(savedPlans));
  }, [savedPlans]);

  // Date Range selections
  const [rangeStartDate, setRangeStartDate] = useState<string>(() => {
    return new Date().toISOString().split("T")[0];
  });
  const [rangeEndDate, setRangeEndDate] = useState<string>(() => {
    return new Date().toISOString().split("T")[0];
  });
  
  // Print Mode State Setup (default false so blank/un-saved days are NEVER printed)
  const [printScope, setPrintScope] = useState<"single" | "range">("single");
  const [includeEmptyDays, setIncludeEmptyDays] = useState<boolean>(false);

  // Multi-page Range PDF States
  const [rangePdfActivePlan, setRangePdfActivePlan] = useState<SavedLessonPlan | null>(null);
  const [isGeneratingRangePdf, setIsGeneratingRangePdf] = useState(false);
  const [rangePdfProgress, setRangePdfProgress] = useState({ current: 0, total: 0 });

  // Track status message
  const [statusMsg, setStatusMsg] = useState<{ type: "success" | "error" | "info"; msg: string } | null>(null);

  const [openAidIndex, setOpenAidIndex] = useState<number | null>(null);

  // Bridge helper so child step components seamlessly navigate between the 4 logical tabs
  const setActiveStep = (step: number) => {
    if (step === 1) setActiveTab("settings");
    else if (step === 2) setActiveTab("plan");
    else if (step === 3) setActiveTab("export");
  };

  // Auto-fill current day's 8 periods directly from weekly timetable
  const fillCurrentDayFromTimetable = (targetDayOverride?: string) => {
    const dayName = targetDayOverride || meta.dayOfWeek || getGujaratiDay(meta.date);
    if (!timetableStatus.isWeekComplete) {
      setActiveTab("timetable");
      setStatusMsg({
        type: "info",
        msg: "પહેલા આખા અઠવાડિયાનું ટાઇમ-ટેબલ સેટ કરો, પછી આયોજન આપમેળે ભરાશે.",
      });
      return;
    }
    const generatedRows = buildRowsFromTimetable(timetable, dayName, effectiveTeacherSubjects, meta.date);
    setRows(generatedRows);
    const filledCount = generatedRows.filter((r) => !!r.subject).length;
    setStatusMsg({
      type: filledCount > 0 ? "success" : "info",
      msg:
        filledCount > 0
          ? `${dayName} ના ટાઇમ-ટેબલ મુજબ ${filledCount} તાસ ભરાઈ ગયા છે. હવે પાઠ અને મુદ્દો પસંદ કરો.`
          : `${dayName} માટે ટાઇમ-ટેબલમાં કોઈ વિષય તાસ સેટ નથી.`,
    });
  };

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

  // Mark current day (or multi-day range) as Training/Exam/Duty/CL/Holiday and shift plans forward
  const handleMarkTrainingAndShift = (options: SpecialEventActionOptions) => {
    const startDate = options.startDate || meta.date;
    if (!startDate) {
      setStatusMsg({
        type: "error",
        msg: "કૃપા કરીને પહેલા તારીખ પસંદ કરો."
      });
      return;
    }

    const skipSet = new Set<string>();
    try {
      const savedLeaves = safeStorageGet("lp_teacher_leaves_2026");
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
      targetDate: startDate,
      endDate: options.endDate,
      targetRowsOverride: rows,
      targetMeta: meta,
      trainingNote: options.title,
      category: options.category,
      mode: options.mode,
      skipDates: skipSet,
      sortOrder: "desc",
    });

    setSavedPlans(result.updatedPlans);
    const leaveKind =
      options.category === "Training"
        ? "Training"
        : options.category === "CL"
        ? "CL"
        : "Other";
    saveTrainingLeaveRecord(startDate, options.title, options.endDate, leaveKind);

    const catLabel = EVENT_CATEGORY_LABELS[options.category] || "ખાસ નોંધ";
    if (result.movedToDate && result.movedRows) {
      setMeta({
        ...meta,
        date: result.movedToDate,
        dayOfWeek: getGujaratiDay(result.movedToDate),
      });
      setRows(result.movedRows.map((r, i) => ({ ...r, periodNo: i + 1 })));
      setStatusMsg({
        type: "success",
        msg:
          options.mode === "dedicated_page"
            ? `✅ ${result.noteAdded} નું મોટા અક્ષરનું ખાસ નોંધ પેજ સેવ કર્યું છે અને આયોજન ${formatDateGujarati(result.movedToDate)} પર ખસેડી દીધું છે!`
            : `✅ ${catLabel} નોંધાઈ ગઈ! આયોજન ${formatDateGujarati(result.movedToDate)} પર ખસી ગયું છે અને તેની ઉપર નાની નોંધ "${result.noteAdded}" ઉમેરાઈ ગઈ છે.`
      });
    } else {
      setRows(result.trainingPlan.rows.map((r) => ({ ...r })));
      setStatusMsg({
        type: "success",
        msg:
          options.mode === "dedicated_page"
            ? `✅ ${result.noteAdded} નું મોટા અક્ષરનું ખાસ નોંધ પેજ સેવ થઈ ગયું છે!`
            : `✅ ${result.noteAdded} નોંધાઈ ગયું છે! (આગળના દિવસની ઉપર નાની નોંધ તરીકે બતાવાશે)`
      });
    }
  };

  // Load selected plan back into editing form
  const loadSavedPlan = (plan: SavedLessonPlan) => {
    const safeMeta = plan?.meta && typeof plan.meta === "object"
      ? { ...plan.meta, date: asStr(plan.meta.date || plan.date), dayOfWeek: asStr(plan.meta.dayOfWeek || getGujaratiDay(plan.date)) }
      : { date: asStr(plan?.date), dayOfWeek: getGujaratiDay(asStr(plan?.date)), teacherName: meta.teacherName, schoolName: meta.schoolName };
    const safeRows = Array.isArray(plan?.rows)
      ? plan.rows.map((r, i) => sanitizeLessonPlanRow(r, i + 1))
      : Array.from({ length: 8 }, (_, i) => sanitizeLessonPlanRow({}, i + 1));
    setMeta(safeMeta);
    setRows(safeRows);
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
      // 1. Try to find an existing saved plan (skip empty blank sheets unless user explicitly opts in)
      const saved = savedPlans.find(p => p.date === dateStr);
      if (saved && (includeEmptyDays || hasPrintableContent(saved))) {
        plans.push(saved);
        continue;
      }
      
      // 2. Match currently edited active plan only if it actually has content (or includeEmptyDays is true)
      if (meta.date === dateStr && (includeEmptyDays || hasAnyTeachingContent(rows))) {
        plans.push({
          date: dateStr,
          meta: { ...meta },
          rows: rows.map(r => ({ ...r }))
        });
        continue;
      }
      
      // 3. Fallback: Only generate blank empty sheet when user explicitly enables includeEmptyDays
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

  // Update Gujarati Day of Week automatically when Date changes, and auto-fill empty rows from complete timetable
  useEffect(() => {
    const calculatedDay = getGujaratiDay(meta.date);
    setMeta((prev) => ({
      ...prev,
      dayOfWeek: calculatedDay,
    }));
    if (timetableStatus.isWeekComplete && calculatedDay) {
      const hasSaved = savedPlans.some((p) => p.date === meta.date);
      if (!hasSaved) {
        setRows((prevRows) => {
          if (hasAnyTeachingContent(prevRows)) return prevRows;
          return buildRowsFromTimetable(timetable, calculatedDay, effectiveTeacherSubjects, meta.date);
        });
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [meta.date, timetableStatus.isWeekComplete]);

  // Handle meta text inputs
  const handleMetaChange = (field: keyof LessonPlanMeta, value: string) => {
    setMeta((prev) => ({
      ...prev,
      [field]: value,
    }));
    if (field === "teacherName") {
      safeStorageSet("lp_user_name", value);
    } else if (field === "schoolName") {
      safeStorageSet("lp_school_name", value);
    }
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
      const existingSaved = savedPlans.find(p => p.date === meta.date);
      const currentPlan: SavedLessonPlan = {
        date: meta.date,
        meta: { ...meta },
        rows: [...rows],
        previousSkipNotes: existingSaved?.previousSkipNotes,
        specialEvent: existingSaved?.specialEvent,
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

  const navItems: Array<{
    id: "plan" | "timetable" | "export" | "settings";
    label: string;
    icon: React.FC<{ className?: string }>;
    badge?: boolean;
  }> = [
    { id: "plan", label: "આયોજન", icon: ClipboardList },
    { id: "timetable", label: "ટાઇમ-ટેબલ", icon: Clock, badge: !timetableStatus.isWeekComplete },
    { id: "export", label: "PDF & સેવ", icon: FileText },
    { id: "settings", label: "પ્રોફાઇલ", icon: Settings },
  ];

  const handleOpenPlanningTool = (tool: "easy_month" | "monthly") => {
    if (!timetableStatus.isWeekComplete) {
      setActiveTab("timetable");
      setStatusMsg({
        type: "info",
        msg: "આયોજન શરૂ કરતા પહેલા આખા અઠવાડિયાનું ટાઇમ-ટેબલ (સોમ થી શનિ) પૂર્ણ કરો.",
      });
      return;
    }
    if (tool === "easy_month") setShowEasyMonthWizard(true);
    else setShowMonthlyModal(true);
  };

  return (
    <div
      data-print-scope={printScope}
      className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 pb-24 md:pb-12 outline-none font-sans antialiased selection:bg-indigo-100 dark:selection:bg-indigo-900"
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

      {/* Compact Single-Row Top Header (<= 60px, calm & Android-optimized) */}
      <header className="sticky top-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 safe-top no-print">
        <div className="max-w-7xl mx-auto px-3 sm:px-5 h-14 flex items-center justify-between gap-3">
          {/* Brand */}
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
              <ClipboardList className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h1 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-slate-100 font-display leading-tight truncate">
                દૈનિક આયોજન પોથી
              </h1>
              <p className="text-[10.5px] text-slate-500 dark:text-slate-400 truncate leading-tight">
                {meta.teacherName || firebaseUser.displayName || "શિક્ષક મિત્ર"}
              </p>
            </div>
          </div>

          {/* Desktop 4-Tab Primary Navigation */}
          <nav className="hidden md:flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl border border-slate-200 dark:border-slate-700">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`relative px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap min-h-[36px] ${
                    isActive
                      ? "bg-white dark:bg-slate-900 text-indigo-700 dark:text-indigo-300 shadow-xs"
                      : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {item.label}
                  {item.badge && (
                    <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Minimal Right Controls */}
          <div className="flex items-center gap-1.5 shrink-0">
            {isAdmin && (
              <button
                type="button"
                onClick={() => setShowAdminPanel(true)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[38px] rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-800 dark:text-indigo-200 border border-indigo-200 dark:border-indigo-800 text-xs font-bold cursor-pointer whitespace-nowrap"
              >
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span className="hidden sm:inline">એડમિન</span>
              </button>
            )}
            {!isAdmin && access.lockedSubjects.length > 0 && (
              <button
                type="button"
                onClick={() => setShowPaymentModal(true)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[38px] rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-900 dark:text-amber-200 border border-amber-300 dark:border-amber-700 text-xs font-extrabold cursor-pointer whitespace-nowrap tabular-nums"
              >
                <QrCode className="w-3.5 h-3.5 shrink-0" />
                ₹{SUBJECT_PRICE_INR}
              </button>
            )}
            <button
              type="button"
              onClick={() => setIsDarkTheme((prev) => !prev)}
              aria-label={isDarkTheme ? "લાઇટ મોડ" : "ડાર્ક મોડ"}
              className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 flex items-center justify-center cursor-pointer hover:bg-slate-200 dark:hover:bg-slate-700 transition"
            >
              {isDarkTheme ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Active Demo Strip (only when on 7-day demo) */}
        {!isAdmin && access.isDemoOnlyMode && (
          <div className="bg-amber-100 dark:bg-amber-950/70 text-amber-950 dark:text-amber-200 px-3 py-1.5 text-[11px] font-bold flex flex-wrap items-center justify-center gap-2 border-t border-amber-200 dark:border-amber-800">
            <Lock className="w-3 h-3 shrink-0" />
            <span>
              ડેમો: <strong>{access.demoSubject}</strong> • {access.demoDaysRemaining} દિવસ બાકી
            </span>
            <button
              type="button"
              onClick={() => setShowPaymentModal(true)}
              className="underline font-extrabold cursor-pointer"
            >
              ₹{SUBJECT_PRICE_INR} થી અનલોક કરો
            </button>
          </div>
        )}
      </header>

      {/* Main Content Area */}
      <main className="max-w-7xl mx-auto px-3 sm:px-5 mt-4 sm:mt-6">
        <HelpGuideModal
          isOpen={showHelpGuide}
          onClose={() => setShowHelpGuide(false)}
        />

        {/* Easy 1-Month Guided Wizard */}
        <EasyMonthWizard
          isOpen={showEasyMonthWizard}
          onClose={() => setShowEasyMonthWizard(false)}
          teacherMeta={meta}
          userSubjects={effectiveTeacherSubjects}
          standards={STANDARDS}
          lessonDatabase={LESSON_DATABASE}
          timetable={getMasterTimetable()}
          demoMaxDays={access.isDemoOnlyMode ? DEMO_DAYS : undefined}
          onPlansGenerated={(generatedPlans, summaryMsg) => {
            setSavedPlans((prev) => {
              const datesMap = new Map<string, SavedLessonPlan>();
              prev.forEach((p) => datesMap.set(p.date, p));
              generatedPlans.forEach((p) => datesMap.set(p.date, p));
              return Array.from(datesMap.values()).sort((a, b) => b.date.localeCompare(a.date));
            });
            if (generatedPlans.length > 0) {
              setRangeStartDate(generatedPlans[0].date);
              setRangeEndDate(generatedPlans[generatedPlans.length - 1].date);
              const firstTeaching = generatedPlans.find((p) => !p.specialEvent) || generatedPlans[0];
              setMeta({ ...firstTeaching.meta });
              setRows(firstTeaching.rows.map((r) => ({ ...r })));
            }
            setStatusMsg({ type: "success", msg: summaryMsg });
            setActiveTab("export");
          }}
        />

        {/* Monthly & Annual Planner Modal */}
        <MonthlyPlannerModal
          isOpen={showMonthlyModal}
          onClose={() => setShowMonthlyModal(false)}
          userSubjects={effectiveTeacherSubjects}
          subjectDatabase={LESSON_DATABASE}
          timetable={getMasterTimetable()}
          demoMaxDays={access.isDemoOnlyMode ? DEMO_DAYS : undefined}
          onPlansGenerated={(generatedPlans) => {
            setSavedPlans((prev) => {
              const datesMap = new Map<string, SavedLessonPlan>();
              prev.forEach((p) => datesMap.set(p.date, p));
              generatedPlans.forEach((p) => datesMap.set(p.date, p));
              return Array.from(datesMap.values()).sort((a, b) => b.date.localeCompare(a.date));
            });
            setStatusMsg({
              type: "success",
              msg: `માસવાર આયોજન મુજબ ${generatedPlans.length} દિવસોનું આયોજન તૈયાર થઈ ગયું છે.`,
            });
            setShowMonthlyModal(false);
            setActiveTab("export");
          }}
        />

        {/* Status Message Panel */}
        {statusMsg && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            className={`p-3.5 rounded-xl mb-4 flex items-start gap-2.5 border no-print ${
              statusMsg.type === "success"
                ? "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200"
                : statusMsg.type === "error"
                ? "bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-900 dark:text-rose-200"
                : "bg-indigo-50 dark:bg-indigo-950/40 border-indigo-200 dark:border-indigo-800 text-indigo-900 dark:text-indigo-200"
            }`}
          >
            {statusMsg.type === "success" && (
              <CheckCircle2 className="w-4.5 h-4.5 mt-0.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
            )}
            {statusMsg.type === "error" && (
              <AlertCircle className="w-4.5 h-4.5 mt-0.5 shrink-0 text-rose-600 dark:text-rose-400" />
            )}
            {statusMsg.type === "info" && (
              <Info className="w-4.5 h-4.5 mt-0.5 shrink-0 text-indigo-600 dark:text-indigo-400" />
            )}
            <p className="text-xs sm:text-sm font-semibold flex-1 leading-relaxed">{statusMsg.msg}</p>
            <button
              type="button"
              onClick={() => setStatusMsg(null)}
              className="text-xs font-bold opacity-75 hover:opacity-100 cursor-pointer shrink-0 px-1"
            >
              બંધ
            </button>
          </motion.div>
        )}

        {/* Active 4-Tab Content */}
        <div className={printScope === "range" ? "no-print" : ""}>
          {/* TAB 1: Unified Planning Hub (Gated behind complete weekly timetable) */}
          {activeTab === "plan" && (
            !timetableStatus.isWeekComplete ? (
              <div className="max-w-2xl mx-auto bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 p-5 sm:p-7 space-y-5 no-print">
                <div className="flex items-start gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0">
                    <Clock className="w-6 h-6" />
                  </div>
                  <div>
                    <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-slate-100 font-display">
                      પહેલા સાપ્તાહિક ટાઇમ-ટેબલ સેટ કરો
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                      દૈનિક, ૧ મહિનાનું સરળ કે માસવાર આયોજન બનાવતા પહેલા સોમવાર થી શનિવાર સુધીનું આખા અઠવાડિયાનું ટાઇમ-ટેબલ સેટ કરવું જરૂરી છે.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                  {timetableStatus.days.map((d) => (
                    <div
                      key={d.day}
                      className={`p-2.5 rounded-xl border text-center text-xs font-bold flex flex-col items-center gap-1 ${
                        d.isDone
                          ? "bg-emerald-50 dark:bg-emerald-950/35 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200"
                          : "bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400"
                      }`}
                    >
                      {d.isDone ? (
                        <CheckCircleIcon className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                      ) : (
                        <CircleIcon className="w-4 h-4 text-slate-400" />
                      )}
                      <span>{d.shortLabel}</span>
                    </div>
                  ))}
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <span className="text-xs font-bold text-slate-600 dark:text-slate-400 tabular-nums">
                    પૂર્ણ: {timetableStatus.completedDaysCount}/{timetableStatus.totalWorkingDays} દિવસ
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveTab("timetable")}
                    className="w-full sm:w-auto min-h-[46px] px-6 bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold rounded-xl text-sm flex items-center justify-center gap-2 cursor-pointer transition whitespace-nowrap"
                  >
                    ટાઇમ-ટેબલ સેટ કરો
                    <ArrowRight className="w-4 h-4 shrink-0" />
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Unified Planning Generators Bar (All planning tools in ONE place) */}
                <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 p-3 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 no-print">
                  <div>
                    <h2 className="text-sm font-extrabold text-slate-900 dark:text-slate-100 font-display">
                      એકસાથે આયોજન બનાવો (ટાઇમ-ટેબલ મુજબ)
                    </h2>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                      ટાઇમ-ટેબલ તૈયાર: {timetableStatus.totalAssignedSlots} તાસ • ૬/૬ દિવસ
                    </p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 w-full sm:w-auto">
                    <button
                      type="button"
                      onClick={() => handleOpenPlanningTool("easy_month")}
                      className="min-h-[44px] px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer transition whitespace-nowrap"
                    >
                      <Wand2 className="w-4 h-4 shrink-0" />
                      ૧ મહિનાનું સરળ આયોજન
                    </button>
                    <button
                      type="button"
                      onClick={() => handleOpenPlanningTool("monthly")}
                      className="min-h-[44px] px-4 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer transition whitespace-nowrap"
                    >
                      <CalendarRange className="w-4 h-4 shrink-0 text-indigo-600 dark:text-indigo-400" />
                      માસવાર / વાર્ષિક આયોજન
                    </button>
                  </div>
                </div>

                {/* Daily 8-Period Planner */}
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
                  clearAllRows={clearAllRows}
                  saveCurrentPlan={saveCurrentPlan}
                  setActiveStep={setActiveStep}
                  LESSON_DATABASE={LESSON_DATABASE}
                  STANDARDS={STANDARDS}
                  TEACHING_AIDS={TEACHING_AIDS}
                  openAidIndex={openAidIndex}
                  setOpenAidIndex={setOpenAidIndex}
                  onFillFromTimetable={() => fillCurrentDayFromTimetable()}
                  onMarkTraining={handleMarkTrainingAndShift}
                  currentSkipNotes={sanitizeStringArray(savedPlans.find((p) => p.date === meta.date)?.previousSkipNotes)}
                />
              </div>
            )
          )}

          {/* TAB 2: Dedicated Inline Full-Week Timetable Manager */}
          {activeTab === "timetable" && (
            <TimetableManager
              timetable={timetable}
              confirmedFreeDays={confirmedFreeDays}
              onTimetableChange={handleTimetableChange}
              onConfirmedFreeDaysChange={handleConfirmedFreeDaysChange}
              availableSubjects={effectiveTeacherSubjects}
              standards={STANDARDS}
              onProceedToPlanning={() => {
                setActiveTab("plan");
                if (!hasAnyTeachingContent(rows)) {
                  fillCurrentDayFromTimetable(meta.dayOfWeek || getGujaratiDay(meta.date));
                }
              }}
              onShowNotice={setStatusMsg}
            />
          )}

          {/* TAB 3: Saved Plans, Preview, PDF & Print */}
          {activeTab === "export" && (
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

          {/* TAB 4: Teacher Profile, Subjects & App Settings */}
          {activeTab === "settings" && (
            <StepOneProfile
              meta={meta}
              handleMetaChange={handleMetaChange}
              subjectsList={SUBJECTS}
              selectedTeacherSubjects={effectiveTeacherSubjects}
              toggleTeacherSubject={toggleTeacherSubject}
              isLocked={false}
              lockedSubjects={access.lockedSubjects}
              onLockedSubjectClick={() => setShowPaymentModal(true)}
              userEmail={firebaseUser.email}
              isDarkTheme={isDarkTheme}
              onToggleTheme={() => setIsDarkTheme((prev) => !prev)}
              onCheckUpdate={() => window.dispatchEvent(new CustomEvent("app:check-update"))}
              onOpenHelp={() => setShowHelpGuide(true)}
              onOpenPayment={() => setShowPaymentModal(true)}
              isAdmin={isAdmin}
              onOpenAdmin={() => setShowAdminPanel(true)}
              onLogout={handleLogout}
            />
          )}
        </div>

        {/* Fixed Mobile Bottom Navigation Bar (Thumb-Zone Android Ergonomics) */}
        <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 safe-bottom no-print">
          <div className="grid grid-cols-4 h-16">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`relative flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold transition cursor-pointer ${
                    isActive
                      ? "text-indigo-600 dark:text-indigo-400"
                      : "text-slate-500 dark:text-slate-400"
                  }`}
                >
                  <div className="relative">
                    <Icon className="w-5 h-5" />
                    {item.badge && (
                      <span className="absolute -top-0.5 -right-1 w-2 h-2 rounded-full bg-amber-500" />
                    )}
                  </div>
                  <span className="leading-tight truncate max-w-full px-1">{item.label}</span>
                </button>
              );
            })}
          </div>
        </nav>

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
                    <span className="text-indigo-800 font-extrabold mr-1">શાળા:</span> {plan.meta?.schoolName || "(શાળાનું નામ)"}
                  </p>

                  {/* Teacher's Name */}
                  <p className="text-xs font-bold text-slate-500 flex items-center justify-center gap-1">
                    <span className="text-slate-400">વિષય શિક્ષક:</span> <span className="text-indigo-800 font-semibold">{plan.meta?.teacherName || "(નામ)"}</span>
                  </p>
                </div>

                {/* 2. Date / Day Bar (તારીખ & વાર) */}
                {(() => {
                  const ev = resolveSpecialEventForDisplay(plan);
                  const skipNotes = sanitizeStringArray(plan.previousSkipNotes) || [];
                  const dateLabel =
                    ev && ev.endDate && ev.endDate !== ev.startDate
                      ? `${formatDateGujarati(ev.startDate)} થી ${formatDateGujarati(ev.endDate)}`
                      : plan.date
                      ? formatDateGujarati(plan.date)
                      : "—";
                  return (
                    <>
                      <div className="grid grid-cols-2 text-white font-semibold py-2 px-4 rounded-lg mb-2.5 text-xs" style={{ backgroundColor: "#1e1b4b" }}>
                        <div className="flex items-center gap-1 font-display">
                          <span>તારીખ:</span>
                          <span className="font-bold tracking-wider text-amber-300">{dateLabel}</span>
                        </div>
                        <div className="text-right flex items-center justify-end gap-1 font-display">
                          <span>વાર:</span>
                          <span className="font-bold text-amber-300">
                            {ev && ev.endDate && ev.endDate !== ev.startDate ? "ખાસ આયોજન" : plan.meta?.dayOfWeek || "—"}
                          </span>
                        </div>
                      </div>
                      {skipNotes.length > 0 && (
                        <div className="mb-2.5 px-3 py-1.5 rounded-lg text-[11px] font-extrabold" style={{ backgroundColor: "#fffbeb", border: "1.5px solid #f59e0b", borderLeft: "5px solid #d97706", color: "#78350f" }}>
                          <span style={{ color: "#b45309", marginRight: "6px" }}>📌 અગાઉના દિવસની નોંધ:</span>
                          {skipNotes.join("  |  ")}
                        </div>
                      )}
                      {ev && (
                        <div className="rounded-2xl flex flex-col items-center justify-center text-center px-10 py-16" style={{ border: "3px solid #b45309", backgroundColor: "#fffbeb", minHeight: "680px" }}>
                          <div style={{ backgroundColor: "#d97706", color: "#ffffff", fontSize: "16px", fontWeight: 800, padding: "8px 26px", borderRadius: "999px", marginBottom: "22px" }}>
                            {EVENT_CATEGORY_LABELS[ev.category] || "ખાસ નોંધ"}
                          </div>
                          <div style={{ fontSize: "22px", fontWeight: 800, color: "#1e293b", borderBottom: "2px dashed #b45309", paddingBottom: "14px", marginBottom: "22px" }}>
                            {formatEventDateHeader(ev)}
                          </div>
                          <div style={{ fontSize: "46px", fontWeight: 900, color: "#78350f", lineHeight: 1.25 }}>
                            {ev.title}
                          </div>
                          <div style={{ fontSize: "15px", fontWeight: 700, color: "#475569", marginTop: "18px" }}>
                            {ev.endDate && ev.endDate !== ev.startDate
                              ? "આ દિવસો દરમિયાન નિયમિત શિક્ષણ કાર્ય બંધ / ખાસ આયોજન"
                              : "આ દિવસે નિયમિત શિક્ષણ કાર્ય બંધ / ખાસ આયોજન"}
                          </div>
                        </div>
                      )}
                    </>
                  );
                })()}

                {/* 3. 8-Period Table (hidden when plan is a Special Event banner) */}
                {!resolveSpecialEventForDisplay(plan) && (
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
                      {(Array.isArray(plan.rows) ? plan.rows : []).map((rawRow, rIdx) => {
                        const row = sanitizeLessonPlanRow(rawRow, rIdx + 1);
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
                )}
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
                    <span style={{ display: "inline-block", verticalAlign: "middle", lineHeight: "20px" }}>{plan.meta?.schoolName || "(શાળાનું નામ)"}</span>
                  </p>
                  <p style={{ fontSize: "12px", fontWeight: "bold", color: "#64748b", margin: 0, textAlign: "center", lineHeight: "20px" }}>
                    <span style={{ display: "inline-block", verticalAlign: "middle" }}>વિષય શિક્ષક:</span> <span style={{ color: "#3730a3", fontWeight: "bold", display: "inline-block", verticalAlign: "middle" }}>{plan.meta?.teacherName || "(નામ)"}</span>
                  </p>
                </div>

                {/* Date / Day Bar */}
                {(() => {
                  const ev = resolveSpecialEventForDisplay(plan);
                  const skipNotes = sanitizeStringArray(plan.previousSkipNotes) || [];
                  const dateLabel =
                    ev && ev.endDate && ev.endDate !== ev.startDate
                      ? `${formatDateGujarati(ev.startDate)} થી ${formatDateGujarati(ev.endDate)}`
                      : formatDateGujarati(plan.date);
                  return (
                    <>
                      <div style={{ display: "grid", gridTemplateColumns: "1.3fr 0.7fr", backgroundColor: "#1e1b4b", color: "white", fontWeight: 600, padding: "8px 16px", borderRadius: "8px", marginBottom: "8px", fontSize: "13px" }}>
                        <div>તારીખ: <span style={{ color: "#f59e0b", fontWeight: "bold" }}>{dateLabel}</span></div>
                        <div style={{ textAlign: "right" }}>વાર: <span style={{ color: "#f59e0b", fontWeight: "bold" }}>{ev && ev.endDate && ev.endDate !== ev.startDate ? "ખાસ આયોજન" : plan.meta?.dayOfWeek || "—"}</span></div>
                      </div>
                      {skipNotes.length > 0 && (
                        <div style={{ backgroundColor: "#fffbeb", border: "1.5px solid #f59e0b", borderLeft: "5px solid #d97706", borderRadius: "8px", padding: "6px 12px", marginBottom: "8px", fontSize: "11px", color: "#78350f", fontWeight: 800 }}>
                          <span style={{ color: "#b45309", marginRight: "6px" }}>📌 અગાઉના દિવસની નોંધ:</span>
                          {skipNotes.join("  |  ")}
                        </div>
                      )}
                      {ev && (
                        <div style={{ border: "3px solid #b45309", borderRadius: "16px", backgroundColor: "#fffbeb", minHeight: "680px", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center", padding: "48px 32px", marginTop: "12px" }}>
                          <div style={{ backgroundColor: "#d97706", color: "#ffffff", fontSize: "16px", fontWeight: 800, padding: "8px 26px", borderRadius: "999px", marginBottom: "22px" }}>
                            {EVENT_CATEGORY_LABELS[ev.category] || "ખાસ નોંધ"}
                          </div>
                          <div style={{ fontSize: "22px", fontWeight: 800, color: "#1e293b", borderBottom: "2px dashed #b45309", paddingBottom: "14px", marginBottom: "22px" }}>
                            {formatEventDateHeader(ev)}
                          </div>
                          <div style={{ fontSize: "46px", fontWeight: 900, color: "#78350f", lineHeight: 1.25 }}>
                            {ev.title}
                          </div>
                        </div>
                      )}
                    </>
                  );
                })()}

                {/* Table wrapper */}
                {!resolveSpecialEventForDisplay(plan) && (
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
                      {(Array.isArray(plan.rows) ? plan.rows : []).map((rawRow, rIdx) => {
                        const row = sanitizeLessonPlanRow(rawRow, rIdx + 1);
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
                )}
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
