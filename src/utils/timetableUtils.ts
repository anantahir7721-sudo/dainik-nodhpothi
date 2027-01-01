import { LessonPlanRow, WeeklyTimetable, WeeklyPeriod } from "../types";

export const WORKING_DAYS = [
  "સોમવાર",
  "મંગળવાર",
  "બુધવાર",
  "ગુરુવાર",
  "શુક્રવાર",
  "શનિવાર",
] as const;

export const SHORT_DAY_LABELS: Record<string, string> = {
  "સોમવાર": "સોમ",
  "મંગળવાર": "મંગળ",
  "બુધવાર": "બુધ",
  "ગુરુવાર": "ગુરુ",
  "શુક્રવાર": "શુક્ર",
  "શનિવાર": "શનિ",
};

export const TIMETABLE_STORAGE_KEY = "lp_master_timetable_v1";
export const CONFIRMED_FREE_DAYS_KEY = "lp_timetable_confirmed_days_v1";

export const FREE_PERIOD_SUBJECT = "અન્ય";
export const FREE_PERIOD_CHAPTER = "અન્ય વહીવટી અને શૈક્ષણિક કામગીરી";

export const FREE_PERIOD_TASKS: string[] = [
  "નોટબુક અને સ્વાધ્યાય પોથી તપાસવી",
  "ઓફિસ વર્ક અને ફાઈલિંગ",
  "ઓનલાઇન ડેટા એન્ટ્રી અને પોર્ટલ કામગીરી",
  "વિદ્યાર્થી હાજરી અને દફતર નોંધણી",
  "શિષ્યવૃત્તિ યાદી અને વહીવટી કામગીરી",
  "Udice+ રજિસ્ટર નોંધણી",
  "લાઇબ્રેરી / વાંચન માર્ગદર્શન",
  "પાઠ આયોજન અને મૂલ્યાંકન કામગીરી",
  "પ્રયોગશાળા / શૈક્ષણિક સાધન તૈયારી",
  "ઉપચારાત્મક શિક્ષણ / વિદ્યાર્થી માર્ગદર્શન",
  "સહ-શૈક્ષણિક પ્રવૃત્તિ આયોજન",
];

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h >>> 0);
}

/**
 * Generates a realistic administrative/educational row for any free period.
 * Uses a deterministic hash over date + period + jitter to vary tasks smoothly
 * without repeating the same task on the same day.
 */
export function buildRandomFreePeriodRow(
  periodNo: number,
  seedKey: string,
  avoidTopics?: Set<string>
): LessonPlanRow {
  const pool =
    avoidTopics && avoidTopics.size < FREE_PERIOD_TASKS.length
      ? FREE_PERIOD_TASKS.filter((t) => !avoidTopics.has(t))
      : FREE_PERIOD_TASKS;
  const idx = hashString(`${seedKey}-${periodNo}`) % pool.length;
  const chosenTopic = pool[idx];
  if (avoidTopics) {
    avoidTopics.add(chosenTopic);
  }

  return {
    periodNo,
    standard: "",
    subject: FREE_PERIOD_SUBJECT,
    chapter: FREE_PERIOD_CHAPTER,
    topic: chosenTopic,
    learningOutcome: "શાળા વહીવટી અને શૈક્ષણિક કામગીરી સુચારુ રીતે પૂર્ણ થાય છે.",
    teachingAid: "નોંધપોથી / રજિસ્ટર",
    homework: "—",
    teachingTime: "૩૫ મિનિટ",
    isManualMode: true,
  };
}

export function createEmptyWeeklyTimetable(): WeeklyTimetable {
  const initial: WeeklyTimetable = {};
  WORKING_DAYS.forEach((day) => {
    initial[day] = Array.from({ length: 8 }, () => ({
      type: "free",
      value: "",
      standard: "9",
    }));
  });
  return initial;
}

export function sanitizeTimetable(raw: unknown): WeeklyTimetable {
  const base = createEmptyWeeklyTimetable();
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return base;
  }
  const source = raw as Record<string, unknown>;
  WORKING_DAYS.forEach((day) => {
    const slots = source[day];
    if (Array.isArray(slots)) {
      base[day] = Array.from({ length: 8 }, (_, idx) => {
        const s = slots[idx] as Partial<WeeklyPeriod> | undefined;
        if (!s || typeof s !== "object") {
          return { type: "free", value: "", standard: "9" };
        }
        // Only two states: "subject" or "free" (legacy office/other collapse into free auto-fill)
        const isSubject = s.type === "subject" && typeof s.value === "string" && !!s.value.trim();
        return {
          type: isSubject ? "subject" : "free",
          value: isSubject && typeof s.value === "string" ? s.value.trim() : "",
          standard: typeof s.standard === "string" && s.standard.trim() ? s.standard : "9",
        };
      });
    }
  });
  return base;
}

