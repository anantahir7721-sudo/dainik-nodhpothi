import React, { useState, useMemo, useEffect } from "react";
import { 
  Calendar, 
  CalendarDays, 
  Sparkles, 
  CheckCircle2, 
  AlertCircle, 
  HelpCircle, 
  Plus, 
  Trash2, 
  BookOpen, 
  ArrowRight, 
  Info, 
  CalendarCheck, 
  Check, 
  X, 
  Play, 
  Layers, 
  ChevronRight, 
  GraduationCap, 
  FileSpreadsheet, 
  Clock, 
  Filter, 
  CheckSquare, 
  Square, 
  ShieldCheck, 
  CalendarRange, 
  Bookmark, 
  Printer, 
  Download, 
  Edit3, 
  Save, 
  RefreshCw, 
  Eye, 
  School,
  ExternalLink,
  Copy
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { DatabaseRow, SavedLessonPlan, LessonPlanRow, WeeklyTimetable, WeeklyPeriod } from "../types";
import { 
  MONTHLY_SYLLABUS_2026_27, 
  MonthlySyllabusEntry, 
  DEFAULT_GAZETTED_HOLIDAYS_2026_27, 
  GazettedHoliday,
  TeacherLeaveRecord,
  LEAVE_TYPE_LABELS,
  GSS_LAKHAPAR_TIMETABLE_PRESET
} from "../monthlySyllabusData";
import { 
  generateHtmlVectorContent, 
  convertHtmlToPdfDirectly, 
  exportPlansToCsv, 
  formatDateGujarati,
  formatEventDateHeader
} from "../utils/pdfExport";
import { HomeworkCombobox } from "./HomeworkCombobox";
import {
  buildTrainingRows,
  markTrainingAndShiftPlans,
  saveTrainingLeaveRecord,
  isTrainingPlan,
  resolveSpecialEventForDisplay,
  EVENT_CATEGORY_LABELS,
  asStr,
  sanitizeSavedPlans,
  sanitizeStringArray,
} from "../utils/trainingShift";

interface MonthlyPlannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  userSubjects: string[];
  subjectDatabase: DatabaseRow[];
  timetable: WeeklyTimetable;
  onPlansGenerated?: (generatedPlans: SavedLessonPlan[]) => void;
  demoMaxDays?: number;
}

const GUJARATI_DAYS_LIST = ["સોમવાર", "મંગળવાર", "બુધવાર", "ગુરુવાર", "શુક્રવાર", "શનિવાર"];

