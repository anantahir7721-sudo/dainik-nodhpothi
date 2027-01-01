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
        const type =
          s.type === "subject" || s.type === "office" || s.type === "other"
            ? s.type
            : "free";
        return {
          type,
          value: typeof s.value === "string" ? s.value : "",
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
  if (slot.type === "free") return false;
  if (slot.type === "subject") return !!slot.value.trim();
  return true; // office or other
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
    const subjectCount = slots.filter((s) => s?.type === "subject" && !!s.value.trim()).length;
    const isConfirmedFree = assignedCount === 0 && freeSet.has(day);
    const isDone = assignedCount > 0 || isConfirmedFree;

    totalAssignedSlots += assignedCount;
    totalSubjectSlots += subjectCount;
    if (!isDone) {
      missingDays.push(day);
    }

    return {
      day,
      shortLabel: SHORT_DAY_LABELS[day] || day,
      assignedCount,
      subjectCount,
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
  allowedSubjects?: string[]
): LessonPlanRow[] {
  const slots = Array.isArray(timetable?.[dayOfWeek]) ? timetable[dayOfWeek] : [];
  const allowedSet =
    Array.isArray(allowedSubjects) && allowedSubjects.length > 0
      ? new Set(allowedSubjects)
      : null;

  return Array.from({ length: 8 }, (_, idx) => {
    const slot = slots[idx];
    const base: LessonPlanRow = {
      periodNo: idx + 1,
      standard: slot?.standard?.trim() ? slot.standard : "9",
      subject: "",
      chapter: "",
      topic: "",
      learningOutcome: "",
      teachingAid: "",
      homework: "",
      isManualMode: false,
    };
    if (!slot || slot.type === "free") {
      return base;
    }
    if (slot.type === "subject" && slot.value.trim()) {
      const subj = slot.value.trim();
      if (allowedSet && !allowedSet.has(subj) && subj !== "અન્ય") {
        return base;
      }
      return {
        ...base,
        subject: subj,
      };
    }
    // office or other
    return {
      ...base,
      subject: "અન્ય",
      chapter: "અન્ય શૈક્ષણિક/વહીવટી પ્રવૃત્તિઓ",
      topic: slot.value.trim() || (slot.type === "office" ? "ઓફિસ વર્ક" : "અન્ય પ્રવૃત્તિ"),
      isManualMode: true,
    };
  });
}
