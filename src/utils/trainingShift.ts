import { LessonPlanMeta, LessonPlanRow, SavedLessonPlan, SpecialDayEvent, SpecialEventType } from "../types";
import { GUJARATI_DAYS } from "../data";
import { TeacherLeaveRecord } from "../monthlySyllabusData";

export const EVENT_CATEGORY_LABELS: Record<SpecialEventType, string> = {
  Training: "તાલીમ",
  Exam: "પરીક્ષા",
  Duty: "ડ્યુટી",
  Holiday: "રજા",
  CL: "CL",
  Event: "કાર્યક્રમ",
  Other: "ખાસ નોંધ",
};

const VALID_EVENT_CATEGORIES = new Set<SpecialEventType>([
  "Training",
  "Exam",
  "Duty",
  "Holiday",
  "CL",
  "Event",
  "Other",
]);

export function asStr(value: unknown): string {
  if (typeof value === "string") return value;
  if (value === null || value === undefined) return "";
  try {
    return String(value);
  } catch {
    return "";
  }
}

export function sanitizeStringArray(value: unknown): string[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const cleaned = value
    .map((item) => asStr(item).trim())
    .filter((item) => item.length > 0);
  return cleaned.length > 0 ? cleaned : undefined;
}

export function sanitizeSpecialEvent(raw: unknown, fallbackDate: string): SpecialDayEvent | undefined {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return undefined;
  const ev = raw as Record<string, unknown>;
  const startDate = asStr(ev.startDate).trim() || fallbackDate;
  const endDateRaw = asStr(ev.endDate).trim();
  const catRaw = asStr(ev.category) as SpecialEventType;
  const category: SpecialEventType = VALID_EVENT_CATEGORIES.has(catRaw) ? catRaw : "Other";
  const title = asStr(ev.title).trim() || EVENT_CATEGORY_LABELS[category] || "ખાસ નોંધ";
  return {
    startDate,
    ...(endDateRaw && endDateRaw >= startDate ? { endDate: endDateRaw } : {}),
    category,
    title,
  };
}

export function sanitizeLessonPlanRow(raw: unknown, fallbackPeriod: number): LessonPlanRow {
  const r = raw && typeof raw === "object" && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {};
  const pNo = Number(r.periodNo);
  return {
    periodNo: Number.isFinite(pNo) && pNo > 0 ? pNo : fallbackPeriod,
    standard: asStr(r.standard),
    subject: asStr(r.subject),
    chapter: asStr(r.chapter),
    topic: asStr(r.topic),
    learningOutcome: asStr(r.learningOutcome),
    teachingAid: asStr(r.teachingAid),
    homework: asStr(r.homework),
    teachingTime: asStr(r.teachingTime),
    isManualMode: Boolean(r.isManualMode),
  };
}

export function sanitizeLessonPlan(raw: unknown): SavedLessonPlan | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const p = raw as Record<string, unknown>;
  const metaRaw = p.meta && typeof p.meta === "object" && !Array.isArray(p.meta) ? (p.meta as Record<string, unknown>) : {};
  const date = asStr(p.date).trim() || asStr(metaRaw.date).trim();
  if (!date) return null;

  const dayOfWeek = asStr(metaRaw.dayOfWeek).trim() || getGujaratiDaySafe(date);
  const rowsRaw = Array.isArray(p.rows) ? p.rows : [];
  const rows =
    rowsRaw.length > 0
      ? rowsRaw.map((r, idx) => sanitizeLessonPlanRow(r, idx + 1))
      : buildEmptyRows();

  const previousSkipNotes = sanitizeStringArray(p.previousSkipNotes);
  const specialEvent = sanitizeSpecialEvent(p.specialEvent, date);

  return {
    date,
    meta: {
      date,
      dayOfWeek,
      teacherName: asStr(metaRaw.teacherName),
      schoolName: asStr(metaRaw.schoolName),
    },
    rows,
    ...(previousSkipNotes ? { previousSkipNotes } : {}),
    ...(specialEvent ? { specialEvent } : {}),
  };
}

export function sanitizeSavedPlans(raw: unknown): SavedLessonPlan[] {
  if (!Array.isArray(raw)) return [];
  const out: SavedLessonPlan[] = [];
  for (const item of raw) {
    const clean = sanitizeLessonPlan(item);
    if (clean) out.push(clean);
  }
  return out;
}

