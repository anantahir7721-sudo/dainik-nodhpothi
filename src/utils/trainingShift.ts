import { LessonPlanMeta, LessonPlanRow, SavedLessonPlan } from "../types";
import { GUJARATI_DAYS } from "../data";
import { TeacherLeaveRecord } from "../monthlySyllabusData";

export function getGujaratiDaySafe(dateStr: string): string {
  if (!dateStr) return "";
  const parts = dateStr.split("-").map(Number);
  if (parts.length !== 3) return "";
  const d = new Date(parts[0], parts[1] - 1, parts[2]);
  if (isNaN(d.getTime())) return "";
  return GUJARATI_DAYS[d.getDay()] || "";
}

export function isTrainingPlan(plan?: SavedLessonPlan | null): boolean {
  if (!plan || !plan.rows || plan.rows.length === 0) return false;
  const subj = plan.rows[0]?.subject || "";
  return subj.includes("તાલીમ") || subj.toLowerCase().includes("training");
}

export function isNonTeachingPlan(plan?: SavedLessonPlan | null): boolean {
  if (!plan) return false;
  if (plan.meta?.dayOfWeek === "રવિવાર") return true;
  const subj = plan.rows?.[0]?.subject || "";
  return (
    subj.includes("સાપ્તાહિક રજા") ||
    subj.includes("જાહેર રજા") ||
    subj.includes("શિક્ષક રજા") ||
    subj.includes("તાલીમ") ||
    subj.toLowerCase().includes("training")
  );
}

export function hasAnyTeachingContent(rows: LessonPlanRow[]): boolean {
  return rows.some(
    (r) =>
      !!(
        (r.subject &&
          !r.subject.includes("સાપ્તાહિક રજા") &&
          !r.subject.includes("જાહેર રજા") &&
          !r.subject.includes("શિક્ષક રજા") &&
          !r.subject.includes("તાલીમ") &&
          !r.subject.toLowerCase().includes("training")) ||
        r.chapter ||
        r.topic
      )
  );
}

export function getNextWorkingDateStr(
  dateStr: string,
  skipDates: Set<string>
): string {
  const parts = dateStr.split("-").map(Number);
  if (parts.length !== 3) return dateStr;
  const cur = new Date(parts[0], parts[1] - 1, parts[2]);

  for (let i = 0; i < 365; i++) {
    cur.setDate(cur.getDate() + 1);
    const y = cur.getFullYear();
    const m = String(cur.getMonth() + 1).padStart(2, "0");
    const d = String(cur.getDate()).padStart(2, "0");
    const candidate = `${y}-${m}-${d}`;
    const isSunday = cur.getDay() === 0;
    if (!isSunday && !skipDates.has(candidate)) {
      return candidate;
    }
  }
  return dateStr;
}

export function buildTrainingRows(note?: string): LessonPlanRow[] {
  const cleanNote = (note || "").trim();
  const displayTitle = cleanNote
    ? `તાલીમ (Training): ${cleanNote}`
    : "તાલીમ (Training)";

  return Array.from({ length: 8 }, (_, idx) => ({
    periodNo: idx + 1,
    standard: "",
    subject: displayTitle,
    chapter: "શિક્ષક તાલીમ (Training)",
    topic: cleanNote
      ? `${cleanNote} — આ દિવસનું આયોજન આગળના દિવસે ખસેડવામાં આવ્યું છે.`
      : "તાલીમ (Training) — આ દિવસનું આયોજન આગળના દિવસે ખસેડવામાં આવ્યું છે.",
    learningOutcome:
      "તાલીમમાં સહભાગી થઈ નવીન શૈક્ષણિક પદ્ધતિઓ અને માર્ગદર્શન મેળવ્યું.",
    teachingAid: "તાલીમ સાહિત્ય / મોડ્યુલ",
    homework: "",
    teachingTime: "",
    isManualMode: true,
  }));
}

export interface ShiftTrainingResult {
  updatedPlans: SavedLessonPlan[];
  trainingPlan: SavedLessonPlan;
  movedToDate: string | null;
  shiftedDaysCount: number;
  movedRows: LessonPlanRow[] | null;
}

/**
 * Marks `targetDate` as a Training day and shifts its teaching plan forward
 * to the next active working day, cascading any subsequent saved teaching plans
 * so zero topics are overwritten or lost.
 */
