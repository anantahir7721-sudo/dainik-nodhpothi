export interface LessonPlanRow {
  periodNo: number;       // 1 to 8
  standard: string;       // Grade / Class, default "9"
  subject: string;        // Subject, e.g., "ગણિત"
  chapter: string;        // Lesson / Chapter
  topic: string;          // Selected Topic
  learningOutcome: string;// Auto-populated learning outcome
  teachingAid: string;    // Selectable or pre-selected Teaching Aid
  homework: string;       // Auto-populated Homework
  teachingTime?: string;   // Estimated time/periods required to teach this topic (e.g. "૨ તાસ")
  isManualMode?: boolean;  // Flags if user wants to override with manual typing
  isMerged?: boolean;      // True when multiple topics were combined to finish course on time
}

export interface LessonPlanMeta {
  date: string;          // YYYY-MM-DD
  dayOfWeek: string;     // Day of week in Gujarati, e.g., "બુધવાર"
  teacherName: string;   // Optional/Customizable Teacher's name
  schoolName: string;    // Optional/Customizable School's name
}

export interface DatabaseRow {
  Standard: string;
  Subject: string;
  Chapter: string;
  Topic: string;
  Learning_Outcome: string;
  Teaching_Aid: string;
  Homework: string;
  Teaching_Time?: string; // Estimated teaching time (e.g., "૨ તાસ" or "૩૦ મિનિટ")
  Priority?: "core" | "standard" | "revision"; // Priority hint for flexible catch-up scheduling
  Can_Merge?: boolean;    // Whether this topic can safely be combined with adjacent topics after a leave
}

export type SpecialEventType =
  | "Training"
  | "Exam"
  | "Duty"
  | "Holiday"
  | "CL"
  | "Event"
  | "Other";

export interface SpecialDayEvent {
  startDate: string; // YYYY-MM-DD
  endDate?: string;  // YYYY-MM-DD (optional for multi-day ranges)
  category: SpecialEventType;
  title: string;     // e.g. "XYZ તાલીમ", "દ્વિતીય પરીક્ષા", "CL"
}

export interface SavedLessonPlan {
  date: string;
  meta: LessonPlanMeta;
  rows: LessonPlanRow[];
  /** Compact notes shown at the top of this day's plan for previous skipped days (e.g. "05/08 : CL") */
  previousSkipNotes?: string[];
  /** When set, renders ONE big full-area banner instead of repeating text in all 8 periods */
  specialEvent?: SpecialDayEvent;
}

export interface UserSession {
  phone: string;
  name: string;
  schoolName: string;
  subjects: string[];
  status: "pending" | "approved" | "rejected";
  sessionId: string;
}

export interface WeeklyPeriod {
  type: "subject" | "office" | "other" | "free";
  value: string; // subject name or descriptive task name
  standard: string; // e.g., "9"
}

export interface WeeklyTimetable {
  // mapped from Day Name in Gujarati (e.g. "સોમવાર") to 8 periods
  [dayName: string]: WeeklyPeriod[];
}