export function getGujaratiDaySafe(dateStr: string): string {
  const safe = asStr(dateStr).trim();
  if (!safe) return "";
  const parts = safe.split("-").map(Number);
  if (parts.length !== 3) return "";
  const d = new Date(parts[0], parts[1] - 1, parts[2]);
  if (isNaN(d.getTime())) return "";
  return GUJARATI_DAYS[d.getDay()] || "";
}

/** Formats YYYY-MM-DD to DD/MM (compact note format like "05/08") */
export function formatShortDate(dateStr: string): string {
  if (!dateStr) return "";
  const parts = dateStr.split("-");
  if (parts.length !== 3) return dateStr;
  return `${parts[2]}/${parts[1]}`;
}

/** Formats YYYY-MM-DD to DD/MM/YYYY */
export function formatFullDate(dateStr: string): string {
  if (!dateStr) return "";
  const parts = dateStr.split("-");
  if (parts.length !== 3) return dateStr;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

/** Formats a single day or range note: "05/08 : CL" or "05/08 થી 07/08 : XYZ તાલીમ" */
export function formatSkipNoteRange(startDate: string, endDate: string | undefined, label: string): string {
  const cleanLabel = (label || "").trim() || "રજા";
  if (!endDate || endDate === startDate) {
    return `${formatShortDate(startDate)} : ${cleanLabel}`;
  }
  return `${formatShortDate(startDate)} થી ${formatShortDate(endDate)} : ${cleanLabel}`;
}

/** Returns YYYY-MM-DD dates from start to end inclusive (max 366 days guard) */
export function enumerateDatesInclusive(startDate: string, endDate?: string): string[] {
  const end = endDate && endDate >= startDate ? endDate : startDate;
  const sp = startDate.split("-").map(Number);
  const ep = end.split("-").map(Number);
  if (sp.length !== 3 || ep.length !== 3) return [startDate];

  const cur = new Date(sp[0], sp[1] - 1, sp[2]);
  const last = new Date(ep[0], ep[1] - 1, ep[2]);
  if (isNaN(cur.getTime()) || isNaN(last.getTime())) return [startDate];

  const out: string[] = [];
  for (let i = 0; i < 366 && cur <= last; i++) {
    const y = cur.getFullYear();
    const m = String(cur.getMonth() + 1).padStart(2, "0");
    const d = String(cur.getDate()).padStart(2, "0");
    out.push(`${y}-${m}-${d}`);
    cur.setDate(cur.getDate() + 1);
  }
  return out;
}

export interface SkipDayEntry {
  date: string;
  category: SpecialEventType;
  title: string;
}

/** Checks if dateB is immediately the next calendar day after dateA (or only separated by Sunday) */
function isConsecutiveOrAcrossSunday(dateA: string, dateB: string): boolean {
  const pa = dateA.split("-").map(Number);
  const pb = dateB.split("-").map(Number);
  if (pa.length !== 3 || pb.length !== 3) return false;
  const a = new Date(pa[0], pa[1] - 1, pa[2]);
  const b = new Date(pb[0], pb[1] - 1, pb[2]);
  const diffDays = Math.round((b.getTime() - a.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays === 1) return true;
  if (diffDays === 2) {
    const mid = new Date(a);
    mid.setDate(mid.getDate() + 1);
    return mid.getDay() === 0; // Sunday between Saturday and Monday
  }
  return false;
}

/**
 * Collapses consecutive skip days sharing the same category+title into clean compact labels:
 * e.g., ["05/08 : CL", "06/08 થી 08/08 : XYZ તાલીમ"]
 */
export function groupConsecutiveSkipEntries(entries: SkipDayEntry[]): string[] {
  if (!entries.length) return [];
  const sorted = [...entries].sort((a, b) => a.date.localeCompare(b.date));
  const groups: Array<{ start: string; end: string; category: SpecialEventType; title: string }> = [];

  for (const item of sorted) {
    const label = (item.title || "").trim() || EVENT_CATEGORY_LABELS[item.category] || "રજા";
    const last = groups[groups.length - 1];
    if (
      last &&
      last.category === item.category &&
      last.title === label &&
      isConsecutiveOrAcrossSunday(last.end, item.date)
    ) {
      last.end = item.date;
    } else {
      groups.push({ start: item.date, end: item.date, category: item.category, title: label });
    }
  }

  return groups.map((g) => formatSkipNoteRange(g.start, g.end, g.title));
}

export function isTrainingPlan(plan?: SavedLessonPlan | null): boolean {
  if (!plan || typeof plan !== "object") return false;
  if (plan.specialEvent?.category === "Training") return true;
  const rows = Array.isArray(plan.rows) ? plan.rows : [];
  const subj = asStr(rows[0]?.subject);
  return subj.includes("તાલીમ") || subj.toLowerCase().includes("training");
}

/**
 * Detects legacy plans where training/holiday/leave was repeated in all 8 rows,
 * returning a clean SpecialDayEvent so print/PDF renders ONE big banner instead of 8 repeated rows.
 */
export function resolveSpecialEventForDisplay(plan?: SavedLessonPlan | null): SpecialDayEvent | null {
  if (!plan || typeof plan !== "object") return null;
  if (plan.specialEvent && typeof plan.specialEvent === "object") {
    return sanitizeSpecialEvent(plan.specialEvent, asStr(plan.date));
  }

  const rows = Array.isArray(plan.rows) ? plan.rows : [];
  const firstSubj = asStr(rows[0]?.subject).trim();
  if (!firstSubj) return null;

  const allSameNonTeaching =
    rows.length > 0 &&
    rows.every((r) => asStr(r?.subject).trim() === firstSubj);

  if (!allSameNonTeaching) return null;

  if (firstSubj.includes("તાલીમ") || firstSubj.toLowerCase().includes("training")) {
    const clean = firstSubj.replace(/^તાલીમ\s*\(Training\)\s*:?\s*/i, "").trim();
    return {
      startDate: asStr(plan.date),
      category: "Training",
      title: clean || "તાલીમ (Training)",
    };
  }
  if (firstSubj.includes("સાપ્તાહિક રજા")) {
    return { startDate: asStr(plan.date), category: "Holiday", title: "સાપ્તાહિક રજા (રવિવાર)" };
  }
  if (firstSubj.includes("જાહેર રજા")) {
    return {
      startDate: asStr(plan.date),
      category: "Holiday",
      title: firstSubj.replace(/^જાહેર રજા\s*:?\s*/, "").trim() || "જાહેર રજા",
    };
  }
  if (firstSubj.includes("શિક્ષક રજા")) {
    return {
      startDate: asStr(plan.date),
      category: "CL",
      title: firstSubj.replace(/^શિક્ષક રજા\s*:?\s*/, "").trim() || "CL",
    };
  }
  return null;
}

export function isNonTeachingPlan(plan?: SavedLessonPlan | null): boolean {
  if (!plan || typeof plan !== "object") return false;
  if (plan.specialEvent && typeof plan.specialEvent === "object") return true;
  if (asStr(plan.meta?.dayOfWeek) === "રવિવાર") return true;
  const rows = Array.isArray(plan.rows) ? plan.rows : [];
  const subj = asStr(rows[0]?.subject);
  return (
    subj.includes("સાપ્તાહિક રજા") ||
    subj.includes("જાહેર રજા") ||
    subj.includes("શિક્ષક રજા") ||
    subj.includes("તાલીમ") ||
    subj.toLowerCase().includes("training")
  );
}

export function hasAnyTeachingContent(rows: unknown): boolean {
  if (!Array.isArray(rows)) return false;
  return rows.some((r) => {
    if (!r || typeof r !== "object") return false;
    const row = r as Partial<LessonPlanRow>;
    const subj = asStr(row.subject).trim();
    const chap = asStr(row.chapter).trim();
    const top = asStr(row.topic).trim();
    return !!(
      (subj &&
        !subj.includes("સાપ્તાહિક રજા") &&
        !subj.includes("જાહેર રજા") &&
        !subj.includes("શિક્ષક રજા") &&
        !subj.includes("તાલીમ") &&
        !subj.toLowerCase().includes("training")) ||
      chap ||
      top
    );
  });
}

/** True when a SavedLessonPlan has real saved content (either teaching rows or a special event banner). */
export function hasPrintableContent(plan?: SavedLessonPlan | null): boolean {
  if (!plan || typeof plan !== "object") return false;
  if (plan.specialEvent && typeof plan.specialEvent === "object") return true;
  if (resolveSpecialEventForDisplay(plan)) return true;
  return hasAnyTeachingContent(plan.rows);
}

export function buildEmptyRows(): LessonPlanRow[] {
  return Array.from({ length: 8 }, (_, idx) => ({
    periodNo: idx + 1,
    standard: "",
    subject: "",
    chapter: "",
    topic: "",
    learningOutcome: "",
    teachingAid: "",
    homework: "",
    teachingTime: "",
    isManualMode: false,
  }));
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

/**
 * Returns clean EMPTY 8 rows so Training/Exam/Holiday is NEVER repeated across all 8 periods.
 * The event text is stored once in `plan.specialEvent` and rendered as a single big banner.
 */
export function buildTrainingRows(_note?: string): LessonPlanRow[] {
  return buildEmptyRows();
}

export interface ShiftTrainingResult {
  updatedPlans: SavedLessonPlan[];
  trainingPlan: SavedLessonPlan;
  movedToDate: string | null;
  shiftedDaysCount: number;
  movedRows: LessonPlanRow[] | null;
  noteAdded: string;
}

/**
 * Marks `targetDate` (or range `targetDate..endDate`) as a special event (Training, Exam, Duty, CL, Holiday, Other)
 * and shifts teaching plans forward to the next available working day(s) without losing any topics.
 *
 * - mode: `"note_on_next_day"` (default) → does NOT create a dedicated blank/event page; adds a compact note
 *   like `"05/08 : CL"` or `"05/08 થી 07/08 : XYZ તાલીમ"` at the top of the next working day's plan.
 * - mode: `"dedicated_page"` → creates ONE big-text full-page banner (no 8-row repetition!) and also keeps
 *   a range label like `"તા. 05/08/2026 થી 07/08/2026 સુધી — XYZ તાલીમ"`.
 */
export function markTrainingAndShiftPlans(params: {
  plans: SavedLessonPlan[];
  targetDate: string;
  endDate?: string;
  targetRowsOverride?: LessonPlanRow[];
  targetMeta: LessonPlanMeta;
  trainingNote: string;
  category?: SpecialEventType;
  mode?: "note_on_next_day" | "dedicated_page";
  skipDates: Set<string>;
  sortOrder?: "asc" | "desc";
}): ShiftTrainingResult {
  const {
    plans,
    targetDate,
    endDate,
    targetRowsOverride,
    targetMeta,
    trainingNote,
    category = "Training",
    mode = "note_on_next_day",
    skipDates,
    sortOrder = "desc",
  } = params;

  const cleanEnd = endDate && endDate >= targetDate ? endDate : targetDate;
  const eventDates = enumerateDatesInclusive(targetDate, cleanEnd);
  const categoryLabel = EVENT_CATEGORY_LABELS[category] || "તાલીમ";
  const cleanTitle = (trainingNote || "").trim() || categoryLabel;
  const noteAdded = formatSkipNoteRange(targetDate, cleanEnd, cleanTitle);

  const planMap = new Map<string, SavedLessonPlan>();
  sanitizeSavedPlans(plans).forEach((p) =>
    planMap.set(p.date, {
      ...p,
      meta: { ...p.meta },
      rows: p.rows.map((r) => ({ ...r })),
      previousSkipNotes: p.previousSkipNotes ? [...p.previousSkipNotes] : undefined,
      specialEvent: p.specialEvent ? { ...p.specialEvent } : undefined,
    })
  );

  // Collect all teaching rows displaced by this single day or multi-day range
  const displacedTeachingQueue: LessonPlanRow[][] = [];
  for (const d of eventDates) {
    const existing = planMap.get(d);
    const sourceRows =
      d === targetDate && targetRowsOverride
        ? targetRowsOverride.map((r) => ({ ...r }))
        : existing
        ? existing.rows.map((r) => ({ ...r }))
        : [];
    const isTeaching =
      (!existing || !isNonTeachingPlan(existing) || (d === targetDate && !!targetRowsOverride)) &&
      hasAnyTeachingContent(sourceRows);
    if (isTeaching) {
      displacedTeachingQueue.push(sourceRows.map((r, idx) => ({ ...r, periodNo: r.periodNo || idx + 1 })));
    }
  }

  const eventObj: SpecialDayEvent = {
    startDate: targetDate,
    endDate: cleanEnd !== targetDate ? cleanEnd : undefined,
    category,
    title: cleanTitle,
  };

  const trainingPlan: SavedLessonPlan = {
    date: targetDate,
    meta: {
      ...targetMeta,
      date: targetDate,
      dayOfWeek: getGujaratiDaySafe(targetDate) || targetMeta.dayOfWeek,
    },
    rows: buildEmptyRows(),
    specialEvent: eventObj,
  };

  // Remove or replace eventDates depending on mode
  if (mode === "dedicated_page") {
    // Store ONE combined multi-day banner page on startDate; remove duplicate inner day pages
    for (const d of eventDates) {
      if (d === targetDate) {
        planMap.set(d, trainingPlan);
      } else {
        planMap.delete(d);
      }
    }
  } else {
    // note_on_next_day: do NOT waste dedicated pages for skipped days
    for (const d of eventDates) {
      planMap.delete(d);
    }
  }

  const blocked = new Set<string>(skipDates);
  eventDates.forEach((d) => blocked.add(d));
  planMap.forEach((p, d) => {
    if (isNonTeachingPlan(p)) {
      blocked.add(d);
    }
  });

  // Always find the very next active working day after cleanEnd to attach the compact note
  const firstNextWorkingDate = getNextWorkingDateStr(cleanEnd, blocked);

  let movedToDate: string | null = null;
  let movedRows: LessonPlanRow[] | null = null;
  let shiftedDaysCount = 0;

  if (displacedTeachingQueue.length > 0) {
    movedRows = displacedTeachingQueue[0];
    const carryQueue = [...displacedTeachingQueue];
    let cursorDate = cleanEnd;

    for (let step = 0; step < 365 && carryQueue.length > 0; step++) {
      const nextDate = getNextWorkingDateStr(cursorDate, blocked);
      if (nextDate === cursorDate) break;

      if (!movedToDate) movedToDate = nextDate;
      shiftedDaysCount++;

      const carryRows = carryQueue.shift()!;
      const occupant = planMap.get(nextDate);
      const existingNotes = occupant?.previousSkipNotes ? [...occupant.previousSkipNotes] : [];

      if (nextDate === firstNextWorkingDate && mode === "note_on_next_day" && !existingNotes.includes(noteAdded)) {
        existingNotes.push(noteAdded);
      }

      const nextPlan: SavedLessonPlan = {
        date: nextDate,
        meta: {
          ...targetMeta,
          date: nextDate,
          dayOfWeek: getGujaratiDaySafe(nextDate),
        },
        rows: carryRows.map((r, idx) => ({ ...r, periodNo: idx + 1 })),
        ...(existingNotes.length > 0 ? { previousSkipNotes: existingNotes } : {}),
      };

      planMap.set(nextDate, nextPlan);

      if (occupant && !isNonTeachingPlan(occupant) && hasAnyTeachingContent(occupant.rows)) {
        carryQueue.push(occupant.rows.map((r) => ({ ...r })));
      }
      cursorDate = nextDate;
    }
  } else if (mode === "note_on_next_day" && firstNextWorkingDate !== cleanEnd) {
    // No teaching rows were on the skipped day, still attach compact note to existing next day's plan if it exists
    const nextOccupant = planMap.get(firstNextWorkingDate);
    if (nextOccupant && !isNonTeachingPlan(nextOccupant)) {
      const existingNotes = nextOccupant.previousSkipNotes ? [...nextOccupant.previousSkipNotes] : [];
      if (!existingNotes.includes(noteAdded)) {
        existingNotes.push(noteAdded);
      }
      planMap.set(firstNextWorkingDate, {
        ...nextOccupant,
        previousSkipNotes: existingNotes,
      });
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
    noteAdded,
  };
}

/**
 * Helper to record a Training/Event date(s) in localStorage so Monthly Planner also remembers it.
 */
export function saveTrainingLeaveRecord(
  dateStr: string,
  note: string,
  endDate?: string,
  leaveType: TeacherLeaveRecord["leaveType"] = "Training"
): TeacherLeaveRecord[] {
  const storageKey = "lp_teacher_leaves_2026";
  let existing: TeacherLeaveRecord[] = [];
  try {
    const raw = localStorage.getItem(storageKey);
    if (raw) {
      const parsed = JSON.parse(raw);
      existing = Array.isArray(parsed)
        ? parsed.filter((l): l is TeacherLeaveRecord => !!l && typeof l === "object" && typeof l.date === "string")
        : [];
    }
  } catch {
    existing = [];
  }

  const dates = enumerateDatesInclusive(dateStr, endDate);
  const dateSet = new Set(dates);
  const filtered = existing.filter((l) => !dateSet.has(l.date));
  const additions: TeacherLeaveRecord[] = dates.map((d) => ({
    date: d,
    leaveType,
    reason: (note || "Training / તાલીમ").trim(),
  }));

  const updated: TeacherLeaveRecord[] = [...filtered, ...additions].sort((a, b) =>
    a.date.localeCompare(b.date)
  );

  try {
    localStorage.setItem(storageKey, JSON.stringify(updated));
  } catch {
    // ignore storage errors
  }
  return updated;
}