export function markTrainingAndShiftPlans(params: {
  plans: SavedLessonPlan[];
  targetDate: string;
  targetRowsOverride?: LessonPlanRow[];
  targetMeta: LessonPlanMeta;
  trainingNote: string;
  skipDates: Set<string>;
  sortOrder?: "asc" | "desc";
}): ShiftTrainingResult {
  const {
    plans,
    targetDate,
    targetRowsOverride,
    targetMeta,
    trainingNote,
    skipDates,
    sortOrder = "desc",
  } = params;

  const planMap = new Map<string, SavedLessonPlan>();
  plans.forEach((p) => planMap.set(p.date, { ...p, meta: { ...p.meta }, rows: p.rows.map((r) => ({ ...r })) }));

  const existingTarget = planMap.get(targetDate);
  const sourceRows = targetRowsOverride
    ? targetRowsOverride.map((r) => ({ ...r }))
    : existingTarget
    ? existingTarget.rows.map((r) => ({ ...r }))
    : [];

  const shouldShift =
    (!existingTarget || !isNonTeachingPlan(existingTarget) || !!targetRowsOverride) &&
    hasAnyTeachingContent(sourceRows);

  const trainingRows = buildTrainingRows(trainingNote);
  const trainingPlan: SavedLessonPlan = {
    date: targetDate,
    meta: {
      ...targetMeta,
      date: targetDate,
      dayOfWeek: getGujaratiDaySafe(targetDate) || targetMeta.dayOfWeek,
    },
    rows: trainingRows,
  };

  // Mark targetDate as training immediately
  planMap.set(targetDate, trainingPlan);

  const blocked = new Set<string>(skipDates);
  blocked.add(targetDate);

  // Also skip any non-teaching dates already in planMap (holidays, leaves, other trainings)
  planMap.forEach((p, d) => {
    if (isNonTeachingPlan(p)) {
      blocked.add(d);
    }
  });

  let movedToDate: string | null = null;
  let movedRows: LessonPlanRow[] | null = null;
  let shiftedDaysCount = 0;

  if (shouldShift) {
    let carryRows: LessonPlanRow[] = sourceRows.map((r, idx) => ({
      ...r,
      periodNo: r.periodNo || idx + 1,
    }));
    movedRows = carryRows;

    let cursorDate = targetDate;
    for (let step = 0; step < 365; step++) {
      const nextDate = getNextWorkingDateStr(cursorDate, blocked);
      if (nextDate === cursorDate) break;

      if (!movedToDate) movedToDate = nextDate;
      shiftedDaysCount++;

      const occupant = planMap.get(nextDate);
      const nextPlan: SavedLessonPlan = {
        date: nextDate,
        meta: {
          ...targetMeta,
          date: nextDate,
          dayOfWeek: getGujaratiDaySafe(nextDate),
        },
        rows: carryRows.map((r, idx) => ({ ...r, periodNo: idx + 1 })),
      };

      planMap.set(nextDate, nextPlan);

      if (occupant && !isNonTeachingPlan(occupant) && hasAnyTeachingContent(occupant.rows)) {
        carryRows = occupant.rows.map((r) => ({ ...r }));
        cursorDate = nextDate;
      } else {
        break;
      }
    }
  }

  const updatedPlans = Array.from(planMap.values()).sort((a, b) =>
    sortOrder === "asc"
      ? a.date.localeCompare(b.date)
      : b.date.localeCompare(a.date)
  );

  return {
    updatedPlans,
    trainingPlan,
    movedToDate,
    shiftedDaysCount,
    movedRows,
  };
}

/**
 * Helper to record a Training date in localStorage so Monthly Planner also remembers it.
 */
export function saveTrainingLeaveRecord(dateStr: string, note: string): TeacherLeaveRecord[] {
  const storageKey = "lp_teacher_leaves_2026";
  let existing: TeacherLeaveRecord[] = [];
  try {
    const raw = localStorage.getItem(storageKey);
    if (raw) existing = JSON.parse(raw);
  } catch {
    existing = [];
  }

  const filtered = existing.filter((l) => l.date !== dateStr);
  const newEntry: TeacherLeaveRecord = {
    date: dateStr,
    leaveType: "Training",
    reason: (note || "Training / તાલીમ").trim(),
  };
  const updated: TeacherLeaveRecord[] = [...filtered, newEntry].sort((a, b) =>
    a.date.localeCompare(b.date)
  );

  try {
    localStorage.setItem(storageKey, JSON.stringify(updated));
  } catch {
    // ignore storage errors
  }
  return updated;
}