export function loadMasterTimetable(): WeeklyTimetable {
  try {
    const saved =
      typeof localStorage !== "undefined" ? localStorage.getItem(TIMETABLE_STORAGE_KEY) : null;
    if (saved) {
      return sanitizeTimetable(JSON.parse(saved));
    }
  } catch {
    // ignore corrupt storage
  }
  return createEmptyWeeklyTimetable();
}

export function saveMasterTimetable(tt: WeeklyTimetable): void {
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.setItem(TIMETABLE_STORAGE_KEY, JSON.stringify(sanitizeTimetable(tt)));
    }
  } catch {
    // ignore storage quota errors
  }
}

export function loadConfirmedFreeDays(): string[] {
  try {
    const saved =
      typeof localStorage !== "undefined"
        ? localStorage.getItem(CONFIRMED_FREE_DAYS_KEY)
        : null;
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) {
        return Array.from(
          new Set(
            parsed.filter(
              (d): d is string =>
                typeof d === "string" && (WORKING_DAYS as readonly string[]).includes(d)
            )
          )
        );
      }
    }
  } catch {
    // ignore corrupt storage
  }
  return [];
}

export function saveConfirmedFreeDays(days: string[]): void {
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.setItem(CONFIRMED_FREE_DAYS_KEY, JSON.stringify(days));
    }
  } catch {
    // ignore
  }
}

export interface DayTimetableStatus {
  day: string;
  shortLabel: string;
  assignedCount: number;
  subjectCount: number;
  isConfirmedFree: boolean;
  isDone: boolean;
}

export interface WeeklyTimetableStatus {
  days: DayTimetableStatus[];
  completedDaysCount: number;
  totalWorkingDays: number;
  totalAssignedSlots: number;
  totalSubjectSlots: number;
  missingDays: string[];
  isWeekComplete: boolean;
}

export function isSlotAssigned(slot: WeeklyPeriod | undefined): boolean {
  if (!slot) return false;
  return slot.type === "subject" && !!slot.value.trim();
}

export function analyzeWeeklyTimetable(
  timetable: WeeklyTimetable,
  confirmedFreeDays: string[] = []
): WeeklyTimetableStatus {
  const freeSet = new Set(confirmedFreeDays);
  let totalAssignedSlots = 0;
  let totalSubjectSlots = 0;
  const missingDays: string[] = [];

  const days: DayTimetableStatus[] = WORKING_DAYS.map((day) => {
    const slots = Array.isArray(timetable?.[day]) ? timetable[day] : [];
    const assignedCount = slots.filter(isSlotAssigned).length;
    const isConfirmedFree = assignedCount === 0 && freeSet.has(day);
    const isDone = assignedCount > 0 || isConfirmedFree;

    totalAssignedSlots += assignedCount;
    totalSubjectSlots += assignedCount;
    if (!isDone) {
      missingDays.push(day);
    }

    return {
      day,
      shortLabel: SHORT_DAY_LABELS[day] || day,
      assignedCount,
      subjectCount: assignedCount,
      isConfirmedFree,
      isDone,
    };
  });

  const completedDaysCount = WORKING_DAYS.length - missingDays.length;
  return {
    days,
    completedDaysCount,
    totalWorkingDays: WORKING_DAYS.length,
    totalAssignedSlots,
    totalSubjectSlots,
    missingDays,
    isWeekComplete: missingDays.length === 0,
  };
}

export function buildRowsFromTimetable(
  timetable: WeeklyTimetable,
  dayOfWeek: string,
  allowedSubjects?: string[],
  dateSeed?: string
): LessonPlanRow[] {
  const slots = Array.isArray(timetable?.[dayOfWeek]) ? timetable[dayOfWeek] : [];
  const allowedSet =
    Array.isArray(allowedSubjects) && allowedSubjects.length > 0
      ? new Set(allowedSubjects)
      : null;
  const usedFreeTopics = new Set<string>();
  const seedBase = dateSeed || dayOfWeek || "day";

  return Array.from({ length: 8 }, (_, idx) => {
    const slot = slots[idx];
    if (slot && slot.type === "subject" && slot.value.trim()) {
      const subj = slot.value.trim();
      if (!allowedSet || allowedSet.has(subj) || subj === FREE_PERIOD_SUBJECT) {
        return {
          periodNo: idx + 1,
          standard: slot.standard?.trim() ? slot.standard : "9",
          subject: subj,
          chapter: "",
          topic: "",
          learningOutcome: "",
          teachingAid: "",
          homework: "",
          isManualMode: false,
        };
      }
    }
    // Every free/empty period is auto-filled with "અન્ય વહીવટી અને શૈક્ષણિક કામગીરી" + varied random task
    return buildRandomFreePeriodRow(idx + 1, `${seedBase}-p${idx + 1}`, usedFreeTopics);
  });
}