export const MonthlyPlannerModal: React.FC<MonthlyPlannerModalProps> = ({
  isOpen,
  onClose,
  userSubjects,
  subjectDatabase,
  timetable: initialTimetable,
  onPlansGenerated,
  demoMaxDays
}) => {
  // Main view state: "config" (Setup & Generate) | "hub" (Generated Plans Viewer & Export Hub)
  const [viewState, setViewState] = useState<"config" | "hub">("config");

  // Navigation Sub-Tabs in Config: "scope" (મહિનો/વર્ષ સિલેક્શન), "timetable" (તાસ ગોઠવણી), "leaves" (રજાઓ & CL), "roadmap" (સિલેબસ ચાર્ટ)
  const [activeConfigTab, setActiveConfigTab] = useState<"scope" | "timetable" | "leaves" | "roadmap">("scope");

  // Selection Scope: "month" (ચોક્કસ માસ) | "year" (આખું વર્ષ 2026-27) | "custom" (કસ્ટમ સમયગાળો)
  const [planScope, setPlanScope] = useState<"month" | "year" | "custom">("month");
  const [selectedMonthId, setSelectedMonthId] = useState<string>("2026-06");

  // Custom Date range
  const [startDate, setStartDate] = useState<string>("2026-06-08");
  const [endDate, setEndDate] = useState<string>("2026-06-30");

  // Timetable State (defaults to Lakhapar Secondary preset if empty)
  const [activeTimetable, setActiveTimetable] = useState<WeeklyTimetable>(() => {
    try {
      const saved = localStorage.getItem("lp_master_timetable_v1");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
          // If parsed has subjects, return it
          const hasSubjects = Object.values(parsed).some((dayArr: unknown) =>
            Array.isArray(dayArr) && dayArr.some((p: unknown) => !!p && typeof p === "object" && (p as WeeklyPeriod).type === "subject" && (p as WeeklyPeriod).value)
          );
          if (hasSubjects) return parsed as WeeklyTimetable;
        }
      }
    } catch (e) {
      console.error(e);
    }
    return GSS_LAKHAPAR_TIMETABLE_PRESET;
  });

  // Selected Holidays Set (YYYY-MM-DD)
  const [selectedHolidays, setSelectedHolidays] = useState<string[]>(() => {
    return DEFAULT_GAZETTED_HOLIDAYS_2026_27.map(h => h.date);
  });

  // Teacher Casual Leaves
  const [teacherLeaves, setTeacherLeaves] = useState<TeacherLeaveRecord[]>(() => {
    try {
      const saved = localStorage.getItem("lp_teacher_leaves_2026");
      if (!saved) return [];
      const parsed = JSON.parse(saved);
      return Array.isArray(parsed)
        ? parsed.filter((l): l is TeacherLeaveRecord => !!l && typeof l === "object" && typeof l.date === "string")
        : [];
    } catch {
      return [];
    }
  });

  // Add CL Form State
  const [newLeaveDate, setNewLeaveDate] = useState<string>("");
  const [newLeaveType, setNewLeaveType] = useState<TeacherLeaveRecord["leaveType"]>("CL");
  const [newLeaveReason, setNewLeaveReason] = useState<string>("");

  // Leave Handling mode: "leaveSheet" (રજા નોંધ બનાવો) | "skipDate" (તારીખ સ્કીપ કરો)
  const [leaveHandling, setLeaveHandling] = useState<"leaveSheet" | "skipDate">("leaveSheet");

  // Auto Catch-Up mode: dynamically combine remaining topics after leaves so course completes 100% on time
  const [autoCatchUp, setAutoCatchUp] = useState<boolean>(true);

  // Generation status
  const [generating, setGenerating] = useState(false);
  const [genProgress, setGenProgress] = useState(0);
  const [genMessage, setGenMessage] = useState("");

  // Generated Bulk Plans state (Stored separate from Master Diary)
  const [generatedPlans, setGeneratedPlans] = useState<SavedLessonPlan[]>(() => {
    try {
      const saved = localStorage.getItem("lp_bulk_generated_plans");
      if (!saved) return [];
      const parsed = JSON.parse(saved);
      return sanitizeSavedPlans(parsed);
    } catch {
      return [];
    }
  });

  // Active Selected Day in Hub Viewer
  const [selectedPlanIndex, setSelectedPlanIndex] = useState<number>(0);
  const [hubSearchTerm, setHubSearchTerm] = useState<string>("");
  const [hubMonthFilter, setHubMonthFilter] = useState<string>("all");

  // Feedback Notification
  const [feedbackMsg, setFeedbackMsg] = useState<{ type: "success" | "info" | "error"; text: string } | null>(null);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [pdfProgress, setPdfProgress] = useState(0);

  // Sync to master confirmation dialog
  const [showSyncConfirm, setShowSyncConfirm] = useState(false);

  // Inline Training shift state inside Hub viewer
  const [showHubTrainingBox, setShowHubTrainingBox] = useState(false);
  const [hubTrainingNote, setHubTrainingNote] = useState("");

  // Auto-set start & end dates when selected month changes
  const currentMonthEntry = useMemo(() => {
    return MONTHLY_SYLLABUS_2026_27.find(m => m.monthId === selectedMonthId) || MONTHLY_SYLLABUS_2026_27[0];
  }, [selectedMonthId]);

  const handleMonthChange = (monthId: string) => {
    setSelectedMonthId(monthId);
    const entry = MONTHLY_SYLLABUS_2026_27.find(m => m.monthId === monthId);
    if (entry) {
      setStartDate(entry.startDate);
      setEndDate(entry.endDate);
    }
  };

  const handleScopeChange = (scope: "month" | "year" | "custom") => {
    setPlanScope(scope);
    if (scope === "year") {
      setStartDate("2026-06-08");
      setEndDate("2027-04-30");
    } else if (scope === "month") {
      setStartDate(currentMonthEntry.startDate);
      setEndDate(currentMonthEntry.endDate);
    }
  };

  // Compute all dates within active range
  const datesInRange = useMemo(() => {
    if (!startDate || !endDate || startDate > endDate) return [];
    const dates: { dateStr: string; dayName: string; isSunday: boolean; monthKey: string }[] = [];
    const start = new Date(startDate);
    const end = new Date(endDate);
    
    let current = new Date(start);
    let limit = 0;
    const gujDays = ["રવિવાર", "સોમવાર", "મંગળવાર", "બુધવાર", "ગુરુવાર", "શુક્રવાર", "શનિવાર"];

    const maxCap = demoMaxDays && demoMaxDays > 0 ? demoMaxDays : 370;
    while (current <= end && limit < maxCap) {
      const y = current.getFullYear();
      const m = String(current.getMonth() + 1).padStart(2, '0');
      const d = String(current.getDate()).padStart(2, '0');
      const dateStr = `${y}-${m}-${d}`;
      const monthKey = `${y}-${m}`;
      
      const dayIdx = current.getDay();
      const isSunday = dayIdx === 0;
      const dayName = gujDays[dayIdx];

      dates.push({ dateStr, dayName, isSunday, monthKey });
      current.setDate(current.getDate() + 1);
      limit++;
    }
    return dates;
  }, [startDate, endDate, demoMaxDays]);

  // Statistics
  const rangeStats = useMemo(() => {
    let totalDays = datesInRange.length;
    let sundays = 0;
    let holidays = 0;
    let teacherCLs = 0;
    let activeTeachingDays = 0;

    const teacherLeaveDates = new Set(teacherLeaves.map(l => l.date));
    const holidayDates = new Set(selectedHolidays);

    datesInRange.forEach(d => {
      if (d.isSunday) {
        sundays++;
      } else if (holidayDates.has(d.dateStr)) {
        holidays++;
      } else if (teacherLeaveDates.has(d.dateStr)) {
        teacherCLs++;
      } else {
        activeTeachingDays++;
      }
    });

    return {
      totalDays,
      sundays,
      holidays,
      teacherCLs,
      activeTeachingDays
    };
  }, [datesInRange, selectedHolidays, teacherLeaves]);

  // Add teacher leave or training
  const handleAddLeave = () => {
    if (!newLeaveDate) {
      setFeedbackMsg({ type: "error", text: "કૃપા કરીને રજા / તાલીમની તારીખ પસંદ કરો." });
      return;
    }
    if (teacherLeaves.some(l => l.date === newLeaveDate)) {
      setFeedbackMsg({ type: "info", text: "આ તારીખની રજા / તાલીમ અગાઉથી ઉમેરેલી છે." });
      return;
    }
    const defaultReason = newLeaveType === "Training" ? "Training / તાલીમ" : "અંગત કામ અર્થે";
    const updated = [...teacherLeaves, { date: newLeaveDate, leaveType: newLeaveType, reason: newLeaveReason || defaultReason }];
    updated.sort((a, b) => a.date.localeCompare(b.date));
    setTeacherLeaves(updated);
    localStorage.setItem("lp_teacher_leaves_2026", JSON.stringify(updated));
    setNewLeaveDate("");
    setNewLeaveReason("");
    setFeedbackMsg({
      type: "success",
      text: newLeaveType === "Training"
        ? "તાલીમ (Training) દિવસ ઉમેરાઈ ગયો છે! હવે આયોજન જનરેટ કરશો ત્યારે તે દિવસ Training રહેશે અને ટોપિક્સ આગળના દિવસોમાં ગોઠવાઈ જશે."
        : "રજાની તારીખ સફળતાપૂર્વક ઉમેરાઈ ગઈ છે!"
    });
  };

  const handleRemoveLeave = (dateStr: string) => {
    const updated = teacherLeaves.filter(l => l.date !== dateStr);
    setTeacherLeaves(updated);
    localStorage.setItem("lp_teacher_leaves_2026", JSON.stringify(updated));
  };

  const toggleHoliday = (dateStr: string) => {
    setSelectedHolidays(prev => 
      prev.includes(dateStr) ? prev.filter(d => d !== dateStr) : [...prev, dateStr]
    );
  };

  // Load Lakhapar secondary preset
  const applyLakhaparPreset = () => {
    setActiveTimetable(GSS_LAKHAPAR_TIMETABLE_PRESET);
    localStorage.setItem("lp_master_timetable_v1", JSON.stringify(GSS_LAKHAPAR_TIMETABLE_PRESET));
    setFeedbackMsg({
      type: "success",
      text: "લખાપર સરકારી માધ્યમિક શાળા (GSS Lakhapar) ધોરણ ૯ અને ૧૦ ગણિત-વિજ્ઞાન ટાઇમ ટેબલ સફળતાપૂર્વક લાગુ કરવામાં આવ્યું છે! 🏫"
    });
  };

  // Update a single period in the timetable
  const updateTimetablePeriod = (dayName: string, periodIdx: number, updates: Partial<WeeklyPeriod>) => {
    setActiveTimetable(prev => {
      const dayArr = [...(prev[dayName] || [])];
      while (dayArr.length < 8) {
        dayArr.push({ type: "free", value: "", standard: "9" });
      }
      dayArr[periodIdx] = { ...dayArr[periodIdx], ...updates };
      const next = { ...prev, [dayName]: dayArr };
      localStorage.setItem("lp_master_timetable_v1", JSON.stringify(next));
      return next;
    });
  };

  // =========================================================================
  // CORE ENGINE: Smart Monthly Syllabus Topic Progression Generator
  // =========================================================================
  const executeMonthlyGeneration = async () => {
    if (datesInRange.length === 0) {
      setFeedbackMsg({ type: "error", text: "કૃપા કરીને માન્ય તારીખ ગાળો પસંદ કરો." });
      return;
    }

    setGenerating(true);
    setGenProgress(5);
    setGenMessage("સત્તાવાર માસવાર અભ્યાસક્રમ વિતરણ અને ટાઇમ ટેબલ ઇન્ડેક્સ તૈયાર થઈ રહ્યું છે...");

    const generatedResults: SavedLessonPlan[] = [];
    const totalDays = datesInRange.length;
    const teacherLeaveMap = new Map<string, TeacherLeaveRecord>(teacherLeaves.map(l => [l.date, l]));
    const holidayDatesSet = new Set(selectedHolidays);

    // Subject topic progression pointers tracked per subject key: `${standard}_${subject}_${monthKey}`
    const subjectProgressPointers: Record<string, number> = {};
    const subjectUsedSlots: Record<string, number> = {};
    const subjectTotalSlots: Record<string, number> = {};
    let mergedPeriodsCount = 0;

    // Pre-calculate total active teaching periods per (standard, subject, monthKey)
    // excluding Sundays, selected holidays, and teacher leaves so Auto Catch-Up can finish 100% of topics on time
    for (let i = 0; i < totalDays; i++) {
      const { dateStr, dayName, isSunday, monthKey } = datesInRange[i];
      if (isSunday || holidayDatesSet.has(dateStr) || teacherLeaveMap.has(dateStr)) continue;
      const daySchedule = activeTimetable[dayName] || GSS_LAKHAPAR_TIMETABLE_PRESET[dayName] || [];
      for (let p = 0; p < 8; p++) {
        const sp = daySchedule[p];
        if (sp && sp.type === "subject" && sp.value) {
          const std = sp.standard || "9";
          const key = `${std}_${sp.value}_${monthKey}`;
          subjectTotalSlots[key] = (subjectTotalSlots[key] || 0) + 1;
        }
      }
    }

    const teacherName = localStorage.getItem("lp_user_name") || "શ્રી આનંદ આહીર";
    const schoolName = localStorage.getItem("lp_school_name") || "સરકારી માધ્યમિક શાળા - લખાપર";

    for (let i = 0; i < totalDays; i++) {
      const { dateStr, dayName, isSunday, monthKey } = datesInRange[i];

      // Update progress
      const pct = Math.floor(((i + 1) / totalDays) * 90) + 5;
      setGenProgress(pct);
      setGenMessage(`તારીખ: ${formatDateGujarati(dateStr)} (${dayName}) નું આયોજન તૈયાર થઈ રહ્યું છે...`);

      if (totalDays > 40) {
        if (i % 8 === 0) await new Promise(r => setTimeout(r, 10));
      } else {
        await new Promise(r => setTimeout(r, 20));
      }

      const isHoliday = holidayDatesSet.has(dateStr);
      const isTeacherLeave = teacherLeaveMap.has(dateStr);
      const holidayInfo = DEFAULT_GAZETTED_HOLIDAYS_2026_27.find(h => h.date === dateStr);
      const leaveInfo = teacherLeaveMap.get(dateStr);

      const meta = {
        date: dateStr,
        dayOfWeek: dayName,
        teacherName,
        schoolName
      };

      // 1. Handle Sunday
      if (isSunday) {
        if (leaveHandling === "leaveSheet") {
          generatedResults.push({
            date: dateStr,
            meta,
            rows: buildTrainingRows(),
            specialEvent: {
              startDate: dateStr,
              category: "Holiday",
              title: "સાપ્તાહિક રજા (રવિવાર)",
            },
          });
        }
        continue;
      }

      // 2. Handle Gazetted Holiday or Vacation
      if (isHoliday) {
        if (leaveHandling === "leaveSheet") {
          const holidayTitle = holidayInfo ? holidayInfo.name : "જાહેર રજા";
          generatedResults.push({
            date: dateStr,
            meta,
            rows: buildTrainingRows(),
            specialEvent: {
              startDate: dateStr,
              category: "Holiday",
              title: holidayTitle,
            },
          });
        }
        continue;
      }

      // 3. Handle Teacher Leave or Training (Training, C.L., Medical, etc.)
      if (isTeacherLeave) {
        if (leaveHandling === "leaveSheet") {
          if (leaveInfo?.leaveType === "Training") {
            generatedResults.push({
              date: dateStr,
              meta,
              rows: buildTrainingRows(),
              specialEvent: {
                startDate: dateStr,
                category: "Training",
                title: leaveInfo.reason || "તાલીમ (Training)",
              },
            });
          } else {
            const leaveLabel = leaveInfo ? LEAVE_TYPE_LABELS[leaveInfo.leaveType] || "CL" : "CL";
            const reasonText = leaveInfo?.reason ? ` (${leaveInfo.reason})` : "";
            generatedResults.push({
              date: dateStr,
              meta,
              rows: buildTrainingRows(),
              specialEvent: {
                startDate: dateStr,
                category: "CL",
                title: `${leaveLabel}${reasonText}`,
              },
            });
          }
        }
        continue;
      }

      // 4. ACTIVE TEACHING DAY: Load Master Timetable for this day
      const daySchedule = activeTimetable[dayName] || GSS_LAKHAPAR_TIMETABLE_PRESET[dayName] || [];
      const monthEntry = MONTHLY_SYLLABUS_2026_27.find(m => m.monthId === monthKey) || currentMonthEntry;
      const rows: LessonPlanRow[] = [];

      for (let p = 0; p < 8; p++) {
        const schedulePeriod = daySchedule[p] || { type: "free", value: "", standard: "9" };
        const periodNo = p + 1;

        if (schedulePeriod.type === "subject" && schedulePeriod.value) {
          const subject = schedulePeriod.value;
          const standard = schedulePeriod.standard || "9";
          const progressKey = `${standard}_${subject}_${monthKey}`;

          // Filter syllabus database for this standard & subject
          const allSubjectLessons = subjectDatabase.filter(
            r => r.Subject === subject && (!r.Standard || r.Standard === standard)
          );

          // Get monthly assigned chapters for Std 9/10 Maths & Science
          let monthlyChapterNumbers: number[] = [];
          if (standard === "9") {
            if (subject === "ગણિત") monthlyChapterNumbers = monthEntry.std9.maths.chapterNumbers;
            if (subject === "વિજ્ઞાન") monthlyChapterNumbers = monthEntry.std9.science.chapterNumbers;
          } else if (standard === "10") {
            if (subject === "ગણિત") monthlyChapterNumbers = monthEntry.std10.maths.chapterNumbers;
            if (subject === "વિજ્ઞાન") monthlyChapterNumbers = monthEntry.std10.science.chapterNumbers;
          }

          // Prioritize lessons matching current month's chapters
          let eligibleLessons: DatabaseRow[] = [];
          if (monthlyChapterNumbers.length > 0) {
            eligibleLessons = allSubjectLessons.filter(row => {
              const chStr = row.Chapter || "";
              return monthlyChapterNumbers.some(chNum => {
                return chStr.startsWith(`${chNum}.`) || 
                       chStr.includes(` ${chNum}.`) ||
                       chStr.includes(` ${chNum}:`) ||
                       chStr.includes(`પ્રકરણ ${chNum}:`) || 
                       chStr.includes(`પ્રકરણ ${chNum} `) ||
                       chStr.startsWith(`${chNum} `) ||
                       chStr.startsWith(`${chNum}:`);
              });
            });
          }

          // Fallback to all subject lessons if no chapter prefix matched
          if (eligibleLessons.length === 0) {
            eligibleLessons = allSubjectLessons;
          }

          const pointer = subjectProgressPointers[progressKey] || 0;
          const usedSlots = subjectUsedSlots[progressKey] || 0;
          const totalSlots = subjectTotalSlots[progressKey] || 1;
          const remainingSlots = Math.max(1, totalSlots - usedSlots);
          subjectUsedSlots[progressKey] = usedSlots + 1;

          if (eligibleLessons.length > 0 && pointer < eligibleLessons.length) {
            const remainingTopics = eligibleLessons.length - pointer;
            // Flexible pacing: when leaves reduce available days, keep earlier days normal (floor)
            // and combine remaining topics into later days so 100% of the course completes on time.
            let takeCount = 1;
            if (autoCatchUp && remainingTopics > remainingSlots) {
              if (remainingSlots === 1) {
                takeCount = remainingTopics;
              } else {
                takeCount = Math.max(1, Math.floor(remainingTopics / remainingSlots));
              }
            }

            const batch = eligibleLessons.slice(pointer, pointer + takeCount);

            if (batch.length === 1) {
              const dbRow = batch[0];
              rows.push({
                periodNo,
                standard: standard || dbRow.Standard,
                subject: dbRow.Subject,
                chapter: dbRow.Chapter,
                topic: dbRow.Topic,
                learningOutcome: dbRow.Learning_Outcome,
                teachingAid: dbRow.Teaching_Aid,
                homework: dbRow.Homework,
                teachingTime: dbRow.Teaching_Time || "૩૫ મિનિટ"
              });
            } else {
              mergedPeriodsCount++;
              const uniqueChapters = Array.from(new Set(batch.map(b => b.Chapter).filter(Boolean)));
              const uniqueAids = Array.from(
                new Set(
                  batch
                    .flatMap(b => (b.Teaching_Aid || "").split(",").map(s => s.trim()))
                    .filter(Boolean)
                )
              );
              const uniqueHw = Array.from(new Set(batch.map(b => (b.Homework || "").trim()).filter(Boolean)));
              const uniqueLo = Array.from(new Set(batch.map(b => (b.Learning_Outcome || "").trim()).filter(Boolean)));

              rows.push({
                periodNo,
                standard: standard || batch[0].Standard,
                subject: batch[0].Subject,
                chapter: uniqueChapters.join(" / "),
                topic: batch.map((b, bi) => `${bi + 1}) ${b.Topic}`).join("  +  "),
                learningOutcome: uniqueLo.join(" | "),
                teachingAid: uniqueAids.join(", "),
                homework: uniqueHw.map((h, hi) => `${hi + 1}) ${h}`).join(" "),
                teachingTime: "૩૫ મિનિટ (સંયુક્ત)",
                isMerged: true
              });
            }
            subjectProgressPointers[progressKey] = pointer + batch.length;
          } else if (eligibleLessons.length > 0) {
            // All month's chapter topics taught -> Provide rich chapter revision/exercise/test
            const baseRow = eligibleLessons[pointer % eligibleLessons.length];
            const extraSteps = [
              {
                topic: `${baseRow.Chapter} - સ્વાધ્યાય દાખલા ગણતરી અને પુનરાવર્તન કાર્ય`,
                lo: "અભ્યાસ કરેલ પ્રકરણના દાખલાઓ અને પ્રશ્નોત્તરી સ્વતંત્ર રીતે ઉકેલે છે",
                aid: "બ્લેકબોર્ડ, ગણિત કીટ / પાઠ્યપુસ્તક",
                hw: "સ્વાધ્યાયના બાકી રહેલા દાખલા ગણી લાવો."
              },
              {
                topic: `${baseRow.Chapter} - હેતુલક્ષી પ્રશ્નો અને MCQ ટેસ્ટ પ્રેક્ટિસ`,
                lo: "સંકલ્પના આધારિત હેતુલક્ષી પ્રશ્નોના સચોટ જવાબો આપે છે",
                aid: "પ્રશ્નબેંક, વર્કશીટ",
                hw: "પ્રકરણના અગત્યના સૂત્રો અને વ્યાખ્યાઓ પાકી કરો."
              },
              {
                topic: `${baseRow.Chapter} - માસિક એકમ કસોટી (Unit Test) અને મૂલ્યાંકન`,
                lo: "સમગ્ર પ્રકરણના શિક્ષણ પરિણામોનું માપન અને મૂલ્યાંકન થાય છે",
                aid: "કસોટી પત્રક",
                hw: "ખોટા પડેલા પ્રશ્નોના ઉત્તરો ફરીથી લખો."
              },
              {
                topic: `${baseRow.Chapter} - નિદાન અને ઉપચારાત્મક શિક્ષણ કાર્ય`,
                lo: "મુશ્કેલ મુદ્દાઓનું નિવારણ કરી સંકલ્પના દ્રઢીકરણ કરે છે",
                aid: "વધારાની પ્રેક્ટિસ બુક",
                hw: "રિવિઝન ચાર્ટ તૈયાર કરો."
              }
            ];
            const extraIdx = (pointer - eligibleLessons.length) % extraSteps.length;
            const extra = extraSteps[extraIdx];

            rows.push({
              periodNo,
              standard: standard || baseRow.Standard,
              subject: baseRow.Subject,
              chapter: baseRow.Chapter,
              topic: extra.topic,
              learningOutcome: extra.lo,
              teachingAid: extra.aid,
              homework: extra.hw,
              teachingTime: "૩૫ મિનિટ"
            });
            subjectProgressPointers[progressKey] = pointer + 1;
          } else {
            // General subject row
            rows.push({
              periodNo,
              standard: standard || "9",
              subject: subject || "ગણિત",
              chapter: "માસવાર આયોજન મુજબ પ્રકરણ અભ્યાસ",
              topic: "વિષય સંકલ્પના સ્પષ્ટીકરણ અને સ્વાધ્યાય કાર્ય",
              learningOutcome: "વિષયવસ્તુની પાયાની સંકલ્પનાઓ સ્પષ્ટ થાય છે",
              teachingAid: "પાઠ્યપુસ્તક, ચાર્ટ",
              homework: "સ્વાધ્યાય પ્રશ્નોત્તરી પૂર્ણ કરવી.",
              teachingTime: "૩૫ મિનિટ"
            });
          }
        } else if (schedulePeriod.type === "office") {
          rows.push({
            periodNo,
            standard: "",
            subject: "વહીવટી કાર્ય",
            chapter: "કચેરી કામગીરી",
            topic: "વિદ્યાર્થી હાજરી, મૂલ્યાંકન પત્રક અને પરિણામ નોંધણી",
            learningOutcome: "શાળા વહીવટી અને શૈક્ષણિક દફતર નોંધણી પૂર્ણ થાય છે",
            teachingAid: "હાજરી રજિસ્ટર, નોંધ પોથી",
            homework: "",
            teachingTime: "૩૫ મિનિટ"
          });
        } else if (schedulePeriod.type === "other") {
          rows.push({
            periodNo,
            standard: "",
            subject: schedulePeriod.value || "સહ-અભ્યાસિક પ્રવૃત્તિ",
            chapter: "પ્રવૃત્તિ / પ્રયોગશાળા",
            topic: schedulePeriod.value || "વિજ્ઞાન લેબ પ્રયોગ નિદર્શન / રમત-ગમત / બાલસભા",
            learningOutcome: "વિદ્યાર્થીઓનો પ્રાયોગિક અને સર્વાંગી વિકાસ થાય છે",
            teachingAid: "પ્રયોગશાળા સાધનો, રમત સાધનો",
            homework: "",
            teachingTime: "૩૫ મિનિટ"
          });
        } else {
          // Meaningful educational session instead of blank
          rows.push({
            periodNo,
            standard: "",
            subject: "વિદ્યાર્થી માર્ગદર્શન",
            chapter: "શૈક્ષણિક સમીક્ષા",
            topic: "સ્વાધ્યાય ચકાસણી / ઉપચારાત્મક માર્ગદર્શન તાસ",
            learningOutcome: "વિદ્યાર્થીઓની વ્યક્તિગત મુશ્કેલીઓ જાણી નિવારણ કરવામાં આવે છે",
            teachingAid: "સ્વાધ્યાય પોથી",
            homework: "",
            teachingTime: "૩૫ મિનિટ"
          });
        }
      }

      generatedResults.push({
        date: dateStr,
        meta,
        rows
      });
    }

    setGenProgress(100);
    setGenMessage("સંપૂર્ણ આયોજન સફળતાપૂર્વક તૈયાર થઈ ગયું છે!");

    // Save to separate bulk storage (DO NOT pollute master diary)
    try {
      localStorage.setItem("lp_bulk_generated_plans", JSON.stringify(generatedResults));
    } catch {
      // ignore storage quota errors
    }
    setGeneratedPlans(generatedResults);
    setSelectedPlanIndex(0);

    await new Promise(r => setTimeout(r, 400));
    setGenerating(false);
    setViewState("hub");
    setFeedbackMsg({
      type: "success",
      text: mergedPeriodsCount > 0
        ? `અભિનંદન! કુલ ${generatedResults.length} દિવસોનું આયોજન તૈયાર થયું છે. રજાઓને કારણે ${mergedPeriodsCount} તાસમાં બાકીના ટોપિક્સ આપમેળે સંયુક્ત (Merge) કરીને ૧૦૦% અભ્યાસક્રમ સમયસર પૂર્ણ કરાયો છે! 🚀`
        : `અભિનંદન! કુલ ${generatedResults.length} દિવસોનું ૧૦૦% વિષયવાર માસવાર આયોજન સફળતાપૂર્વક જનરેટ થઈ ગયું છે. તમે અહીં દરેક દિવસનું આયોજન જોઈ, સુધારી અને સંયુક્ત PDF ડાઉનલોડ કરી શકો છો! 🚀`
    });
  };

  // Filtered plans in Hub Viewer
  const filteredHubPlans = useMemo(() => {
    const q = hubSearchTerm.trim();
    return generatedPlans.filter((plan) => {
      if (!plan || typeof plan !== "object") return false;
      const safeDate = asStr(plan.date);
      const safeDay = asStr(plan.meta?.dayOfWeek);
      const safeRows = Array.isArray(plan.rows) ? plan.rows : [];
      const matchSearch = !q || 
        safeDate.includes(q) || 
        safeDay.includes(q) ||
        safeRows.some(r => !!r && (asStr(r.subject).includes(q) || asStr(r.topic).includes(q)));

      const matchMonth = hubMonthFilter === "all" || safeDate.startsWith(hubMonthFilter);

      return matchSearch && matchMonth;
    });
  }, [generatedPlans, hubSearchTerm, hubMonthFilter]);

  const activeHubPlan = generatedPlans[selectedPlanIndex] || generatedPlans[0];

  // Inline update for active plan in Hub
  const updateActivePlanRow = (rowIdx: number, field: keyof LessonPlanRow, val: string) => {
    if (!activeHubPlan) return;
    setGeneratedPlans(prev => {
      const copy = [...prev];
      const existing = copy[selectedPlanIndex];
      if (!existing) return prev;
      const targetPlan = { ...existing };
      const targetRows = Array.isArray(targetPlan.rows) ? [...targetPlan.rows] : [];
      if (!targetRows[rowIdx]) return prev;
      targetRows[rowIdx] = { ...targetRows[rowIdx], [field]: val };
      targetPlan.rows = targetRows;
      copy[selectedPlanIndex] = targetPlan;
      try {
        localStorage.setItem("lp_bulk_generated_plans", JSON.stringify(copy));
      } catch {
        // ignore storage quota errors
      }
      return copy;
    });
  };

  // Batch Export PDF
  const handleDownloadHubPdf = async () => {
    if (generatedPlans.length === 0) return;
    setIsExportingPdf(true);
    setPdfProgress(10);
    try {
      const title = `માસવાર અને વાર્ષિક આયોજન પત્રક (${startDate} થી ${endDate})`;
      const content = generateHtmlVectorContent(generatedPlans, title);
      const filename = `Monthly_Lesson_Plan_${startDate}_to_${endDate}.pdf`;
      await convertHtmlToPdfDirectly(content, filename, (pct) => setPdfProgress(pct));
      setFeedbackMsg({
        type: "success",
        text: `અભિનંદન! પસંદ કરેલ ગાળાના ${generatedPlans.length} દિવસોની સંયુક્ત A4 PDF સફળતાપૂર્વક ડાઉનલોડ થઈ ગઈ છે! 📥`
      });
    } catch (e) {
      console.error(e);
      setFeedbackMsg({
        type: "error",
        text: "પીડીએફ બનાવવામાં સમસ્યા આવી. કૃપા કરીને ફરી પ્રયત્ન કરો."
      });
    } finally {
      setIsExportingPdf(false);
      setPdfProgress(0);
    }
  };

  // Batch Export CSV
  const handleDownloadHubCsv = () => {
    if (generatedPlans.length === 0) return;
    const filename = `Monthly_Lesson_Plan_${startDate}_to_${endDate}.csv`;
    exportPlansToCsv(generatedPlans, filename);
    setFeedbackMsg({
      type: "success",
      text: "Excel / CSV ફાઈલ સફળતાપૂર્વક ડાઉનલોડ થઈ ગઈ છે! 📊"
    });
  };

  // Optional Sync to Master Diary
  const handleSyncToMaster = () => {
    if (onPlansGenerated && generatedPlans.length > 0) {
      onPlansGenerated(generatedPlans);
      setShowSyncConfirm(false);
      setFeedbackMsg({
        type: "success",
        text: `સફળતા! ${generatedPlans.length} દિવસોનું આયોજન તમારી મુખ્ય દૈનિક ડાયરી હિસ્ટ્રીમાં સેવ કરવામાં આવ્યું છે.`
      });
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/80 backdrop-blur-md overflow-y-auto no-print">
      <motion.div 
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.96 }}
        className="bg-white w-full max-w-7xl max-h-[96vh] rounded-3xl shadow-2xl border border-slate-200/80 flex flex-col overflow-hidden text-slate-900 my-auto"
      >
        {/* =========================================================================
            TOP MODAL HEADER & NAVIGATION
           ========================================================================= */}
        <div className="bg-gradient-to-r from-indigo-950 via-slate-900 to-indigo-900 text-white p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4 border-b border-indigo-800/40">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-amber-400 shadow-inner">
              <CalendarRange className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-amber-400 bg-amber-500/10 px-2.5 py-0.5 rounded-full border border-amber-400/30">
                  GSEB ૨૦૨૬-૨૭ સત્તાવાર
                </span>
                <span className="text-[11px] text-indigo-200 font-semibold hidden sm:inline">
                  ધોરણ ૯ અને ૧૦ ગણિત-વિજ્ઞાન
                </span>
              </div>
              <h2 className="text-lg sm:text-xl font-black font-display tracking-tight text-white flex items-center gap-2">
                માસવાર & વાર્ષિક આયોજન કેન્દ્ર
              </h2>
            </div>
          </div>

          {/* Top Switcher (Config vs Hub) */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => setViewState("config")}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer ${
                viewState === "config" 
                  ? "bg-amber-400 text-slate-950 shadow-md" 
                  : "bg-white/10 hover:bg-white/20 text-indigo-100"
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              આયોજન સેટિંગ્સ & જનરેટર
            </button>

            {generatedPlans.length > 0 && (
              <button
                onClick={() => setViewState("hub")}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer ${
                  viewState === "hub" 
                    ? "bg-amber-400 text-slate-950 shadow-md" 
                    : "bg-white/10 hover:bg-white/20 text-indigo-100"
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                જનરેટેડ આયોજન જુઓ ({generatedPlans.length})
              </button>
            )}

            <button
              onClick={onClose}
              className="p-2 text-slate-300 hover:text-white hover:bg-white/10 rounded-xl transition cursor-pointer ml-1"
              title="બંધ કરો"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Feedback Banner */}
        {feedbackMsg && (
          <div className={`px-4 py-2.5 text-xs font-bold flex items-center justify-between border-b ${
            feedbackMsg.type === "success" ? "bg-emerald-50 text-emerald-900 border-emerald-200" :
            feedbackMsg.type === "error" ? "bg-rose-50 text-rose-900 border-rose-200" :
            "bg-blue-50 text-blue-900 border-blue-200"
          }`}>
            <span className="flex items-center gap-2">
              {feedbackMsg.type === "success" && <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />}
              {feedbackMsg.type === "error" && <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />}
              {feedbackMsg.type === "info" && <Info className="w-4 h-4 text-blue-600 shrink-0" />}
              {feedbackMsg.text}
            </span>
            <button onClick={() => setFeedbackMsg(null)} className="text-[11px] underline opacity-70 hover:opacity-100">
              બંધ કરો
            </button>
          </div>
        )}

        {/* =========================================================================
            VIEW 1: CONFIGURATION & GENERATOR VIEW
           ========================================================================= */}
        {viewState === "config" && (
          <div className="flex-1 flex flex-col overflow-hidden">
            {/* Sub-Tabs */}
            <div className="bg-slate-100 border-b border-slate-200 px-4 pt-3 flex items-center gap-2 overflow-x-auto">
              <button
                onClick={() => setActiveConfigTab("scope")}
                className={`px-4 py-2 text-xs font-extrabold rounded-t-xl transition-all flex items-center gap-2 cursor-pointer border-t border-x ${
                  activeConfigTab === "scope" 
                    ? "bg-white text-indigo-950 border-slate-200 shadow-sm" 
                    : "text-slate-600 hover:text-slate-900 border-transparent"
                }`}
              >
                <CalendarDays className="w-4 h-4 text-indigo-600" />
                ૧. સમયગાળો & માસ સિલેક્શન
              </button>

              <button
                onClick={() => setActiveConfigTab("timetable")}
                className={`px-4 py-2 text-xs font-extrabold rounded-t-xl transition-all flex items-center gap-2 cursor-pointer border-t border-x ${
                  activeConfigTab === "timetable" 
                    ? "bg-white text-indigo-950 border-slate-200 shadow-sm" 
                    : "text-slate-600 hover:text-slate-900 border-transparent"
                }`}
              >
                <Clock className="w-4 h-4 text-amber-600" />
                ૨. સાપ્તાહિક તાસ ગોઠવણી (લખાપર શિડ્યુલ)
              </button>

              <button
                onClick={() => setActiveConfigTab("leaves")}
                className={`px-4 py-2 text-xs font-extrabold rounded-t-xl transition-all flex items-center gap-2 cursor-pointer border-t border-x ${
                  activeConfigTab === "leaves" 
                    ? "bg-white text-indigo-950 border-slate-200 shadow-sm" 
                    : "text-slate-600 hover:text-slate-900 border-transparent"
                }`}
              >
                <CalendarCheck className="w-4 h-4 text-emerald-600" />
                ૩. રજાઓ & શિક્ષક C.L. ({selectedHolidays.length} રજાઓ, {teacherLeaves.length} C.L.)
              </button>

              <button
                onClick={() => setActiveConfigTab("roadmap")}
                className={`px-4 py-2 text-xs font-extrabold rounded-t-xl transition-all flex items-center gap-2 cursor-pointer border-t border-x ${
                  activeConfigTab === "roadmap" 
                    ? "bg-white text-indigo-950 border-slate-200 shadow-sm" 
                    : "text-slate-600 hover:text-slate-900 border-transparent"
                }`}
              >
                <BookOpen className="w-4 h-4 text-purple-600" />
                ૪. સત્તાવાર માસવાર સિલેબસ ચાર્ટ
              </button>
            </div>

            {/* Config Content Area */}
            <div className="flex-1 p-4 sm:p-6 overflow-y-auto bg-slate-50/50">
              {/* TAB 1: SCOPE SELECTION */}
              {activeConfigTab === "scope" && (
                <div className="max-w-4xl mx-auto space-y-6">
                  {/* Scope Selector Card */}
                  <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                    <h3 className="text-sm font-black uppercase tracking-wider text-indigo-950 mb-3 flex items-center gap-2">
                      <Layers className="w-4 h-4 text-indigo-600" />
                      આયોજનનો વ્યાપ પસંદ કરો:
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <button
                        onClick={() => handleScopeChange("month")}
                        className={`p-4 rounded-xl border-2 text-left transition-all cursor-pointer ${
                          planScope === "month" 
                            ? "border-indigo-600 bg-indigo-50/60 shadow-md ring-2 ring-indigo-200" 
                            : "border-slate-200 bg-white hover:border-slate-300"
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-extrabold text-sm text-indigo-950">માસવાર આયોજન (૧ મહિનો)</span>
                          <span className={`w-3 h-3 rounded-full ${planScope === "month" ? "bg-indigo-600" : "bg-slate-300"}`} />
                        </div>
                        <p className="text-xs text-slate-500">નિયત માસના તમામ કાર્યકારી દિવસોનું ૧-ક્લિક આયોજન</p>
                      </button>

                      <button
                        onClick={() => handleScopeChange("year")}
                        className={`p-4 rounded-xl border-2 text-left transition-all cursor-pointer ${
                          planScope === "year" 
                            ? "border-amber-500 bg-amber-50/60 shadow-md ring-2 ring-amber-200" 
                            : "border-slate-200 bg-white hover:border-slate-300"
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-extrabold text-sm text-amber-950">આખું વર્ષ ૨૦૨૬-૨૭ (સંપૂર્ણ સત્ર)</span>
                          <span className={`w-3 h-3 rounded-full ${planScope === "year" ? "bg-amber-500" : "bg-slate-300"}`} />
                        </div>
                        <p className="text-xs text-slate-500">જૂન ૨૦૨૬ થી એપ્રિલ ૨૦૨૭ સુધીના તમામ મહિનાઓનું વાર્ષિક આયોજન</p>
                      </button>

                      <button
                        onClick={() => handleScopeChange("custom")}
                        className={`p-4 rounded-xl border-2 text-left transition-all cursor-pointer ${
                          planScope === "custom" 
                            ? "border-purple-600 bg-purple-50/60 shadow-md ring-2 ring-purple-200" 
                            : "border-slate-200 bg-white hover:border-slate-300"
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-extrabold text-sm text-purple-950">કસ્ટમ તારીખ ગાળો</span>
                          <span className={`w-3 h-3 rounded-full ${planScope === "custom" ? "bg-purple-600" : "bg-slate-300"}`} />
                        </div>
                        <p className="text-xs text-slate-500">તમારી મનપસંદ શરૂઆત અને અંતિમ તારીખ વચ્ચે</p>
                      </button>
                    </div>
                  </div>

                  {/* Month Selection Pill Grid */}
                  {planScope === "month" && (
                    <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                      <label className="block text-xs font-black uppercase tracking-wider text-slate-700 mb-3">
                        કયા મહિનાનું આયોજન બનાવવું છે તે મહિનો સિલેક્ટ કરો:
                      </label>
                      <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2.5">
                        {MONTHLY_SYLLABUS_2026_27.map(m => {
                          const isSelected = m.monthId === selectedMonthId;
                          return (
                            <button
                              key={m.monthId}
                              onClick={() => handleMonthChange(m.monthId)}
                              className={`p-3 rounded-xl border text-center transition-all cursor-pointer ${
                                isSelected 
                                  ? "bg-indigo-600 text-white font-extrabold shadow-md border-indigo-600 scale-[1.02]" 
                                  : "bg-slate-50 hover:bg-slate-100 text-slate-700 font-bold border-slate-200"
                              }`}
                            >
                              <div className="text-sm">{m.monthNameShort}</div>
                              <div className={`text-[10px] mt-0.5 ${isSelected ? "text-indigo-200" : "text-slate-400"}`}>
                                {m.year} • {m.workingDays} દિવસ
                              </div>
                            </button>
                          );
                        })}
                      </div>

                      {/* Selected Month Syllabus Preview Banner */}
                      <div className="mt-4 p-4 rounded-xl bg-indigo-50/70 border border-indigo-100">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <span className="text-xs font-extrabold text-indigo-900">
                              📌 {currentMonthEntry.monthNameGuj} - નિયત અભ્યાસક્રમ વિતરણ:
                            </span>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2 text-xs">
                              <div className="bg-white p-2.5 rounded-lg border border-indigo-100">
                                <span className="font-extrabold text-indigo-900 block mb-0.5">ધોરણ ૧૦ (ગણિત & વિજ્ઞાન):</span>
                                <span className="text-slate-600 block">ગણિત: {currentMonthEntry.std10.maths.description}</span>
                                <span className="text-slate-600 block">વિજ્ઞાન: {currentMonthEntry.std10.science.description}</span>
                              </div>
                              <div className="bg-white p-2.5 rounded-lg border border-indigo-100">
                                <span className="font-extrabold text-indigo-900 block mb-0.5">ધોરણ ૯ (ગણિત & વિજ્ઞાન):</span>
                                <span className="text-slate-600 block">ગણિત: {currentMonthEntry.std9.maths.description}</span>
                                <span className="text-slate-600 block">વિજ્ઞાન: {currentMonthEntry.std9.science.description}</span>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Custom Date Inputs */}
                  {planScope === "custom" && (
                    <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-600 uppercase mb-1.5">શરૂઆત તારીખ</label>
                        <input
                          type="date"
                          value={startDate}
                          onChange={(e) => setStartDate(e.target.value)}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-sm font-bold text-indigo-950 focus:border-indigo-500"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-600 uppercase mb-1.5">અંતિમ તારીખ</label>
                        <input
                          type="date"
                          value={endDate}
                          onChange={(e) => setEndDate(e.target.value)}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-sm font-bold text-indigo-950 focus:border-indigo-500"
                        />
                      </div>
                    </div>
                  )}

                  {/* Summary Metric Stats Card */}
                  <div className="bg-gradient-to-r from-slate-900 to-indigo-950 text-white p-5 rounded-2xl shadow-md border border-indigo-900 flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <span className="text-xs uppercase tracking-wider text-amber-400 font-extrabold">ગણતરી સારાંશ</span>
                      <div className="text-xl font-black mt-0.5">
                        કુલ {rangeStats.totalDays} દિવસોમાંથી {rangeStats.activeTeachingDays} કાર્યકારી શૈક્ષણિક દિવસો
                      </div>
                      <p className="text-xs text-indigo-200 mt-1">
                        રવિવાર: {rangeStats.sundays} • જાહેર રજાઓ: {rangeStats.holidays} • શિક્ષક C.L.: {rangeStats.teacherCLs}
                      </p>
                    </div>

                    <button
                      onClick={executeMonthlyGeneration}
                      disabled={generating || rangeStats.activeTeachingDays === 0}
                      className="px-6 py-3.5 bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 font-black rounded-xl shadow-lg border border-amber-300 transition duration-150 flex items-center gap-2 text-sm cursor-pointer disabled:opacity-50"
                    >
                      <Play className="w-4 h-4 fill-current" />
                      આયોજન જનરેટ કરો 🚀
                    </button>
                  </div>
                </div>
              )}

              {/* TAB 2: TIMETABLE SCHEDULE SETUP */}
              {activeConfigTab === "timetable" && (
                <div className="max-w-6xl mx-auto space-y-4">
                  <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="text-base font-black text-indigo-950 flex items-center gap-2">
                        <Clock className="w-5 h-5 text-indigo-600" />
                        સાપ્તાહિક માસ્ટર ટાઇમ ટેબલ (સોમ થી શનિ - ૮ તાસ)
                      </h3>
                      <p className="text-xs text-slate-500 mt-1">
                        જનરેશન વખતે આ ટાઇમ ટેબલ મુજબ ધોરણ ૯ અને ૧૦ ગણિત-વિજ્ઞાનના પાઠો આપોઆપ ગોઠવાશે.
                      </p>
                    </div>

                    <button
                      onClick={applyLakhaparPreset}
                      className="px-4 py-2.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-900 font-extrabold rounded-xl border border-indigo-200 text-xs transition flex items-center gap-2 shadow-sm cursor-pointer"
                    >
                      <School className="w-4 h-4 text-indigo-600" />
                      🏫 લખાપર માધ્યમિક શાળા શિડ્યુલ લાગુ કરો
                    </button>
                  </div>

                  {/* 6-Day Timetable Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {GUJARATI_DAYS_LIST.map((dayName) => {
                      const periods = activeTimetable[dayName] || [];
                      return (
                        <div key={dayName} className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
                          <div className="bg-indigo-900 text-white px-4 py-2.5 font-extrabold text-xs flex items-center justify-between">
                            <span>📅 {dayName}</span>
                            <span className="text-[10px] text-indigo-200 font-normal">૮ તાસ</span>
                          </div>
                          <div className="p-3 space-y-2 flex-1">
                            {Array.from({ length: 8 }).map((_, pIdx) => {
                              const period = periods[pIdx] || { type: "free", value: "", standard: "9" };
                              return (
                                <div key={pIdx} className="flex items-center gap-2 text-xs bg-slate-50 p-2 rounded-lg border border-slate-150">
                                  <span className="w-5 h-5 rounded-full bg-indigo-100 text-indigo-900 font-black flex items-center justify-center shrink-0 text-[11px]">
                                    {pIdx + 1}
                                  </span>

                                  {/* Type selector */}
                                  <select
                                    value={period.type}
                                    onChange={(e) => updateTimetablePeriod(dayName, pIdx, { type: e.target.value as any })}
                                    className="bg-white border border-slate-200 rounded px-1.5 py-1 text-xs font-bold text-slate-800 focus:border-indigo-500"
                                  >
                                    <option value="subject">વિષય</option>
                                    <option value="office">વહીવટી</option>
                                    <option value="other">પ્રવૃત્તિ/લેબ</option>
                                    <option value="free">ખાલી તાસ</option>
                                  </select>

                                  {/* Standard Selector */}
                                  {period.type === "subject" && (
                                    <select
                                      value={period.standard || "9"}
                                      onChange={(e) => updateTimetablePeriod(dayName, pIdx, { standard: e.target.value })}
                                      className="bg-white border border-slate-200 rounded px-1.5 py-1 text-xs font-bold text-indigo-700"
                                    >
                                      <option value="9">ધોરણ ૯</option>
                                      <option value="10">ધોરણ ૧૦</option>
                                    </select>
                                  )}

                                  {/* Subject / Value Selector */}
                                  {period.type === "subject" ? (
                                    <select
                                      value={period.value || "ગણિત"}
                                      onChange={(e) => updateTimetablePeriod(dayName, pIdx, { value: e.target.value })}
                                      className="flex-1 bg-white border border-slate-200 rounded px-2 py-1 text-xs font-bold text-slate-900"
                                    >
                                      <option value="ગણિત">ગણિત</option>
                                      <option value="વિજ્ઞાન">વિજ્ઞાન</option>
                                      <option value="સામાજિક વિજ્ઞાન">સામાજિક વિજ્ઞાન</option>
                                      <option value="ગુજરાતી">ગુજરાતી</option>
                                      <option value="English (S.L.)">English (S.L.)</option>
                                      <option value="હિન્દી">હિન્દી</option>
                                      <option value="સંસ્કૃત">સંસ્કૃત</option>
                                    </select>
                                  ) : (
                                    <input
                                      type="text"
                                      value={period.value || ""}
                                      placeholder={period.type === "office" ? "કચેરી કામ" : period.type === "other" ? "પ્રવૃત્તિ / P.T." : "ખાલી"}
                                      onChange={(e) => updateTimetablePeriod(dayName, pIdx, { value: e.target.value })}
                                      className="flex-1 bg-white border border-slate-200 rounded px-2 py-1 text-xs text-slate-700"
                                    />
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* TAB 3: HOLIDAYS & TEACHER LEAVES */}
              {activeConfigTab === "leaves" && (
                <div className="max-w-5xl mx-auto space-y-6">
                  {/* Leave Handling Mode Bar */}
                  <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <h4 className="text-sm font-extrabold text-indigo-950">રજાઓના દિવસોનું આયોજન પત્રકમાં હેન્ડલિંગ:</h4>
                      <p className="text-xs text-slate-500 mt-0.5">રજાના દિવસે શિક્ષણ મુદ્દાઓ સ્કીપ કરવા કે પત્રકમાં રજા નોંધ દર્શાવવી?</p>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setLeaveHandling("leaveSheet")}
                        className={`px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                          leaveHandling === "leaveSheet"
                            ? "bg-indigo-600 text-white shadow-sm"
                            : "bg-slate-100 hover:bg-slate-200 text-slate-700"
                        }`}
                      >
                        ✅ રજા નોંધ દર્શાવો (Leave Entry)
                      </button>
                      <button
                        onClick={() => setLeaveHandling("skipDate")}
                        className={`px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                          leaveHandling === "skipDate"
                            ? "bg-indigo-600 text-white shadow-sm"
                            : "bg-slate-100 hover:bg-slate-200 text-slate-700"
                        }`}
                      >
                        ⏭️ તારીખ સ્કીપ કરો (Skip Entire Day)
                      </button>
                    </div>
                  </div>

                  {/* Auto Catch-Up / Course Completion Mode */}
                  <div className="bg-gradient-to-r from-emerald-50 to-teal-50 p-4 sm:p-5 rounded-2xl border border-emerald-200 shadow-sm flex flex-wrap items-center justify-between gap-4">
                    <div className="max-w-2xl">
                      <h4 className="text-sm font-black text-emerald-950 flex items-center gap-2">
                        🎯 સ્માર્ટ કોર્સ પૂર્ણાહુતિ (Auto Catch-Up &amp; Merge)
                      </h4>
                      <p className="text-xs text-emerald-900/80 mt-1 leading-relaxed">
                        રજા રાખ્યા પછી બાકીના દિવસો ઓછા હોય તો બાકીના ટોપિક્સ આપમેળે છેલ્લા તાસોમાં સંયુક્ત (Merge) થઈ જશે — જેથી કોઈપણ ટોપિક છૂટી ન જાય અને ૧૦૦% કોર્સ સમયસર પૂરો થાય.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => setAutoCatchUp(prev => !prev)}
                      className={`px-4 py-2.5 rounded-xl text-xs font-black transition cursor-pointer border shrink-0 ${
                        autoCatchUp
                          ? "bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-700 shadow-sm"
                          : "bg-white hover:bg-slate-50 text-slate-700 border-slate-300"
                      }`}
                    >
                      {autoCatchUp ? "✅ ચાલુ છે (Recommended)" : "⚪ બંધ છે"}
                    </button>
                  </div>

                  {/* Add Teacher CL Form */}
                  <div className="bg-gradient-to-r from-amber-50 to-orange-50 p-5 rounded-2xl border border-amber-200 shadow-sm">
                    <h4 className="text-sm font-black text-amber-950 mb-3 flex items-center gap-2">
                      <Plus className="w-4 h-4 text-amber-700" />
                      શિક્ષક C.L. (કેઝ્યુઅલ રજા / મેડિકલ રજા) ઉમેરો:
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                      <div>
                        <label className="block text-[11px] font-bold text-amber-900 uppercase mb-1">રજાની તારીખ</label>
                        <input
                          type="date"
                          value={newLeaveDate}
                          onChange={(e) => setNewLeaveDate(e.target.value)}
                          className="w-full bg-white border border-amber-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-900"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-amber-900 uppercase mb-1">રજાનો પ્રકાર</label>
                        <select
                          value={newLeaveType}
                          onChange={(e) => setNewLeaveType(e.target.value as any)}
                          className="w-full bg-white border border-amber-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-900"
                        >
                          <option value="Training">🎓 તાલીમ (Training)</option>
                          <option value="CL">C.L. (કેઝ્યુઅલ રજા)</option>
                          <option value="Medical">મેડિકલ રજા</option>
                          <option value="Duty">ઓન ડ્યુટી રજા (O.D.)</option>
                          <option value="Special">વિશેષ રજા</option>
                          <option value="Other">અન્ય રજા</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-amber-900 uppercase mb-1">કારણ (Reason)</label>
                        <input
                          type="text"
                          placeholder="દા.ત. સામાજિક પ્રસંગ / અંગત કામ"
                          value={newLeaveReason}
                          onChange={(e) => setNewLeaveReason(e.target.value)}
                          className="w-full bg-white border border-amber-200 rounded-xl px-3 py-2 text-xs text-slate-900"
                        />
                      </div>
                      <div className="flex items-end">
                        <button
                          onClick={handleAddLeave}
                          className="w-full py-2 bg-amber-600 hover:bg-amber-700 text-white font-black rounded-xl text-xs shadow-md transition cursor-pointer flex items-center justify-center gap-1.5"
                        >
                          <Plus className="w-4 h-4" />
                          C.L. સેવ કરો
                        </button>
                      </div>
                    </div>

                    {/* Teacher Leaves List */}
                    {teacherLeaves.length > 0 && (
                      <div className="mt-4 pt-3 border-t border-amber-200/60">
                        <span className="text-xs font-bold text-amber-900 block mb-2">નોંધાયેલી શિક્ષક રજાઓ ({teacherLeaves.length}):</span>
                        <div className="flex flex-wrap gap-2">
                          {teacherLeaves.map(l => (
                            <div key={l.date} className="bg-white px-3 py-1.5 rounded-xl border border-amber-300 text-xs flex items-center gap-2 shadow-sm">
                              <span className="font-bold text-slate-800">{formatDateGujarati(l.date)}</span>
                              <span className="text-amber-800 font-extrabold bg-amber-100 px-1.5 py-0.5 rounded text-[10px]">
                                {LEAVE_TYPE_LABELS[l.leaveType] || "CL"}
                              </span>
                              {l.reason && <span className="text-slate-500 text-[11px] truncate max-w-[120px]">({l.reason})</span>}
                              <button onClick={() => handleRemoveLeave(l.date)} className="text-rose-600 hover:text-rose-800 font-bold ml-1 cursor-pointer">
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Gazetted Holidays List with Checkboxes */}
                  <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                    <div className="flex items-center justify-between mb-3">
                      <h4 className="text-sm font-black text-indigo-950 flex items-center gap-2">
                        <CalendarCheck className="w-4 h-4 text-emerald-600" />
                        GSEB જાહેર રજાઓ & વેકેશન ({selectedHolidays.length} પસંદ કરેલ):
                      </h4>
                      <div className="flex items-center gap-2 text-xs">
                        <button
                          onClick={() => setSelectedHolidays(DEFAULT_GAZETTED_HOLIDAYS_2026_27.map(h => h.date))}
                          className="text-indigo-600 font-bold hover:underline"
                        >
                          બધી સિલેક્ટ કરો
                        </button>
                        <span>•</span>
                        <button
                          onClick={() => setSelectedHolidays([])}
                          className="text-rose-600 font-bold hover:underline"
                        >
                          બધી અનચેક કરો
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5 max-h-80 overflow-y-auto pr-1">
                      {DEFAULT_GAZETTED_HOLIDAYS_2026_27.map(h => {
                        const isChecked = selectedHolidays.includes(h.date);
                        return (
                          <div
                            key={h.date}
                            onClick={() => toggleHoliday(h.date)}
                            className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 cursor-pointer transition select-none ${
                              isChecked 
                                ? "bg-indigo-50/80 border-indigo-200 text-indigo-950" 
                                : "bg-slate-50 border-slate-200 text-slate-500 opacity-60"
                            }`}
                          >
                            <div>
                              <div className="font-bold text-xs">{h.name}</div>
                              <div className="text-[10px] text-slate-500 mt-0.5">{formatDateGujarati(h.date)}</div>
                            </div>
                            <div className={`w-5 h-5 rounded-lg flex items-center justify-center shrink-0 ${
                              isChecked ? "bg-indigo-600 text-white" : "border border-slate-300"
                            }`}>
                              {isChecked && <Check className="w-3.5 h-3.5" />}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 4: OFFICIAL SYLLABUS ROADMAP */}
              {activeConfigTab === "roadmap" && (
                <div className="max-w-5xl mx-auto space-y-4">
                  <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                    <h3 className="text-sm font-black text-indigo-950 uppercase tracking-wider mb-3">
                      સત્તાવાર શૈક્ષણિક કેલેન્ડર ૨૦૨૬-૨૭: માસવાર અભ્યાસક્રમ વિતરણ (ધોરણ ૯ અને ૧૦)
                    </h3>
                    <div className="space-y-3">
                      {MONTHLY_SYLLABUS_2026_27.map((m) => (
                        <div key={m.monthId} className="border border-slate-200 rounded-xl overflow-hidden">
                          <div className="bg-slate-100 px-4 py-2 font-black text-xs text-indigo-950 flex items-center justify-between">
                            <span>📅 {m.monthNameGuj} ({m.workingDays} કાર્યકારી દિવસો)</span>
                            {m.examNote && <span className="text-[10px] bg-rose-100 text-rose-800 font-bold px-2 py-0.5 rounded-full">{m.examNote}</span>}
                          </div>
                          <div className="p-3 grid grid-cols-1 md:grid-cols-2 gap-3 text-xs bg-white">
                            <div className="bg-indigo-50/50 p-2.5 rounded-lg border border-indigo-100">
                              <span className="font-extrabold text-indigo-900 block mb-1">ધોરણ ૧૦ (Std 10):</span>
                              <div className="text-slate-700"><strong>ગણિત:</strong> {m.std10.maths.description}</div>
                              <div className="text-slate-700 mt-1"><strong>વિજ્ઞાન:</strong> {m.std10.science.description}</div>
                            </div>
                            <div className="bg-emerald-50/50 p-2.5 rounded-lg border border-emerald-100">
                              <span className="font-extrabold text-emerald-900 block mb-1">ધોરણ ૯ (Std 9):</span>
                              <div className="text-slate-700"><strong>ગણિત:</strong> {m.std9.maths.description}</div>
                              <div className="text-slate-700 mt-1"><strong>વિજ્ઞાન:</strong> {m.std9.science.description}</div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Generation Progress Overlay */}
            {generating && (
              <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
                <div className="bg-white p-8 rounded-3xl shadow-2xl max-w-md w-full text-center space-y-4">
                  <div className="w-16 h-16 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center mx-auto animate-bounce">
                    <Sparkles className="w-8 h-8 fill-current" />
                  </div>
                  <h3 className="text-lg font-black text-slate-900">માસવાર આયોજન તૈયાર થઈ રહ્યું છે...</h3>
                  <p className="text-xs text-slate-500">{genMessage}</p>
                  <div className="w-full bg-slate-100 rounded-full h-3 overflow-hidden border border-slate-200">
                    <div 
                      className="bg-gradient-to-r from-amber-500 to-indigo-600 h-full rounded-full transition-all duration-200"
                      style={{ width: `${genProgress}%` }}
                    />
                  </div>
                  <span className="text-xs font-black text-indigo-900">{genProgress}% પૂર્ણ</span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* =========================================================================
            VIEW 2: DEDICATED GENERATED PLANS HUB & VIEWER (SEPARATE FROM MASTER DIARY)
           ========================================================================= */}
        {viewState === "hub" && (
          <div className="flex-1 flex flex-col md:flex-row overflow-hidden bg-slate-100">
            {/* Left Sidebar: Date Selector List */}
            <div className="w-full md:w-80 lg:w-96 bg-white border-r border-slate-200 flex flex-col h-auto md:h-full">
              {/* Hub Top Search & Filter Bar */}
              <div className="p-3.5 border-b border-slate-200 space-y-2 bg-slate-50/70">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-indigo-950">તૈયાર થયેલા દિવસો ({filteredHubPlans.length})</span>
                  <button
                    onClick={() => setViewState("config")}
                    className="text-[11px] text-indigo-600 font-bold hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <RefreshCw className="w-3 h-3" />
                    ફરીથી જનરેટ કરો
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    placeholder="તારીખ, વાર કે વિષય શોધો..."
                    value={hubSearchTerm}
                    onChange={(e) => setHubSearchTerm(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-800"
                  />
                </div>
              </div>

              {/* Dates List */}
              <div className="flex-1 overflow-y-auto divide-y divide-slate-150 max-h-56 md:max-h-none">
                {filteredHubPlans.map((plan) => {
                  const realIdx = generatedPlans.findIndex(gp => gp.date === plan.date);
                  const isSelected = realIdx === selectedPlanIndex;
                  const ev = resolveSpecialEventForDisplay(plan);
                  const isTrain = isTrainingPlan(plan);

                  return (
                    <div
                      key={plan.date}
                      onClick={() => {
                        if (realIdx >= 0) setSelectedPlanIndex(realIdx);
                        setShowHubTrainingBox(false);
                      }}
                      className={`p-3.5 transition cursor-pointer flex items-center justify-between gap-2 ${
                        isSelected 
                          ? "bg-indigo-600 text-white shadow-sm" 
                          : "hover:bg-slate-50 text-slate-800"
                      }`}
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className={`text-xs font-black ${isSelected ? "text-white" : "text-slate-900"}`}>
                            {formatDateGujarati(plan.date)}
                          </span>
                          <span className={`text-[10px] px-1.5 py-0.5 rounded font-bold ${
                            isSelected ? "bg-white/20 text-white" : "bg-slate-100 text-slate-600"
                          }`}>
                            {plan.meta?.dayOfWeek || ""}
                          </span>
                        </div>
                        <div className={`text-[11px] truncate max-w-[200px] mt-0.5 ${
                          isSelected ? "text-indigo-100" : isTrain ? "text-amber-700 font-bold" : "text-slate-500"
                        }`}>
                          {ev ? `${EVENT_CATEGORY_LABELS[ev.category] || "નોંધ"}: ${ev.title}` : `${(Array.isArray(plan.rows) ? plan.rows : []).filter(r => r && r.subject).length} તાસ આયોજન`}
                        </div>
                      </div>

                      <ChevronRight className={`w-4 h-4 shrink-0 ${isSelected ? "text-white" : "text-slate-300"}`} />
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Right Area: Active Plan Viewer & In-Place Editor */}
            <div className="flex-1 flex flex-col h-full overflow-hidden bg-slate-50">
              {/* Hub Action Bar */}
              <div className="bg-white p-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <div className="text-xs font-extrabold text-slate-800">
                    આયોજન: <span className="text-indigo-600 font-black">{formatDateGujarati(activeHubPlan?.date)}</span> ({activeHubPlan?.meta.dayOfWeek})
                  </div>
                </div>

                {/* Batch Export, Training Shift & Sync Buttons */}
                <div className="flex flex-wrap items-center gap-2">
                  {activeHubPlan && (
                    <button
                      type="button"
                      onClick={() => setShowHubTrainingBox(prev => !prev)}
                      className="px-3.5 py-2 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-400 hover:to-amber-400 text-white font-black rounded-xl text-xs shadow-sm transition flex items-center gap-1.5 cursor-pointer"
                    >
                      <GraduationCap className="w-3.5 h-3.5" />
                      આ દિવસ તાલીમ કરો → આગળ ખસેડો
                    </button>
                  )}

                  <button
                    onClick={handleDownloadHubPdf}
                    disabled={isExportingPdf}
                    className="px-3.5 py-2 bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 font-black rounded-xl text-xs shadow-md border border-amber-300 transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <Download className="w-3.5 h-3.5" />
                    {isExportingPdf ? `PDF તૈયાર થાય છે (${pdfProgress}%)...` : `સંયુક્ત PDF ડાઉનલોડ (${generatedPlans.length} દિવસ)`}
                  </button>

                  <button
                    onClick={handleDownloadHubCsv}
                    className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs shadow-sm transition flex items-center gap-1.5 cursor-pointer"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5" />
                    Excel / CSV
                  </button>

                  <button
                    onClick={() => setShowSyncConfirm(true)}
                    className="px-3.5 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-900 font-bold rounded-xl text-xs border border-indigo-200 transition flex items-center gap-1.5 cursor-pointer"
                    title="મુખ્ય ડાયરી હિસ્ટ્રીમાં ઉમેરવું હોય તો"
                  >
                    <Bookmark className="w-3.5 h-3.5 text-indigo-600" />
                    મુખ્ય ડાયરીમાં સેવ કરો
                  </button>
                </div>
              </div>

              {/* Inline Training Shift panel inside Hub Viewer */}
              {showHubTrainingBox && activeHubPlan && (
                <div className="bg-gradient-to-r from-amber-50 to-orange-50 border-b-2 border-amber-300 p-4 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                  <div className="flex-1">
                    <div className="text-xs font-black text-amber-950 mb-1">
                      🎓 {formatDateGujarati(activeHubPlan.date)} ને તાલીમ (Training) કરો — આ દિવસનું આયોજન આગળના દિવસે ખસી જશે!
                    </div>
                    <input
                      type="text"
                      value={hubTrainingNote}
                      onChange={(e) => setHubTrainingNote(e.target.value)}
                      placeholder="તાલીમનું નામ / સ્થળ લખો (દા.ત. BRC તાલીમ)..."
                      className="w-full bg-white border border-amber-300 rounded-xl px-3 py-2 text-xs font-semibold text-slate-900"
                    />
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        const note = hubTrainingNote.trim() || "Training / તાલીમ";
                        const skipSet = new Set<string>([
                          ...selectedHolidays,
                          ...teacherLeaves.map(l => l.date),
                        ]);
                        const result = markTrainingAndShiftPlans({
                          plans: generatedPlans,
                          targetDate: activeHubPlan.date,
                          targetMeta: activeHubPlan.meta,
                          trainingNote: note,
                          skipDates: skipSet,
                          sortOrder: "asc",
                        });
                        setGeneratedPlans(result.updatedPlans);
                        localStorage.setItem("lp_bulk_generated_plans", JSON.stringify(result.updatedPlans));
                        const updatedLeaves = saveTrainingLeaveRecord(activeHubPlan.date, note);
                        setTeacherLeaves(updatedLeaves);
                        const newIdx = result.updatedPlans.findIndex(p => p.date === activeHubPlan.date);
                        if (newIdx >= 0) setSelectedPlanIndex(newIdx);
                        setHubTrainingNote("");
                        setShowHubTrainingBox(false);
                        setFeedbackMsg({
                          type: "success",
                          text: result.movedToDate
                            ? `✅ ${formatDateGujarati(activeHubPlan.date)} ને 'તાલીમ (Training)' તરીકે નોંધી દીધું છે અને તે દિવસનું આયોજન ${formatDateGujarati(result.movedToDate)} (અને આગળના ${result.shiftedDaysCount} દિવસ) પર સુરક્ષિત ખસેડી દીધું છે!`
                            : `✅ ${formatDateGujarati(activeHubPlan.date)} ને 'તાલીમ (Training)' તરીકે નોંધી દીધું છે!`
                        });
                      }}
                      className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white font-black rounded-xl text-xs shadow transition cursor-pointer"
                    >
                      ✅ સેવ &amp; આગળ ખસેડો
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowHubTrainingBox(false)}
                      className="px-3 py-2 bg-white border border-amber-200 text-amber-900 font-bold rounded-xl text-xs cursor-pointer"
                    >
                      રદ્દ કરો
                    </button>
                  </div>
                </div>
              )}

              {/* Table View of Active Plan */}
              {activeHubPlan && (
                <div className="flex-1 p-4 overflow-y-auto">
                  <div className="bg-white rounded-2xl border border-slate-200 shadow-md p-4 sm:p-6 max-w-5xl mx-auto space-y-4">
                    {/* Header Details */}
                    <div className="border-4 border-indigo-900 rounded-xl p-3 text-center bg-indigo-50/50">
                      <h3 className="text-xl font-black text-indigo-950 font-display">દૈનિક આયોજન પોથી</h3>
                      <div className="text-xs font-bold text-slate-600 mt-1">
                        શાળા: <span className="text-indigo-900">{activeHubPlan.meta?.schoolName || ""}</span> • 
                        શિક્ષક: <span className="text-indigo-900">{activeHubPlan.meta?.teacherName || ""}</span>
                      </div>
                      <div className="text-xs font-extrabold text-amber-700 mt-1">
                        તારીખ: {formatDateGujarati(activeHubPlan.date)} ({activeHubPlan.meta?.dayOfWeek || ""})
                      </div>
                    </div>

                    {/* Compact Previous Skipped Days Note */}
                    {(() => {
                      const activeNotes = sanitizeStringArray(activeHubPlan.previousSkipNotes) || [];
                      if (activeNotes.length === 0) return null;
                      return (
                        <div className="px-3.5 py-2 rounded-xl bg-amber-50 border border-amber-300 border-l-4 border-l-amber-600 text-xs font-extrabold text-amber-950">
                          <span className="text-amber-700 mr-1.5">📌 અગાઉના દિવસની નોંધ:</span>
                          {activeNotes.join("  |  ")}
                        </div>
                      );
                    })()}

                    {/* Special Event Banner OR 8 Periods Table */}
                    {(() => {
                      const activeEv = resolveSpecialEventForDisplay(activeHubPlan);
                      if (!activeEv) return null;
                      return (
                        <div className="rounded-2xl border-4 border-amber-600 bg-amber-50 px-6 py-16 text-center space-y-4">
                          <span className="inline-block bg-amber-600 text-white text-xs sm:text-sm font-black px-5 py-1.5 rounded-full">
                            {EVENT_CATEGORY_LABELS[activeEv.category] || "ખાસ નોંધ"}
                          </span>
                          <div className="text-lg font-extrabold text-slate-800 border-b-2 border-dashed border-amber-500 pb-2 max-w-md mx-auto">
                            {formatEventDateHeader(activeEv)}
                          </div>
                          <div className="text-3xl sm:text-5xl font-black text-amber-950 leading-tight break-words">
                            {activeEv.title}
                          </div>
                          <p className="text-xs sm:text-sm font-bold text-slate-600">
                            {activeEv.endDate && activeEv.endDate !== activeEv.startDate
                              ? "આ દિવસો દરમિયાન નિયમિત શિક્ષણ કાર્ય બંધ / ખાસ આયોજન"
                              : "આ દિવસે નિયમિત શિક્ષણ કાર્ય બંધ / ખાસ આયોજન"}
                          </p>
                        </div>
                      );
                    })()}

                    {!resolveSpecialEventForDisplay(activeHubPlan) && (
                    <div className="overflow-x-auto rounded-xl border border-slate-200">
                      <table className="w-full text-xs text-left border-collapse">
                        <thead>
                          <tr className="bg-indigo-950 text-white font-extrabold uppercase">
                            <th className="p-2.5 text-center border-r border-indigo-800 w-12">તાસ</th>
                            <th className="p-2.5 text-center border-r border-indigo-800 w-28">ધોરણ/વિષય</th>
                            <th className="p-2.5 border-r border-indigo-800 w-44">પ્રકરણ / પાઠ</th>
                            <th className="p-2.5 border-r border-indigo-800">શીખવવાનો મુદ્દો & અધ્યયન નિષ્પત્તિ</th>
                            <th className="p-2.5 border-r border-indigo-800 w-28">સાધન</th>
                            <th className="p-2.5 w-32">ગૃહકાર્ય</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {activeHubPlan.rows.map((row, rIdx) => (
                            <tr key={rIdx} className={rIdx % 2 === 0 ? "bg-white" : "bg-slate-50"}>
                              <td className="p-2 text-center font-black text-indigo-900 bg-indigo-50/60 border-r border-slate-200">
                                {row.periodNo}
                              </td>
                              <td className="p-2 border-r border-slate-200">
                                <div className="space-y-1">
                                  {row.standard && (
                                    <input
                                      type="text"
                                      value={row.standard}
                                      onChange={(e) => updateActivePlanRow(rIdx, "standard", e.target.value)}
                                      className="w-full font-black text-indigo-700 bg-transparent border-b border-transparent focus:border-indigo-400 focus:bg-white text-[11px]"
                                    />
                                  )}
                                  <input
                                    type="text"
                                    value={row.subject}
                                    onChange={(e) => updateActivePlanRow(rIdx, "subject", e.target.value)}
                                    className="w-full font-bold text-slate-900 bg-transparent border-b border-transparent focus:border-indigo-400 focus:bg-white text-xs"
                                  />
                                </div>
                              </td>
                              <td className="p-2 border-r border-slate-200 font-semibold text-slate-800">
                                <textarea
                                  rows={2}
                                  value={row.chapter}
                                  onChange={(e) => updateActivePlanRow(rIdx, "chapter", e.target.value)}
                                  className="w-full bg-transparent border-b border-transparent focus:border-indigo-400 focus:bg-white resize-none text-xs"
                                />
                              </td>
                              <td className="p-2 border-r border-slate-200 space-y-1">
                                <textarea
                                  rows={2}
                                  value={row.topic}
                                  onChange={(e) => updateActivePlanRow(rIdx, "topic", e.target.value)}
                                  className="w-full font-bold text-slate-950 bg-transparent border-b border-transparent focus:border-indigo-400 focus:bg-white resize-none text-xs"
                                />
                                {row.learningOutcome && (
                                  <textarea
                                    rows={2}
                                    value={row.learningOutcome}
                                    onChange={(e) => updateActivePlanRow(rIdx, "learningOutcome", e.target.value)}
                                    className="w-full text-[10px] text-emerald-800 font-medium bg-emerald-50/40 border border-emerald-200 rounded p-1 resize-none"
                                  />
                                )}
                              </td>
                              <td className="p-2 border-r border-slate-200">
                                <input
                                  type="text"
                                  value={row.teachingAid || ""}
                                  onChange={(e) => updateActivePlanRow(rIdx, "teachingAid", e.target.value)}
                                  className="w-full text-xs font-semibold text-amber-800 bg-transparent border-b border-transparent focus:border-indigo-400 focus:bg-white"
                                />
                              </td>
                              <td className="p-2 bg-amber-50/30">
                                <HomeworkCombobox
                                  value={row.homework || ""}
                                  onChange={(val) => updateActivePlanRow(rIdx, "homework", val)}
                                  subject={row.subject}
                                />
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Confirmation Modal to Sync to Master */}
        {showSyncConfirm && (
          <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white p-6 rounded-3xl shadow-2xl max-w-md w-full text-slate-900 space-y-4 border border-slate-200">
              <div className="w-12 h-12 rounded-2xl bg-indigo-100 text-indigo-700 flex items-center justify-center mx-auto">
                <Bookmark className="w-6 h-6" />
              </div>
              <h3 className="text-base font-black text-center text-slate-900">
                મુખ્ય દૈનિક ડાયરી હિસ્ટ્રીમાં સેવ કરવું છે?
              </h3>
              <p className="text-xs text-slate-600 text-center leading-relaxed">
                આ કરવાથી અત્યારે જનરેટ થયેલા તમામ <strong>{generatedPlans.length} દિવસોના આયોજન પત્રકો</strong> તમારી મુખ્ય દૈનિક ડાયરી હિસ્ટ્રીમાં પણ ઉમેરાઈ જશે.
              </p>
              <div className="flex items-center gap-3 pt-2">
                <button
                  onClick={() => setShowSyncConfirm(false)}
                  className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs transition cursor-pointer"
                >
                  રદ્દ કરો
                </button>
                <button
                  onClick={handleSyncToMaster}
                  className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-black rounded-xl text-xs shadow-md transition cursor-pointer"
                >
                  હા, સેવ કરો ✅
                </button>
              </div>
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
};
