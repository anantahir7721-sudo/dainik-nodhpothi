import React, { useMemo, useState } from "react";
import {
  X,
  Sparkles,
  Calendar,
  BookOpen,
  CalendarOff,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  Plus,
  Trash2,
  Info,
  AlertTriangle,
} from "lucide-react";
import {
  DatabaseRow,
  LessonPlanMeta,
  LessonPlanRow,
  SavedLessonPlan,
  SpecialDayEvent,
  SpecialEventType,
  WeeklyTimetable,
} from "../types";
import {
  EVENT_CATEGORY_LABELS,
  buildEmptyRows,
  enumerateDatesInclusive,
  formatFullDate,
  formatShortDate,
  getGujaratiDaySafe,
  groupConsecutiveSkipEntries,
} from "../utils/trainingShift";
import { buildRandomFreePeriodRow } from "../utils/timetableUtils";

interface EasyMonthWizardProps {
  isOpen: boolean;
  onClose: () => void;
  teacherMeta: LessonPlanMeta;
  userSubjects: string[];
  standards: string[];
  lessonDatabase: DatabaseRow[];
  timetable: WeeklyTimetable;
  demoMaxDays?: number;
  onPlansGenerated: (plans: SavedLessonPlan[], summaryMsg: string) => void;
}

type ChapterMode = "skip" | "full" | "first_half" | "second_half" | "custom";

interface ChapterSelection {
  mode: ChapterMode;
  startPct: number;
  endPct: number;
}

interface WizardSkipItem {
  id: string;
  startDate: string;
  endDate: string;
  category: SpecialEventType;
  title: string;
  dedicatedPage: boolean;
}

interface MonthOption {
  value: string; // YYYY-MM
  label: string;
}

const GUJARATI_MONTH_NAMES = [
  "જાન્યુઆરી",
  "ફેબ્રુઆરી",
  "માર્ચ",
  "એપ્રિલ",
  "મે",
  "જૂન",
  "જુલાઈ",
  "ઓગસ્ટ",
  "સપ્ટેમ્બર",
  "ઓક્ટોબર",
  "નવેમ્બર",
  "ડિસેમ્બર",
];

function buildMonthOptions(): MonthOption[] {
  const options: MonthOption[] = [];
  // Academic year 2026-27 (June 2026 to April 2027) + May 2027
  const list = [
    [2026, 5],
    [2026, 6],
    [2026, 7],
    [2026, 8],
    [2026, 9],
    [2026, 10],
    [2026, 11],
    [2027, 0],
    [2027, 1],
    [2027, 2],
    [2027, 3],
    [2027, 4],
  ];
  for (const [year, mIdx] of list) {
    const val = `${year}-${String(mIdx + 1).padStart(2, "0")}`;
    options.push({
      value: val,
      label: `${GUJARATI_MONTH_NAMES[mIdx]} ${year}`,
    });
  }
  return options;
}

const MONTH_OPTIONS = buildMonthOptions();

function getAllDatesOfMonth(ym: string): string[] {
  const [y, m] = ym.split("-").map(Number);
  if (!y || !m) return [];
  const lastDay = new Date(y, m, 0).getDate();
  const out: string[] = [];
  for (let d = 1; d <= lastDay; d++) {
    out.push(`${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`);
  }
  return out;
}

function getSliceForSelection(
  topics: DatabaseRow[],
  sel?: ChapterSelection
): { sliced: DatabaseRow[]; startIdx: number; endIdx: number } {
  const total = topics.length;
  if (!sel || sel.mode === "skip" || total === 0) {
    return { sliced: [], startIdx: 0, endIdx: 0 };
  }
  let sPct = 0;
  let ePct = 100;
  if (sel.mode === "first_half") {
    sPct = 0;
    ePct = 50;
  } else if (sel.mode === "second_half") {
    sPct = 50;
    ePct = 100;
  } else if (sel.mode === "custom") {
    sPct = Math.max(0, Math.min(100, Number(sel.startPct) || 0));
    ePct = Math.max(0, Math.min(100, Number(sel.endPct) || 0));
  }
  if (ePct <= sPct) return { sliced: [], startIdx: 0, endIdx: 0 };

  let startIdx = Math.floor((sPct / 100) * total);
  let endIdx = Math.ceil((ePct / 100) * total);
  if (startIdx >= total) startIdx = Math.max(0, total - 1);
  if (endIdx <= startIdx) endIdx = Math.min(total, startIdx + 1);
  endIdx = Math.min(total, endIdx);
  return { sliced: topics.slice(startIdx, endIdx), startIdx, endIdx };
}

function mergeRows(items: DatabaseRow[], standard: string, subject: string): LessonPlanRow {
  if (items.length === 1) {
    const t = items[0];
    return {
      periodNo: 1,
      standard,
      subject,
      chapter: t.Chapter,
      topic: t.Topic,
      learningOutcome: t.Learning_Outcome || "",
      teachingAid: t.Teaching_Aid || "",
      homework: t.Homework || "",
      teachingTime: t.Teaching_Time || "",
      isManualMode: false,
    };
  }
  const uniqueChapters = Array.from(new Set(items.map((x) => x.Chapter)));
  const uniqueOutcomes = Array.from(new Set(items.map((x) => x.Learning_Outcome).filter(Boolean)));
  const uniqueAids = Array.from(new Set(items.map((x) => x.Teaching_Aid).filter(Boolean)));
  const uniqueHw = Array.from(new Set(items.map((x) => x.Homework).filter(Boolean)));
  return {
    periodNo: 1,
    standard,
    subject,
    chapter: uniqueChapters.join(" / "),
    topic: items.map((x) => x.Topic).join(" + "),
    learningOutcome: uniqueOutcomes.join(" | "),
    teachingAid: uniqueAids.slice(0, 3).join(", "),
    homework: uniqueHw.slice(0, 2).join(" | "),
    teachingTime: `${items.length} મુદ્દા (સંયુક્ત)`,
    isManualMode: false,
    isMerged: true,
  };
}

