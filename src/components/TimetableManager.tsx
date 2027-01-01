import React, { useState } from "react";
import {
  CheckCircle2,
  Circle,
  Clock,
  Copy,
  ArrowRight,
  RotateCcw,
  Table2,
  LayoutList,
  Info,
} from "lucide-react";
import { WeeklyPeriod, WeeklyTimetable } from "../types";
import {
  WORKING_DAYS,
  SHORT_DAY_LABELS,
  analyzeWeeklyTimetable,
  isSlotAssigned,
  FREE_PERIOD_CHAPTER,
} from "../utils/timetableUtils";

interface TimetableManagerProps {
  timetable: WeeklyTimetable;
  confirmedFreeDays: string[];
  onTimetableChange: (next: WeeklyTimetable) => void;
  onConfirmedFreeDaysChange: (next: string[]) => void;
  availableSubjects: string[];
  standards: string[];
  onProceedToPlanning: () => void;
  onShowNotice?: (msg: { type: "success" | "info" | "error"; msg: string }) => void;
}

export const TimetableManager: React.FC<TimetableManagerProps> = ({
  timetable,
  confirmedFreeDays,
  onTimetableChange,
  onConfirmedFreeDaysChange,
  availableSubjects,
  standards,
  onProceedToPlanning,
  onShowNotice,
}) => {
  const status = analyzeWeeklyTimetable(timetable, confirmedFreeDays);
  // Default directly to the full-week editable table as requested
  const [viewMode, setViewMode] = useState<"table" | "day">("table");
  const [selectedDay, setSelectedDay] = useState<string>(
    status.missingDays[0] || WORKING_DAYS[0]
  );
  const [copyFromDay, setCopyFromDay] = useState<string>("સોમવાર");
  const [copyToTarget, setCopyToTarget] = useState<string>("મંગળવાર");

  const getDaySlots = (day: string): WeeklyPeriod[] => {
    const existing = timetable[day];
    return Array.from({ length: 8 }, (_, idx) => {
      const s = existing?.[idx];
      if (s && s.type === "subject" && s.value.trim()) {
        return {
          type: "subject",
          value: s.value,
          standard: s.standard || "9",
        };
      }
      return {
        type: "free",
        value: "",
        standard: s?.standard || "9",
      };
    });
  };

  const updateCell = (
    day: string,
    periodIndex: number,
    subject: string,
    standard?: string
  ) => {
    const daySlots = getDaySlots(day);
    const cur = daySlots[periodIndex];
    const trimmed = subject.trim();
    const nextSlot: WeeklyPeriod = trimmed
      ? {
          type: "subject",
          value: trimmed,
          standard: standard ?? (cur.standard || "9"),
        }
      : {
          type: "free",
          value: "",
          standard: standard ?? (cur.standard || "9"),
        };

    const nextSlots = daySlots.map((s, idx) => (idx === periodIndex ? nextSlot : s));
    onTimetableChange({
      ...timetable,
      [day]: nextSlots,
    });

    if (confirmedFreeDays.includes(day) && nextSlots.some(isSlotAssigned)) {
      onConfirmedFreeDaysChange(confirmedFreeDays.filter((d) => d !== day));
    }
  };

  const copySchedule = (fromDay: string, toTarget: string) => {
    const sourceSlots = getDaySlots(fromDay);
    if (!sourceSlots.some(isSlotAssigned)) {
      if (onShowNotice) {
        onShowNotice({
          type: "info",
          msg: `${fromDay} માં હજુ કોઈ વિષય તાસ પસંદ કરેલ નથી.`,
        });
      }
      return;
    }

    const targets =
      toTarget === "ALL"
        ? WORKING_DAYS.filter((d) => d !== fromDay)
        : [toTarget].filter((d) => d !== fromDay);

    if (targets.length === 0) {
      if (onShowNotice) {
        onShowNotice({
          type: "info",
          msg: "કોપી કરવા માટે અલગ દિવસ પસંદ કરો.",
        });
      }
      return;
    }

    const nextTimetable: WeeklyTimetable = { ...timetable };
    let nextFreeDays = [...confirmedFreeDays];
    targets.forEach((t) => {
      nextTimetable[t] = sourceSlots.map((s) => ({ ...s }));
      nextFreeDays = nextFreeDays.filter((d) => d !== t);
    });

    onTimetableChange(nextTimetable);
    if (nextFreeDays.length !== confirmedFreeDays.length) {
      onConfirmedFreeDaysChange(nextFreeDays);
    }

    if (onShowNotice) {
      onShowNotice({
        type: "success",
        msg:
          toTarget === "ALL"
            ? `${fromDay} નું ટાઇમ-ટેબલ આખા અઠવાડિયામાં કોપી થઈ ગયું! હવે જરૂર મુજબ ફેરફાર કરી શકો છો.`
            : `${fromDay} નું ટાઇમ-ટેબલ ${toTarget} માં કોપી થઈ ગયું! હવે જરૂર મુજબ ફેરફાર કરી શકો છો.`,
      });
    }
  };

  const toggleConfirmedFreeDay = (day: string) => {
    const hasSlots = getDaySlots(day).some(isSlotAssigned);
    if (hasSlots) return;
    if (confirmedFreeDays.includes(day)) {
      onConfirmedFreeDaysChange(confirmedFreeDays.filter((d) => d !== day));
    } else {
      onConfirmedFreeDaysChange([...confirmedFreeDays, day]);
    }
  };

  const clearDay = (day: string) => {
    onTimetableChange({
      ...timetable,
      [day]: Array.from({ length: 8 }, () => ({
        type: "free" as const,
        value: "",
        standard: "9",
      })),
    });
  };

  const cleanSubjects = availableSubjects.filter((s) => s && s !== "અન્ય");

  return (
    <div className="w-full max-w-6xl mx-auto space-y-4 no-print">
      {/* Header + Live Completion Bar */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 p-4 sm:p-5 space-y-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-slate-100 font-display flex items-center gap-2">
              <Clock className="w-5 h-5 text-indigo-600 dark:text-indigo-400 shrink-0" />
              સાપ્તાહિક ટાઇમ-ટેબલ (સોમ થી શનિ)
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-0.5">
              દરેક ખાનામાં સીધું <strong>વિષય અને ધોરણ</strong> પસંદ કરો — બાકીના ખાલી તાસમાં આપમેળે &quot;{FREE_PERIOD_CHAPTER}&quot; માંથી અલગ-અલગ કામ ભરાશે.
            </p>
          </div>

          <div className="inline-flex self-start sm:self-auto rounded-xl bg-slate-100 dark:bg-slate-800 p-1 border border-slate-200 dark:border-slate-700 shrink-0">
            <button
              type="button"
              onClick={() => setViewMode("table")}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold min-h-[38px] cursor-pointer transition whitespace-nowrap ${
                viewMode === "table"
                  ? "bg-white dark:bg-slate-900 text-indigo-700 dark:text-indigo-300 shadow-xs"
                  : "text-slate-600 dark:text-slate-400"
              }`}
            >
              <Table2 className="w-3.5 h-3.5" />
              આખું ટેબલ
            </button>
            <button
              type="button"
              onClick={() => setViewMode("day")}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold min-h-[38px] cursor-pointer transition whitespace-nowrap ${
                viewMode === "day"
                  ? "bg-white dark:bg-slate-900 text-indigo-700 dark:text-indigo-300 shadow-xs"
                  : "text-slate-600 dark:text-slate-400"
              }`}
            >
              <LayoutList className="w-3.5 h-3.5" />
              ૧-૧ દિવસ
            </button>
          </div>
        </div>

        {/* Progress + Day Chips */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <span className="text-sm font-extrabold text-slate-900 dark:text-slate-100 tabular-nums">
              {status.completedDaysCount}/{status.totalWorkingDays} દિવસ સેટ
            </span>
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
              {status.totalSubjectSlots} વિષય તાસ
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {status.days.map((d) => (
              <span
                key={d.day}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-bold border ${
                  d.isDone
                    ? "bg-emerald-50 dark:bg-emerald-950/35 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200"
                    : "bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400"
                }`}
              >
                {d.isDone ? (
                  <CheckCircle2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                ) : (
                  <Circle className="w-3 h-3 text-slate-400" />
                )}
                {SHORT_DAY_LABELS[d.day]}
              </span>
            ))}
          </div>
        </div>

        {/* Copy Controls Row */}
        <div className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl p-3 flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => copySchedule("સોમવાર", "મંગળવાર")}
              className="min-h-[42px] px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition whitespace-nowrap"
            >
              <Copy className="w-3.5 h-3.5 shrink-0" />
              સોમવાર → મંગળવાર કોપી
            </button>
            <button
              type="button"
              onClick={() => copySchedule("સોમવાર", "ALL")}
              className="min-h-[42px] px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 hover:bg-indigo-50 dark:hover:bg-slate-800 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-700 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition whitespace-nowrap"
            >
              <Copy className="w-3.5 h-3.5 shrink-0" />
              સોમવાર → બધા દિવસ
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={copyFromDay}
              onChange={(e) => setCopyFromDay(e.target.value)}
              className="min-h-[40px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 text-xs font-bold text-slate-900 dark:text-slate-100"
            >
              {WORKING_DAYS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
            <span className="text-xs font-bold text-slate-500">→</span>
            <select
              value={copyToTarget}
              onChange={(e) => setCopyToTarget(e.target.value)}
              className="min-h-[40px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 text-xs font-bold text-slate-900 dark:text-slate-100"
            >
              {WORKING_DAYS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
              <option value="ALL">બધા દિવસ</option>
            </select>
            <button
              type="button"
              onClick={() => copySchedule(copyFromDay, copyToTarget)}
              className="min-h-[40px] px-3 py-1.5 rounded-xl bg-slate-900 dark:bg-indigo-500 hover:bg-slate-800 dark:hover:bg-indigo-400 text-white text-xs font-bold cursor-pointer transition whitespace-nowrap"
            >
              કોપી કરો
            </button>
          </div>
        </div>
      </div>

      {/* PRIMARY VIEW: Full-Week Editable Table (Subject + Standard right inside every cell) */}
      {viewMode === "table" && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 overflow-hidden">
          <div className="md:hidden px-3.5 py-2 bg-indigo-50/70 dark:bg-indigo-950/40 border-b border-indigo-100 dark:border-indigo-900 text-[11px] font-bold text-indigo-800 dark:text-indigo-200 flex items-center gap-1.5">
            <Info className="w-3.5 h-3.5 shrink-0" />
            બધા વાર જોવા ટેબલને ડાબે-જમણે સ્ક્રોલ કરો →
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[820px]">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 text-xs font-extrabold text-slate-800 dark:text-slate-100">
                  <th className="sticky left-0 z-10 bg-slate-50 dark:bg-slate-800 py-3 px-2 text-center w-14 border-r border-slate-200 dark:border-slate-700">
                    તાસ
                  </th>
                  {WORKING_DAYS.map((day) => {
                    const dayStat = status.days.find((x) => x.day === day);
                    return (
                      <th
                        key={day}
                        className="py-2.5 px-2 text-center border-r last:border-r-0 border-slate-200 dark:border-slate-700 min-w-[128px]"
                      >
                        <div className="flex items-center justify-center gap-1">
                          {dayStat?.isDone ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                          ) : null}
                          <span>{day}</span>
                        </div>
                        <div className="flex items-center justify-center gap-1.5 mt-1">
                          {!dayStat?.assignedCount && (
                            <label className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-500 dark:text-slate-400 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={!!dayStat?.isConfirmedFree}
                                onChange={() => toggleConfirmedFreeDay(day)}
                                className="w-3.5 h-3.5 accent-emerald-600"
                              />
                              ફ્રી દિવસ
                            </label>
                          )}
                          {!!dayStat?.assignedCount && (
                            <button
                              type="button"
                              onClick={() => clearDay(day)}
                              className="text-[10px] font-semibold text-slate-400 hover:text-rose-600 cursor-pointer"
                              title={`${day} સાફ કરો`}
                            >
                              સાફ
                            </button>
                          )}
                        </div>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/80 dark:divide-slate-800">
                {Array.from({ length: 8 }, (_, pIdx) => (
                  <tr key={pIdx}>
                    <td className="sticky left-0 z-10 bg-slate-50 dark:bg-slate-800 border-r border-slate-200 dark:border-slate-700 py-2 px-1.5 text-center font-extrabold text-sm text-slate-800 dark:text-slate-100 tabular-nums">
                      {pIdx + 1}
                    </td>
                    {WORKING_DAYS.map((day) => {
                      const slot = getDaySlots(day)[pIdx];
                      const isSubj = slot.type === "subject" && !!slot.value;
                      return (
                        <td
                          key={day}
                          className={`p-1.5 border-r last:border-r-0 border-slate-200/80 dark:border-slate-800 align-top transition ${
                            isSubj
                              ? "bg-indigo-50/40 dark:bg-indigo-950/25"
                              : "bg-white dark:bg-slate-900"
                          }`}
                        >
                          <div className="space-y-1">
                            <select
                              value={isSubj ? slot.value : ""}
                              onChange={(e) => updateCell(day, pIdx, e.target.value)}
                              className={`w-full min-h-[38px] rounded-lg px-2 text-xs border outline-none transition cursor-pointer ${
                                isSubj
                                  ? "bg-white dark:bg-slate-800 border-indigo-300 dark:border-indigo-700 font-extrabold text-slate-900 dark:text-slate-100"
                                  : "bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 font-semibold text-slate-500 dark:text-slate-400"
                              }`}
                            >
                              <option value="">ખાલી</option>
                              {cleanSubjects.map((sub) => (
                                <option key={sub} value={sub}>
                                  {sub}
                                </option>
                              ))}
                            </select>
                            {isSubj && (
                              <select
                                value={slot.standard || "9"}
                                onChange={(e) =>
                                  updateCell(day, pIdx, slot.value, e.target.value)
                                }
                                className="w-full min-h-[32px] bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2 text-[11px] font-bold text-indigo-700 dark:text-indigo-300 outline-none cursor-pointer"
                              >
                                {standards.map((st) => (
                                  <option key={st} value={st}>
                                    ધોરણ {st}
                                  </option>
                                ))}
                              </select>
                            )}
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="px-4 py-2.5 bg-slate-50 dark:bg-slate-800/60 border-t border-slate-200 dark:border-slate-700 text-[11px] font-medium text-slate-600 dark:text-slate-400">
            નોંધ: જે ખાના <strong>ખાલી</strong> રહેશે, તેમાં દૈનિક કે માસવાર આયોજન બનતી વખતે આપમેળે &quot;{FREE_PERIOD_CHAPTER}&quot; માંથી અલગ-અલગ કામગીરી રેન્ડમ ભરાઈ જશે.
          </div>
        </div>
      )}

      {/* OPTIONAL VIEW: Single Day Cards */}
      {viewMode === "day" && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 p-4 sm:p-5 space-y-4">
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
            {status.days.map((d) => {
              const active = d.day === selectedDay;
              return (
                <button
                  key={d.day}
                  type="button"
                  onClick={() => setSelectedDay(d.day)}
                  className={`min-h-[44px] rounded-xl border text-xs font-extrabold cursor-pointer transition ${
                    active
                      ? "bg-indigo-600 border-indigo-600 text-white"
                      : d.isDone
                      ? "bg-emerald-50 dark:bg-emerald-950/35 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200"
                      : "bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300"
                  }`}
                >
                  {SHORT_DAY_LABELS[d.day]} ({d.isConfirmedFree ? "ફ્રી" : d.assignedCount})
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
            <h3 className="text-base font-extrabold text-slate-900 dark:text-slate-100 font-display">
              {selectedDay} ના ૮ તાસ
            </h3>
            <button
              type="button"
              onClick={() => clearDay(selectedDay)}
              className="inline-flex items-center gap-1 px-3 py-2 min-h-[38px] rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-300 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              સાફ કરો
            </button>
          </div>

          {!getDaySlots(selectedDay).some(isSlotAssigned) && (
            <label className="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-xs font-bold text-slate-800 dark:text-slate-200 cursor-pointer min-h-[44px]">
              <input
                type="checkbox"
                checked={confirmedFreeDays.includes(selectedDay)}
                onChange={() => toggleConfirmedFreeDay(selectedDay)}
                className="w-4 h-4 accent-emerald-600"
              />
              આ દિવસે કોઈ વિષય તાસ નથી (ફ્રી દિવસ તરીકે ગણો)
            </label>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {getDaySlots(selectedDay).map((slot, idx) => {
              const isSubj = slot.type === "subject" && !!slot.value;
              return (
                <div
                  key={idx}
                  className={`p-3 rounded-xl border flex flex-col gap-2 ${
                    isSubj
                      ? "bg-indigo-50/40 dark:bg-indigo-950/25 border-indigo-200 dark:border-indigo-800"
                      : "bg-slate-50/60 dark:bg-slate-800/40 border-slate-200 dark:border-slate-700"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-slate-900 dark:text-slate-100 tabular-nums">
                      તાસ {idx + 1}
                    </span>
                    <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                      {isSubj ? `ધોરણ ${slot.standard}` : "ખાલી (વહીવટી કામ)"}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <select
                      value={isSubj ? slot.value : ""}
                      onChange={(e) => updateCell(selectedDay, idx, e.target.value)}
                      className="col-span-2 min-h-[44px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 text-xs font-bold text-slate-900 dark:text-slate-100"
                    >
                      <option value="">ખાલી (ઓટો કામગીરી)</option>
                      {cleanSubjects.map((sub) => (
                        <option key={sub} value={sub}>
                          {sub}
                        </option>
                      ))}
                    </select>
                    <select
                      value={slot.standard || "9"}
                      disabled={!isSubj}
                      onChange={(e) =>
                        updateCell(selectedDay, idx, slot.value, e.target.value)
                      }
                      className="col-span-1 min-h-[44px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-2 text-xs font-bold text-indigo-700 dark:text-indigo-300 disabled:opacity-40"
                    >
                      {standards.map((st) => (
                        <option key={st} value={st}>
                          ધો.{st}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Bottom Action Footer */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        {status.isWeekComplete ? (
          <>
            <div className="flex items-center gap-2 text-sm font-bold text-emerald-700 dark:text-emerald-300">
              <CheckCircle2 className="w-5 h-5 shrink-0" />
              આખા અઠવાડિયાનું ટાઇમ-ટેબલ તૈયાર છે! હવે આયોજન બનાવી શકો છો.
            </div>
            <button
              type="button"
              onClick={onProceedToPlanning}
              className="w-full sm:w-auto min-h-[46px] px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-extrabold flex items-center justify-center gap-2 cursor-pointer transition whitespace-nowrap"
            >
              આગળ વધો: આયોજન બનાવો
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>
          </>
        ) : (
          <div className="text-xs sm:text-sm font-semibold text-slate-600 dark:text-slate-300">
            બાકી દિવસો:{" "}
            <span className="font-extrabold text-amber-700 dark:text-amber-400">
              {status.missingDays.join(", ")}
            </span>{" "}
            — દરેક દિવસે ઓછામાં ઓછો ૧ વિષય પસંદ કરો અથવા &quot;ફ્રી દિવસ&quot; ટીક કરો.
          </div>
        )}
      </div>
    </div>
  );
};