const QUICK_REASON_PRESETS: Array<{ category: SpecialEventType; title: string; label: string }> = [
  { category: "CL", title: "CL", label: "CL (રજા)" },
  { category: "Training", title: "તાલીમ (Training)", label: "તાલીમ" },
  { category: "Exam", title: "દ્વિતીય પરીક્ષા", label: "દ્વિતીય પરીક્ષા" },
  { category: "Exam", title: "એકમ કસોટી", label: "એકમ કસોટી" },
  { category: "Duty", title: "પરીક્ષા ડ્યુટી", label: "પરીક્ષા ડ્યુટી" },
  { category: "Holiday", title: "જાહેર રજા", label: "જાહેર રજા" },
];

export const EasyMonthWizard: React.FC<EasyMonthWizardProps> = ({
  isOpen,
  onClose,
  teacherMeta,
  userSubjects,
  standards,
  lessonDatabase,
  timetable,
  demoMaxDays,
  onPlansGenerated,
}) => {
  const [step, setStep] = useState<1 | 2 | 3>(1);

  // Step 1: Month, Standard, Subjects
  const [selectedMonth, setSelectedMonth] = useState<string>(() => {
    const today = teacherMeta.date || "2026-08-01";
    const ym = today.slice(0, 7);
    return MONTH_OPTIONS.some((m) => m.value === ym) ? ym : "2026-08";
  });
  const [selectedStandard, setSelectedStandard] = useState<string>(() =>
    standards.includes("9") ? "9" : standards[0] || "9"
  );
  const [chosenSubjects, setChosenSubjects] = useState<string[]>(() => {
    const withData = userSubjects.filter((s) =>
      lessonDatabase.some((r) => r.Standard === "9" && r.Subject === s)
    );
    return withData.length > 0 ? [withData[0]] : userSubjects.slice(0, 1);
  });

  // Step 2: Chapter selections keyed by `${standard}__${subject}__${chapter}`
  const [chapterSelections, setChapterSelections] = useState<Record<string, ChapterSelection>>({});
  const [activeSubjectTab, setActiveSubjectTab] = useState<string>("");

  // Step 3: Skip / No-Teaching Days
  const [skipItems, setSkipItems] = useState<WizardSkipItem[]>([]);
  const [draftStart, setDraftStart] = useState<string>("");
  const [draftEnd, setDraftEnd] = useState<string>("");
  const [draftCategory, setDraftCategory] = useState<SpecialEventType>("CL");
  const [draftTitle, setDraftTitle] = useState<string>("CL");
  const [draftDedicatedPage, setDraftDedicatedPage] = useState<boolean>(false);

  const [showCompactNotes, setShowCompactNotes] = useState<boolean>(true);
  const [autoAdjustToFinish, setAutoAdjustToFinish] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const monthDates = useMemo(() => getAllDatesOfMonth(selectedMonth), [selectedMonth]);

  // Keep draft dates synced to selected month when empty or outside month
  const effectiveDraftStart =
    draftStart && draftStart.startsWith(selectedMonth)
      ? draftStart
      : monthDates[0] || `${selectedMonth}-01`;
  const effectiveDraftEnd =
    draftEnd && draftEnd >= effectiveDraftStart && draftEnd.startsWith(selectedMonth)
      ? draftEnd
      : effectiveDraftStart;

  const activeSubjects = useMemo(() => {
    const allowed = new Set(userSubjects);
    return chosenSubjects.filter((s) => allowed.has(s));
  }, [chosenSubjects, userSubjects]);

  const currentTabSubject = activeSubjects.includes(activeSubjectTab)
    ? activeSubjectTab
    : activeSubjects[0] || "";

  // Chapters grouped for each chosen subject
  const chaptersBySubject = useMemo(() => {
    const map: Record<string, Array<{ chapter: string; topics: DatabaseRow[] }>> = {};
    for (const subj of activeSubjects) {
      const rows = lessonDatabase.filter(
        (r) => r.Standard === selectedStandard && r.Subject === subj
      );
      const chMap = new Map<string, DatabaseRow[]>();
      for (const r of rows) {
        if (!chMap.has(r.Chapter)) chMap.set(r.Chapter, []);
        chMap.get(r.Chapter)!.push(r);
      }
      map[subj] = Array.from(chMap.entries()).map(([chapter, topics]) => ({
        chapter,
        topics,
      }));
    }
    return map;
  }, [activeSubjects, lessonDatabase, selectedStandard]);

  const toggleSubject = (subj: string) => {
    setChosenSubjects((prev) =>
      prev.includes(subj) ? prev.filter((s) => s !== subj) : [...prev, subj]
    );
  };

  const setChapterSel = (subj: string, chapter: string, next: ChapterSelection) => {
    const key = `${selectedStandard}__${subj}__${chapter}`;
    setChapterSelections((prev) => ({ ...prev, [key]: next }));
  };

  const getChapterSel = (subj: string, chapter: string): ChapterSelection => {
    const key = `${selectedStandard}__${subj}__${chapter}`;
    return chapterSelections[key] || { mode: "skip", startPct: 0, endPct: 0 };
  };

  // Selected topic count per subject
  const selectedTopicsBySubject = useMemo(() => {
    const result: Record<string, DatabaseRow[]> = {};
    for (const subj of activeSubjects) {
      const list: DatabaseRow[] = [];
      for (const ch of chaptersBySubject[subj] || []) {
        const sel = getChapterSel(subj, ch.chapter);
        const { sliced } = getSliceForSelection(ch.topics, sel);
        list.push(...sliced);
      }
      result[subj] = list;
    }
    return result;
  }, [activeSubjects, chaptersBySubject, chapterSelections, selectedStandard]);

  const totalSelectedTopics = useMemo(
    () =>
      Object.keys(selectedTopicsBySubject).reduce(
        (acc, subj) => acc + (selectedTopicsBySubject[subj]?.length || 0),
        0
      ),
    [selectedTopicsBySubject]
  );

  // Skip day calculation
  const skipDateMap = useMemo(() => {
    const m = new Map<string, WizardSkipItem>();
    for (const item of skipItems) {
      for (const d of enumerateDatesInclusive(item.startDate, item.endDate)) {
        if (d.startsWith(selectedMonth)) {
          m.set(d, item);
        }
      }
    }
    return m;
  }, [skipItems, selectedMonth]);

  const monthDayBreakdown = useMemo(() => {
    let sundays = 0;
    const workingDates: string[] = [];
    for (const d of monthDates) {
      const [y, mo, da] = d.split("-").map(Number);
      const isSun = new Date(y, mo - 1, da).getDay() === 0;
      if (isSun) {
        sundays++;
        continue;
      }
      if (skipDateMap.has(d)) continue;
      workingDates.push(d);
    }
    return {
      sundays,
      skippedDays: skipDateMap.size,
      workingDates,
    };
  }, [monthDates, skipDateMap]);

  const effectiveWorkingDates = useMemo(() => {
    if (demoMaxDays && demoMaxDays > 0) {
      return monthDayBreakdown.workingDates.slice(0, demoMaxDays);
    }
    return monthDayBreakdown.workingDates;
  }, [monthDayBreakdown.workingDates, demoMaxDays]);

  const addSkipItem = () => {
    setErrorMsg(null);
    const start = effectiveDraftStart;
    const end = effectiveDraftEnd >= start ? effectiveDraftEnd : start;
    const title = draftTitle.trim() || EVENT_CATEGORY_LABELS[draftCategory] || "રજા";
    setSkipItems((prev) => [
      ...prev,
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        startDate: start,
        endDate: end,
        category: draftCategory,
        title,
        dedicatedPage: draftDedicatedPage,
      },
    ]);
    setDraftStart("");
    setDraftEnd("");
  };

  const handleGenerate = () => {
    setErrorMsg(null);
    if (activeSubjects.length === 0) {
      setErrorMsg("કૃપા કરીને ઓછામાં ઓછો ૧ વિષય પસંદ કરો.");
      setStep(1);
      return;
    }
    if (totalSelectedTopics === 0) {
      setErrorMsg("કૃપા કરીને ઓછામાં ઓછો ૧ પાઠ (અથવા અડધો/કસ્ટમ %) પસંદ કરો.");
      setStep(2);
      return;
    }
    if (effectiveWorkingDates.length === 0) {
      setErrorMsg("આ મહિનામાં શિક્ષણ માટે કોઈ ખાલી દિવસ ઉપલબ્ધ નથી. રજાઓ ઓછી કરો.");
      return;
    }

    const workingDates = effectiveWorkingDates;
    const numWorkDays = workingDates.length;

    // Build day-level note accumulation for skipped days before each working day
    const notesByWorkingDate = new Map<string, string[]>();
    if (showCompactNotes) {
      let pendingSkips: Array<{ date: string; category: SpecialEventType; title: string }> = [];
      const workSet = new Set(workingDates);
      for (const d of monthDates) {
        const skip = skipDateMap.get(d);
        if (skip) {
          pendingSkips.push({
            date: d,
            category: skip.category,
            title: skip.title,
          });
        } else if (workSet.has(d) && pendingSkips.length > 0) {
          notesByWorkingDate.set(d, groupConsecutiveSkipEntries(pendingSkips));
          pendingSkips = [];
        }
      }
    }

    // Distribute each subject's selected topics across workingDates
    const assignedRowsByDate = new Map<string, LessonPlanRow[]>();
    workingDates.forEach((d) => assignedRowsByDate.set(d, buildEmptyRows()));

    const placeRowOnDay = (dateStr: string, desiredPeriodIdx: number | null, rowData: LessonPlanRow) => {
      const dayRows = assignedRowsByDate.get(dateStr)!;
      if (desiredPeriodIdx !== null && desiredPeriodIdx >= 0 && desiredPeriodIdx < 8) {
        const cur = dayRows[desiredPeriodIdx];
        if (!cur.subject && !cur.topic) {
          dayRows[desiredPeriodIdx] = { ...rowData, periodNo: desiredPeriodIdx + 1 };
          return;
        }
      }
      const emptyIdx = dayRows.findIndex((r) => !r.subject && !r.topic);
      if (emptyIdx >= 0) {
        dayRows[emptyIdx] = { ...rowData, periodNo: emptyIdx + 1 };
      } else {
        // Day full: merge into last period so zero topics are lost
        const last = dayRows[7];
        dayRows[7] = {
          ...last,
          topic: `${last.topic} + ${rowData.topic}`,
          isMerged: true,
        };
      }
    };

    for (const subj of activeSubjects) {
      const topics = selectedTopicsBySubject[subj] || [];
      if (topics.length === 0) continue;

      // Find days matching master timetable slot for this subject+standard (if configured)
      const timetableSlots: Array<{ dateStr: string; periodIdx: number }> = [];
      for (const dateStr of workingDates) {
        const dayName = getGujaratiDaySafe(dateStr);
        const daySchedule = timetable[dayName] || [];
        daySchedule.forEach((slot, pIdx) => {
          if (
            slot &&
            slot.type === "subject" &&
            slot.value === subj &&
            (!slot.standard || slot.standard === selectedStandard)
          ) {
            timetableSlots.push({ dateStr, periodIdx: pIdx });
          }
        });
      }

      const targetSlots: Array<{ dateStr: string; periodIdx: number | null }> =
        timetableSlots.length > 0
          ? timetableSlots
          : workingDates.map((d) => ({ dateStr: d, periodIdx: null }));

      const slotCount = targetSlots.length;

      if (autoAdjustToFinish && topics.length > slotCount) {
        // Evenly pack/merge all topics so 100% finish inside the month!
        const base = Math.floor(topics.length / slotCount);
        const extra = topics.length % slotCount;
        let cursor = 0;
        for (let s = 0; s < slotCount; s++) {
          const take = base + (s < extra ? 1 : 0);
          if (take <= 0) continue;
          const chunk = topics.slice(cursor, cursor + take);
          cursor += take;
          const built = mergeRows(chunk, selectedStandard, subj);
          placeRowOnDay(targetSlots[s].dateStr, targetSlots[s].periodIdx, built);
        }
      } else {
        // Spread evenly across available slots (no empty clump at end, no skipped topics)
        if (topics.length >= slotCount) {
          for (let s = 0; s < slotCount; s++) {
            const built = mergeRows([topics[s]], selectedStandard, subj);
            placeRowOnDay(targetSlots[s].dateStr, targetSlots[s].periodIdx, built);
          }
        } else {
          for (let i = 0; i < topics.length; i++) {
            const slotIdx =
              topics.length === 1
                ? 0
                : Math.min(
                    slotCount - 1,
                    Math.round((i * (slotCount - 1)) / Math.max(1, topics.length - 1))
                  );
            const built = mergeRows([topics[i]], selectedStandard, subj);
            placeRowOnDay(targetSlots[slotIdx].dateStr, targetSlots[slotIdx].periodIdx, built);
          }
        }
      }
    }

    const generatedPlans: SavedLessonPlan[] = workingDates.map((dateStr) => {
      const notes = notesByWorkingDate.get(dateStr);
      const rawRows = assignedRowsByDate.get(dateStr) || buildEmptyRows();
      const usedFreeTopics = new Set<string>();
      const finalRows = rawRows.map((row, pIdx) => {
        if (row.subject || row.topic) return row;
        return buildRandomFreePeriodRow(pIdx + 1, `${dateStr}-emw-${pIdx + 1}`, usedFreeTopics);
      });
      return {
        date: dateStr,
        meta: {
          ...teacherMeta,
          date: dateStr,
          dayOfWeek: getGujaratiDaySafe(dateStr),
        },
        rows: finalRows,
        ...(notes && notes.length > 0 ? { previousSkipNotes: notes } : {}),
      };
    });

    // Optional big-banner dedicated pages for events explicitly marked as dedicatedPage
    let dedicatedCount = 0;
    for (const item of skipItems) {
      if (!item.dedicatedPage) continue;
      if (!item.startDate.startsWith(selectedMonth)) continue;
      const ev: SpecialDayEvent = {
        startDate: item.startDate,
        endDate: item.endDate && item.endDate !== item.startDate ? item.endDate : undefined,
        category: item.category,
        title: item.title,
      };
      generatedPlans.push({
        date: item.startDate,
        meta: {
          ...teacherMeta,
          date: item.startDate,
          dayOfWeek: getGujaratiDaySafe(item.startDate),
        },
        rows: buildEmptyRows(),
        specialEvent: ev,
      });
      dedicatedCount++;
    }

    generatedPlans.sort((a, b) => a.date.localeCompare(b.date));

    const monthLabel = MONTH_OPTIONS.find((m) => m.value === selectedMonth)?.label || selectedMonth;
    const summaryMsg =
      `✨ ${monthLabel} નું સરળ આયોજન તૈયાર! ${numWorkDays} શિક્ષણ દિવસોમાં ${totalSelectedTopics} મુદ્દા ગોઠવાઈ ગયા` +
      (skipDateMap.size > 0 ? ` (${skipDateMap.size} રજા/ખાસ દિવસોની નાની નોંધ આગળના દિવસની ઉપર જોડી છે)` : "") +
      (dedicatedCount > 0 ? ` + ${dedicatedCount} મોટા અક્ષરના ખાસ નોંધ પેજ!` : "!");

    onPlansGenerated(generatedPlans, summaryMsg);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 overflow-y-auto no-print">
      <div className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 w-full max-w-4xl rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-700 overflow-hidden flex flex-col max-h-[94vh]">
        {/* Header */}
        <div className="bg-gradient-to-r from-indigo-700 via-indigo-800 to-purple-800 text-white px-4 sm:px-6 py-4 flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <h2 className="text-base sm:text-xl font-black flex items-center gap-2 font-display">
              <Sparkles className="w-5 h-5 text-amber-300 shrink-0" />
              ૧ મહિનાનું સરળ આયોજન
            </h2>
            <p className="text-[11px] sm:text-xs text-indigo-100/90 mt-0.5">
              ૩ નાના પગલાંમાં કયા પાઠ કેટલા % ચલાવવા અને રજા/તાલીમ/ડ્યુટી સાથે આખો મહિનો સેટ કરો.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-white/15 hover:bg-white/25 text-white cursor-pointer shrink-0"
            aria-label="બંધ કરો"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Step Indicator */}
        <div className="px-4 sm:px-6 py-3 bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2 text-xs font-extrabold shrink-0">
          {[
            { n: 1 as const, label: "૧. મહિનો & વિષય", icon: Calendar },
            { n: 2 as const, label: "૨. પાઠ & કેટલા %", icon: BookOpen },
            { n: 3 as const, label: "૩. રજા/તાલીમ/પરીક્ષા", icon: CalendarOff },
          ].map(({ n, label, icon: Icon }) => (
            <button
              key={n}
              type="button"
              onClick={() => setStep(n)}
              className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl transition cursor-pointer ${
                step === n
                  ? "bg-indigo-600 text-white shadow-sm"
                  : n < step
                  ? "bg-emerald-100 text-emerald-900 dark:bg-emerald-900/40 dark:text-emerald-200"
                  : "bg-white dark:bg-slate-900 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700"
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{label}</span>
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-5">
          {demoMaxDays && demoMaxDays > 0 && (
            <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-900/30 border border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-200 text-xs font-bold flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
              <span>
                ફ્રી ડેમોમાં વધુમાં વધુ <strong>{demoMaxDays} શિક્ષણ દિવસો</strong> જનરેટ થશે. આખા મહિના માટે ₹99/વિષય અનલોક કરો.
              </span>
            </div>
          )}

          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-900/30 border border-rose-300 dark:border-rose-700 text-rose-800 dark:text-rose-200 text-xs font-bold flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* STEP 1 */}
          {step === 1 && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-extrabold text-slate-700 dark:text-slate-300 mb-1.5">
                    કયા મહિનાનું આયોજન કરવું છે?
                  </label>
                  <select
                    value={selectedMonth}
                    onChange={(e) => setSelectedMonth(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-600 rounded-xl px-3.5 py-2.5 text-sm font-bold text-slate-900 dark:text-slate-100 focus:border-indigo-500 focus:outline-none"
                  >
                    {MONTH_OPTIONS.map((m) => (
                      <option key={m.value} value={m.value}>
                        {m.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-extrabold text-slate-700 dark:text-slate-300 mb-1.5">
                    ધોરણ પસંદ કરો
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {standards.map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setSelectedStandard(st)}
                        className={`px-4 py-2 rounded-xl text-sm font-black border-2 transition cursor-pointer ${
                          selectedStandard === st
                            ? "bg-indigo-600 text-white border-indigo-600 shadow-sm"
                            : "bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-600 hover:border-indigo-300"
                        }`}
                      >
                        ધોરણ {st}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-extrabold text-slate-700 dark:text-slate-300 mb-2">
                  આ મહિનામાં કયા વિષયો ચલાવવા છે? (એક કે વધુ પસંદ કરો)
                </label>
                {userSubjects.length === 0 ? (
                  <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-700 text-xs font-bold text-amber-900 dark:text-amber-200">
                    કોઈ અનલોક કરેલો વિષય મળ્યો નથી. પહેલા ડેમો ચાલુ કરો અથવા વિષય અનલોક કરો.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {userSubjects.map((subj) => {
                      const isSel = activeSubjects.includes(subj);
                      const chCount = new Set(
                        lessonDatabase
                          .filter((r) => r.Standard === selectedStandard && r.Subject === subj)
                          .map((r) => r.Chapter)
                      ).size;
                      return (
                        <button
                          key={subj}
                          type="button"
                          onClick={() => toggleSubject(subj)}
                          className={`p-3 rounded-xl border-2 text-left transition cursor-pointer flex items-center justify-between gap-2 ${
                            isSel
                              ? "bg-indigo-50 dark:bg-indigo-900/40 border-indigo-600 text-indigo-950 dark:text-indigo-100"
                              : "bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-indigo-300"
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="text-sm font-black truncate">{subj}</div>
                            <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                              {chCount > 0 ? `${chCount} પાઠ ઉપલબ્ધ` : "ડેટા ઉપલબ્ધ નથી"}
                            </div>
                          </div>
                          <div
                            className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${
                              isSel ? "bg-indigo-600 text-white" : "border-2 border-slate-300 dark:border-slate-600"
                            }`}
                          >
                            {isSel && <CheckCircle2 className="w-4 h-4" />}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="p-3.5 rounded-xl bg-indigo-50 dark:bg-indigo-900/20 border border-indigo-100 dark:border-indigo-800 text-xs text-indigo-900 dark:text-indigo-200 font-semibold flex items-start gap-2">
                <Info className="w-4 h-4 shrink-0 mt-0.5 text-indigo-600 dark:text-indigo-300" />
                <span>
                  ઉદાહરણ: ઓગસ્ટ મહિનામાં ધોરણ 9 ગણિતમાં <strong>પ્રકરણ 4 બીજો અડધો (50–100%)</strong> અને <strong>પ્રકરણ 5 પૂરો (100%)</strong> ચલાવવો હોય, તો આગળના પગલાંમાં સીધું પસંદ કરી શકશો!
                </span>
              </div>
            </div>
          )}

          {/* STEP 2 */}
          {step === 2 && (
            <div className="space-y-4">
              {activeSubjects.length > 1 && (
                <div className="flex flex-wrap gap-2">
                  {activeSubjects.map((subj) => {
                    const count = (selectedTopicsBySubject[subj] || []).length;
                    return (
                      <button
                        key={subj}
                        type="button"
                        onClick={() => setActiveSubjectTab(subj)}
                        className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-black border transition cursor-pointer ${
                          currentTabSubject === subj
                            ? "bg-indigo-600 text-white border-indigo-600"
                            : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700"
                        }`}
                      >
                        {subj} {count > 0 ? `(${count} મુદ્દા)` : ""}
                      </button>
                    );
                  })}
                </div>
              )}

              {!currentTabSubject || (chaptersBySubject[currentTabSubject] || []).length === 0 ? (
                <div className="p-6 text-center rounded-2xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-700 text-amber-900 dark:text-amber-200 text-xs sm:text-sm font-bold">
                  ધોરણ {selectedStandard} — {currentTabSubject || "પસંદ કરેલ વિષય"} માટે પ્રી-લોડેડ સિલેબસ ઉપલબ્ધ નથી. કૃપા કરીને પગલું ૧ માં બીજો વિષય/ધોરણ પસંદ કરો (દા.ત. ધોરણ 9/10 ગણિત, વિજ્ઞાન, English (S.L.)).
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs font-bold text-slate-600 dark:text-slate-400">
                    <span>
                      ધોરણ {selectedStandard} • {currentTabSubject} — દરેક પાઠ કેટલા ટકા ચલાવવો તે પસંદ કરો:
                    </span>
                    <span className="text-indigo-700 dark:text-indigo-300 font-black">
                      કુલ પસંદ મુદ્દા: {totalSelectedTopics}
                    </span>
                  </div>

                  {(chaptersBySubject[currentTabSubject] || []).map((ch) => {
                    const sel = getChapterSel(currentTabSubject, ch.chapter);
                    const { sliced, startIdx, endIdx } = getSliceForSelection(ch.topics, sel);
                    const isActive = sel.mode !== "skip";
                    return (
                      <div
                        key={ch.chapter}
                        className={`p-3.5 rounded-2xl border-2 transition ${
                          isActive
                            ? "bg-indigo-50/60 dark:bg-indigo-900/25 border-indigo-400 dark:border-indigo-500"
                            : "bg-white dark:bg-slate-800/70 border-slate-200 dark:border-slate-700"
                        }`}
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2.5">
                          <div className="min-w-0">
                            <div className="text-sm font-black text-slate-900 dark:text-slate-100">
                              {ch.chapter}
                            </div>
                            <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                              કુલ મુદ્દા: {ch.topics.length}
                              {isActive && sliced.length > 0 && (
                                <span className="ml-2 text-emerald-700 dark:text-emerald-300 font-extrabold">
                                  ✓ પસંદ: મુદ્દા {startIdx + 1} થી {endIdx} ({sliced.length}/{ch.topics.length})
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-1.5">
                          {(
                            [
                              { mode: "skip", label: "નહીં", s: 0, e: 0 },
                              { mode: "full", label: "પૂરો (100%)", s: 0, e: 100 },
                              { mode: "first_half", label: "પહેલો અડધો (0–50%)", s: 0, e: 50 },
                              { mode: "second_half", label: "બીજો અડધો (50–100%)", s: 50, e: 100 },
                              { mode: "custom", label: "કસ્ટમ %", s: sel.startPct || 0, e: sel.endPct || 50 },
                            ] as Array<{ mode: ChapterMode; label: string; s: number; e: number }>
                          ).map((btn) => (
                            <button
                              key={btn.mode}
                              type="button"
                              onClick={() =>
                                setChapterSel(currentTabSubject, ch.chapter, {
                                  mode: btn.mode,
                                  startPct: btn.s,
                                  endPct: btn.e,
                                })
                              }
                              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-extrabold border transition cursor-pointer ${
                                sel.mode === btn.mode
                                  ? btn.mode === "skip"
                                    ? "bg-slate-700 text-white border-slate-700"
                                    : "bg-indigo-600 text-white border-indigo-600 shadow-sm"
                                  : "bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-600 hover:border-indigo-300"
                              }`}
                            >
                              {btn.label}
                            </button>
                          ))}
                        </div>

                        {sel.mode === "custom" && (
                          <div className="mt-2.5 flex flex-wrap items-center gap-3 bg-white dark:bg-slate-900 p-2.5 rounded-xl border border-indigo-200 dark:border-indigo-700">
                            <label className="flex items-center gap-1.5 text-xs font-bold">
                              <span>થી (%):</span>
                              <input
                                type="number"
                                min={0}
                                max={99}
                                value={sel.startPct}
                                onChange={(e) =>
                                  setChapterSel(currentTabSubject, ch.chapter, {
                                    mode: "custom",
                                    startPct: Math.max(0, Math.min(99, Number(e.target.value) || 0)),
                                    endPct: sel.endPct,
                                  })
                                }
                                className="w-16 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-lg px-2 py-1 text-xs font-black text-center"
                              />
                            </label>
                            <label className="flex items-center gap-1.5 text-xs font-bold">
                              <span>સુધી (%):</span>
                              <input
                                type="number"
                                min={1}
                                max={100}
                                value={sel.endPct}
                                onChange={(e) =>
                                  setChapterSel(currentTabSubject, ch.chapter, {
                                    mode: "custom",
                                    startPct: sel.startPct,
                                    endPct: Math.max(1, Math.min(100, Number(e.target.value) || 0)),
                                  })
                                }
                                className="w-16 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-lg px-2 py-1 text-xs font-black text-center"
                              />
                            </label>
                          </div>
                        )}

                        {isActive && sliced.length > 0 && (
                          <div className="mt-2 text-[11px] text-slate-600 dark:text-slate-300 font-medium line-clamp-2">
                            <span className="font-bold text-slate-800 dark:text-slate-100">શરૂ:</span> {sliced[0].Topic}
                            {sliced.length > 1 && (
                              <>
                                {" "}• <span className="font-bold text-slate-800 dark:text-slate-100">અંત:</span> {sliced[sliced.length - 1].Topic}
                              </>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* STEP 3 */}
          {step === 3 && (
            <div className="space-y-4">
              {/* Summary Strip */}
              <div className="grid grid-cols-3 gap-2.5 text-center">
                <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-900/25 border border-emerald-200 dark:border-emerald-700">
                  <div className="text-lg sm:text-xl font-black text-emerald-800 dark:text-emerald-200">
                    {effectiveWorkingDates.length}
                  </div>
                  <div className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300">શિક્ષણ દિવસો</div>
                </div>
                <div className="p-3 rounded-xl bg-indigo-50 dark:bg-indigo-900/25 border border-indigo-200 dark:border-indigo-700">
                  <div className="text-lg sm:text-xl font-black text-indigo-800 dark:text-indigo-200">
                    {totalSelectedTopics}
                  </div>
                  <div className="text-[11px] font-bold text-indigo-700 dark:text-indigo-300">કુલ મુદ્દા</div>
                </div>
                <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-900/25 border border-amber-200 dark:border-amber-700">
                  <div className="text-lg sm:text-xl font-black text-amber-800 dark:text-amber-200">
                    {monthDayBreakdown.skippedDays}
                  </div>
                  <div className="text-[11px] font-bold text-amber-700 dark:text-amber-300">
                    રજા/ખાસ ({monthDayBreakdown.sundays} રવિવાર)
                  </div>
                </div>
              </div>

              {/* Add Skip Day / Range Card */}
              <div className="p-4 rounded-2xl bg-amber-50/70 dark:bg-slate-800 border border-amber-200 dark:border-slate-700 space-y-3">
                <h3 className="text-xs sm:text-sm font-black text-amber-950 dark:text-amber-200">
                  રજા, તાલીમ, પરીક્ષા કે ડ્યુટીના દિવસો ઉમેરો (વૈકલ્પિક)
                </h3>

                {/* Quick preset pills */}
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_REASON_PRESETS.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => {
                        setDraftCategory(preset.category);
                        setDraftTitle(preset.title);
                      }}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer transition ${
                        draftCategory === preset.category && draftTitle === preset.title
                          ? "bg-amber-600 text-white border-amber-600"
                          : "bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-amber-200 dark:border-slate-600"
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 dark:text-slate-400 mb-1">શરૂઆતની તારીખ</label>
                    <input
                      type="date"
                      value={effectiveDraftStart}
                      min={monthDates[0]}
                      max={monthDates[monthDates.length - 1]}
                      onChange={(e) => {
                        setDraftStart(e.target.value);
                        if (!draftEnd || draftEnd < e.target.value) setDraftEnd(e.target.value);
                      }}
                      className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 rounded-xl px-2.5 py-2 text-xs font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 dark:text-slate-400 mb-1">અંતિમ તારીખ (જો વધુ દિવસ હોય)</label>
                    <input
                      type="date"
                      value={effectiveDraftEnd}
                      min={effectiveDraftStart}
                      max={monthDates[monthDates.length - 1]}
                      onChange={(e) => setDraftEnd(e.target.value)}
                      className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 rounded-xl px-2.5 py-2 text-xs font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 dark:text-slate-400 mb-1">કારણ</label>
                    <select
                      value={draftCategory}
                      onChange={(e) => {
                        const cat = e.target.value as SpecialEventType;
                        setDraftCategory(cat);
                        setDraftTitle(EVENT_CATEGORY_LABELS[cat]);
                      }}
                      className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 rounded-xl px-2.5 py-2 text-xs font-bold"
                    >
                      {(Object.keys(EVENT_CATEGORY_LABELS) as SpecialEventType[]).map((k) => (
                        <option key={k} value={k}>
                          {EVENT_CATEGORY_LABELS[k]}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 dark:text-slate-400 mb-1">નામ / વિગત</label>
                    <input
                      type="text"
                      value={draftTitle}
                      onChange={(e) => setDraftTitle(e.target.value)}
                      placeholder="દા.ત. XYZ તાલીમ, દ્વિતીય પરીક્ષા"
                      className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 rounded-xl px-2.5 py-2 text-xs font-bold"
                    />
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-1">
                  <label className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-300 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={draftDedicatedPage}
                      onChange={(e) => setDraftDedicatedPage(e.target.checked)}
                      className="w-4 h-4 text-indigo-600 rounded"
                    />
                    <span>આના માટે મોટા અક્ષરે અલગ નોંધ પેજ પણ જોડો</span>
                  </label>
                  <button
                    type="button"
                    onClick={addSkipItem}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white font-black rounded-xl text-xs cursor-pointer shadow-sm"
                  >
                    <Plus className="w-4 h-4" />
                    આ દિવસ ઉમેરો
                  </button>
                </div>
              </div>

              {/* Added Skip Items List */}
              {skipItems.length > 0 && (
                <div className="space-y-2">
                  <div className="text-xs font-extrabold text-slate-700 dark:text-slate-300">
                    ઉમેરેલા રજા/ખાસ દિવસો ({skipItems.length}):
                  </div>
                  {skipItems.map((item) => {
                    const rangeLabel =
                      item.endDate && item.endDate !== item.startDate
                        ? `${formatShortDate(item.startDate)} થી ${formatShortDate(item.endDate)}`
                        : formatFullDate(item.startDate);
                    return (
                      <div
                        key={item.id}
                        className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-black text-indigo-800 dark:text-indigo-200">{rangeLabel}</span>
                          <span className="px-2 py-0.5 rounded bg-amber-100 dark:bg-amber-900/50 text-amber-900 dark:text-amber-200 font-extrabold">
                            {EVENT_CATEGORY_LABELS[item.category]} : {item.title}
                          </span>
                          {item.dedicatedPage && (
                            <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                              (મોટા અક્ષરનું અલગ પેજ)
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => setSkipItems((prev) => prev.filter((x) => x.id !== item.id))}
                          className="p-1.5 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-900/30 rounded-lg cursor-pointer"
                          aria-label="હટાવો"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Display Options */}
              <div className="space-y-2 p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
                <label className="flex items-start gap-2.5 text-xs font-bold text-slate-800 dark:text-slate-200 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={showCompactNotes}
                    onChange={(e) => setShowCompactNotes(e.target.checked)}
                    className="w-4 h-4 mt-0.5 text-indigo-600 rounded"
                  />
                  <span>
                    રજા/તાલીમની નાની નોંધ આગળના દિવસની ઉપર બતાવો (દા.ત. <strong>05/08 : CL</strong>, અલગ ખાલી પેજ વગર)
                  </span>
                </label>

                <label className="flex items-start gap-2.5 text-xs font-bold text-slate-800 dark:text-slate-200 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={autoAdjustToFinish}
                    onChange={(e) => setAutoAdjustToFinish(e.target.checked)}
                    className="w-4 h-4 mt-0.5 text-indigo-600 rounded"
                  />
                  <span>
                    સ્માર્ટ ઓટો-એડજસ્ટ (બધા પસંદ કરેલા મુદ્દા આ જ મહિનામાં ૧૦૦% પૂરા થાય — જરૂર પડે તો મુદ્દા સંયુક્ત કરે)
                  </span>
                </label>
              </div>
            </div>
          )}
        </div>

        {/* Footer Buttons */}
        <div className="px-4 sm:px-6 py-3.5 bg-slate-50 dark:bg-slate-800/90 border-t border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2 shrink-0">
          {step > 1 ? (
            <button
              type="button"
              onClick={() => setStep((prev) => (prev === 3 ? 2 : 1))}
              className="px-4 py-2.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200 font-bold rounded-xl text-xs sm:text-sm flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              પાછળ
            </button>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-300 font-bold rounded-xl text-xs sm:text-sm cursor-pointer"
            >
              બંધ કરો
            </button>
          )}

          {step < 3 ? (
            <button
              type="button"
              onClick={() => {
                setErrorMsg(null);
                if (step === 1 && activeSubjects.length === 0) {
                  setErrorMsg("કૃપા કરીને ઓછામાં ઓછો ૧ વિષય પસંદ કરો.");
                  return;
                }
                if (step === 2 && totalSelectedTopics === 0) {
                  setErrorMsg("કૃપા કરીને ઓછામાં ઓછો ૧ પાઠ પસંદ કરો.");
                  return;
                }
                setStep((prev) => (prev === 1 ? 2 : 3));
              }}
              className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-black rounded-xl text-xs sm:text-sm flex items-center gap-1.5 shadow-md cursor-pointer"
            >
              આગળ વધો
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleGenerate}
              className="px-5 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-black rounded-xl text-xs sm:text-sm flex items-center gap-1.5 shadow-lg cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-amber-200" />
              આખા મહિનાનું આયોજન બનાવો
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
