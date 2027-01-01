import React, { useState } from "react";
import {
  CheckCircle2,
  Circle,
  Clock,
  Copy,
  ArrowRight,
  RotateCcw,
  Calendar,
  Table2,
  LayoutList,
} from "lucide-react";
import { WeeklyPeriod, WeeklyTimetable } from "../types";
import {
  WORKING_DAYS,
  SHORT_DAY_LABELS,
  analyzeWeeklyTimetable,
  isSlotAssigned,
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
  const initialDay = status.missingDays[0] || WORKING_DAYS[0];
  const [selectedDay, setSelectedDay] = useState<string>(initialDay);
  const [viewMode, setViewMode] = useState<"day" | "overview">("day");

  const currentSlots: WeeklyPeriod[] = Array.isArray(timetable[selectedDay])
    ? timetable[selectedDay]
    : Array.from({ length: 8 }, () => ({ type: "free", value: "", standard: "9" }));

  const assignedToday = currentSlots.filter(isSlotAssigned).length;
  const isConfirmedFreeToday =
    assignedToday === 0 && confirmedFreeDays.includes(selectedDay);

  const updateSlot = (periodIndex: number, patch: Partial<WeeklyPeriod>) => {
    const nextSlots = currentSlots.map((slot, idx) => {
      if (idx !== periodIndex) return slot;
      const updated: WeeklyPeriod = { ...slot, ...patch };
      if (patch.type === "free") {
        updated.value = "";
      } else if (patch.type === "subject" && !updated.value) {
        updated.value = availableSubjects[0] || "";
      } else if (patch.type === "office" && !updated.value) {
        updated.value = "ઓફિસ વર્ક";
      } else if (patch.type === "other" && !updated.value) {
        updated.value = "અન્ય પ્રવૃત્તિ";
      }
      return updated;
    });

    const nextTimetable: WeeklyTimetable = {
      ...timetable,
      [selectedDay]: nextSlots,
    };
    onTimetableChange(nextTimetable);

    // If user adds a real slot, remove this day from confirmed free days
    if (
      confirmedFreeDays.includes(selectedDay) &&
      nextSlots.some(isSlotAssigned)
    ) {
      onConfirmedFreeDaysChange(confirmedFreeDays.filter((d) => d !== selectedDay));
    }
  };

  const toggleConfirmedFreeDay = () => {
    if (assignedToday > 0) return;
    if (confirmedFreeDays.includes(selectedDay)) {
      onConfirmedFreeDaysChange(confirmedFreeDays.filter((d) => d !== selectedDay));
    } else {
      onConfirmedFreeDaysChange([...confirmedFreeDays, selectedDay]);
      if (onShowNotice) {
        onShowNotice({
          type: "info",
          msg: `${selectedDay} ને ફ્રી દિવસ તરીકે માર્ક કર્યો છે.`,
        });
      }
    }
  };

  const copyPreviousDay = () => {
    const currentIdx = WORKING_DAYS.indexOf(selectedDay as (typeof WORKING_DAYS)[number]);
    const sourceDay = currentIdx > 0 ? WORKING_DAYS[currentIdx - 1] : WORKING_DAYS[0];
    if (sourceDay === selectedDay) return;
    const sourceSlots = Array.isArray(timetable[sourceDay]) ? timetable[sourceDay] : [];
    if (!sourceSlots.some(isSlotAssigned)) {
      if (onShowNotice) {
        onShowNotice({
          type: "info",
          msg: `${sourceDay} માં હજુ કોઈ તાસ સેટ કરેલ નથી.`,
        });
      }
      return;
    }
    onTimetableChange({
      ...timetable,
      [selectedDay]: sourceSlots.map((s) => ({ ...s })),
    });
    if (confirmedFreeDays.includes(selectedDay)) {
      onConfirmedFreeDaysChange(confirmedFreeDays.filter((d) => d !== selectedDay));
    }
    if (onShowNotice) {
      onShowNotice({
        type: "success",
        msg: `${sourceDay} નું ટાઇમ-ટેબલ ${selectedDay} માં કોપી થઈ ગયું.`,
      });
    }
  };

  const clearCurrentDay = () => {
    onTimetableChange({
      ...timetable,
      [selectedDay]: Array.from({ length: 8 }, () => ({
        type: "free" as const,
        value: "",
        standard: "9",
      })),
    });
  };

  const nextMissingDay = status.missingDays.find((d) => d !== selectedDay);
  const selectedDayIdx = WORKING_DAYS.indexOf(
    selectedDay as (typeof WORKING_DAYS)[number]
  );

  return (
    <div className="w-full max-w-5xl mx-auto space-y-4 no-print">
      {/* Compact Header & Progress Card */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 p-4 sm:p-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-slate-100 font-display flex items-center gap-2">
              <Clock className="w-5 h-5 text-indigo-600 dark:text-indigo-400 shrink-0" />
              સાપ્તાહિક ટાઇમ-ટેબલ (સોમ થી શનિ)
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1">
              એકવાર આખા અઠવાડિયાના તાસ સેટ કરો — પછી દૈનિક અને માસવાર આયોજન આપમેળે તૈયાર થશે.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="inline-flex rounded-xl bg-slate-100 dark:bg-slate-800 p-1 border border-slate-200 dark:border-slate-700">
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
                દિવસ મુજબ
              </button>
              <button
                type="button"
                onClick={() => setViewMode("overview")}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold min-h-[38px] cursor-pointer transition whitespace-nowrap ${
                  viewMode === "overview"
                    ? "bg-white dark:bg-slate-900 text-indigo-700 dark:text-indigo-300 shadow-xs"
                    : "text-slate-600 dark:text-slate-400"
                }`}
              >
                <Table2 className="w-3.5 h-3.5" />
                આખું અઠવાડિયું
              </button>
            </div>
          </div>
        </div>

        {/* Live Progress Strip */}
        <div className="pt-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-center gap-3">
            <span className="text-sm font-extrabold text-slate-900 dark:text-slate-100 tabular-nums">
              {status.completedDaysCount}/{status.totalWorkingDays} દિવસ સેટ
            </span>
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
              કુલ {status.totalAssignedSlots} તાસ
            </span>
          </div>
          <div className="w-full sm:w-56 h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                status.isWeekComplete ? "bg-emerald-600" : "bg-indigo-600"
              }`}
              style={{
                width: `${Math.round(
                  (status.completedDaysCount / status.totalWorkingDays) * 100
                )}%`,
              }}
            />
          </div>
        </div>

        {/* Day Selector Tabs */}
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 mt-4">
          {status.days.map((d) => {
            const isActive = d.day === selectedDay && viewMode === "day";
            return (
              <button
                key={d.day}
                type="button"
                onClick={() => {
                  setSelectedDay(d.day);
                  setViewMode("day");
                }}
                className={`min-h-[48px] px-2.5 py-2 rounded-xl border text-center transition cursor-pointer flex flex-col items-center justify-center gap-0.5 ${
                  isActive
                    ? "bg-indigo-600 border-indigo-600 text-white"
                    : d.isDone
                    ? "bg-emerald-50 dark:bg-emerald-950/35 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 hover:bg-emerald-100/70 dark:hover:bg-emerald-950/60"
                    : "bg-slate-50 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-indigo-300"
                }`}
              >
                <span className="text-xs font-extrabold flex items-center gap-1 whitespace-nowrap">
                  {d.isDone ? (
                    <CheckCircle2
                      className={`w-3.5 h-3.5 shrink-0 ${
                        isActive ? "text-emerald-200" : "text-emerald-600 dark:text-emerald-400"
                      }`}
                    />
                  ) : (
                    <Circle
                      className={`w-3.5 h-3.5 shrink-0 ${
                        isActive ? "text-indigo-200" : "text-slate-400"
                      }`}
                    />
                  )}
                  {SHORT_DAY_LABELS[d.day]}
                </span>
                <span
                  className={`text-[10px] font-semibold tabular-nums ${
                    isActive
                      ? "text-indigo-100"
                      : d.isDone
                      ? "text-emerald-700 dark:text-emerald-300"
                      : "text-slate-500 dark:text-slate-400"
                  }`}
                >
                  {d.isConfirmedFree ? "ફ્રી" : `${d.assignedCount} તાસ`}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Mode 1: Day Editor (Android-friendly cards) */}
      {viewMode === "day" && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 p-4 sm:p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-3 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <h3 className="text-base font-extrabold text-slate-900 dark:text-slate-100 font-display">
                {selectedDay} ના ૮ તાસ
              </h3>
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                ({assignedToday} સેટ)
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {selectedDayIdx > 0 && (
                <button
                  type="button"
                  onClick={copyPreviousDay}
                  className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-bold cursor-pointer transition whitespace-nowrap"
                >
                  <Copy className="w-3.5 h-3.5 shrink-0" />
                  {WORKING_DAYS[selectedDayIdx - 1]} ની કોપી કરો
                </button>
              )}
              <button
                type="button"
                onClick={clearCurrentDay}
                className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold cursor-pointer transition whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                દિવસ સાફ કરો
              </button>
            </div>
          </div>

          {assignedToday === 0 && (
            <label
              className={`flex items-center gap-3 p-3 rounded-xl border text-xs font-bold cursor-pointer transition min-h-[44px] ${
                isConfirmedFreeToday
                  ? "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-700 text-emerald-900 dark:text-emerald-200"
                  : "bg-slate-50 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300"
              }`}
            >
              <input
                type="checkbox"
                checked={isConfirmedFreeToday}
                onChange={toggleConfirmedFreeDay}
                className="w-4 h-4 accent-emerald-600 shrink-0"
              />
              <span>આ દિવસે મારો કોઈ વિષય તાસ નથી (ફ્રી દિવસ તરીકે ગણો)</span>
            </label>
          )}

          {/* 8 Period Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {currentSlots.map((slot, idx) => (
              <div
                key={idx}
                className={`p-3.5 rounded-xl border transition ${
                  slot.type === "free"
                    ? "bg-slate-50/70 dark:bg-slate-800/40 border-slate-200 dark:border-slate-700/80"
                    : "bg-white dark:bg-slate-900 border-indigo-200 dark:border-indigo-700/70"
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <span className="text-xs font-extrabold text-slate-900 dark:text-slate-100 tabular-nums">
                    તાસ {idx + 1}
                  </span>
                  <div className="inline-flex rounded-lg bg-slate-100 dark:bg-slate-800 p-0.5 gap-0.5">
                    {(
                      [
                        { id: "free", label: "ખાલી" },
                        { id: "subject", label: "વિષય" },
                        { id: "office", label: "ઓફિસ" },
                        { id: "other", label: "અન્ય" },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => updateSlot(idx, { type: opt.id })}
                        className={`px-2.5 py-1.5 min-h-[34px] rounded-md text-[11px] font-bold cursor-pointer transition whitespace-nowrap ${
                          slot.type === opt.id
                            ? opt.id === "free"
                              ? "bg-white dark:bg-slate-700 text-slate-800 dark:text-slate-100 shadow-xs"
                              : "bg-indigo-600 text-white"
                            : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {slot.type === "subject" && (
                  <div className="grid grid-cols-3 gap-2">
                    <select
                      value={slot.standard || "9"}
                      onChange={(e) => updateSlot(idx, { standard: e.target.value })}
                      className="col-span-1 min-h-[44px] bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 text-xs font-bold text-slate-900 dark:text-slate-100 focus:border-indigo-500 outline-none"
                    >
                      {standards.map((st) => (
                        <option key={st} value={st}>
                          ધોરણ {st}
                        </option>
                      ))}
                    </select>
                    <select
                      value={slot.value}
                      onChange={(e) => updateSlot(idx, { value: e.target.value })}
                      className="col-span-2 min-h-[44px] bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 text-xs font-extrabold text-slate-900 dark:text-slate-100 focus:border-indigo-500 outline-none"
                    >
                      <option value="">-- વિષય પસંદ કરો --</option>
                      {availableSubjects.map((sub) => (
                        <option key={sub} value={sub}>
                          {sub}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {(slot.type === "office" || slot.type === "other") && (
                  <input
                    type="text"
                    value={slot.value}
                    onChange={(e) => updateSlot(idx, { value: e.target.value })}
                    placeholder={
                      slot.type === "office"
                        ? "દા.ત. ઓફિસ વર્ક / ફાઇલિંગ"
                        : "દા.ત. લાઇબ્રેરી / પ્રવૃત્તિ"
                    }
                    className="w-full min-h-[44px] bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 text-xs font-semibold text-slate-900 dark:text-slate-100 focus:border-indigo-500 outline-none"
                  />
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Mode 2: Compact Weekly Overview Grid */}
      {viewMode === "overview" && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[680px]">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 text-xs font-extrabold text-slate-700 dark:text-slate-200">
                  <th className="py-3 px-3 w-16 text-center">તાસ</th>
                  {WORKING_DAYS.map((day) => (
                    <th key={day} className="py-3 px-2.5 text-center">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedDay(day);
                          setViewMode("day");
                        }}
                        className="hover:text-indigo-600 dark:hover:text-indigo-400 cursor-pointer underline-offset-2 hover:underline"
                      >
                        {SHORT_DAY_LABELS[day]}
                      </button>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                {Array.from({ length: 8 }, (_, pIdx) => (
                  <tr key={pIdx}>
                    <td className="py-2.5 px-2 text-center font-extrabold text-slate-600 dark:text-slate-300 bg-slate-50/60 dark:bg-slate-800/40 tabular-nums">
                      {pIdx + 1}
                    </td>
                    {WORKING_DAYS.map((day) => {
                      const s = timetable[day]?.[pIdx];
                      const active = isSlotAssigned(s);
                      return (
                        <td
                          key={day}
                          onClick={() => {
                            setSelectedDay(day);
                            setViewMode("day");
                          }}
                          className="py-2.5 px-2 text-center cursor-pointer hover:bg-indigo-50/60 dark:hover:bg-slate-800 transition"
                        >
                          {active && s ? (
                            s.type === "subject" ? (
                              <div className="font-bold text-slate-900 dark:text-slate-100 leading-tight">
                                <span className="block text-[10px] text-indigo-600 dark:text-indigo-400">
                                  ધો.{s.standard}
                                </span>
                                <span className="truncate block max-w-[100px] mx-auto">
                                  {s.value}
                                </span>
                              </div>
                            ) : (
                              <span className="text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                                {s.value || (s.type === "office" ? "ઓફિસ" : "અન્ય")}
                              </span>
                            )
                          ) : (
                            <span className="text-slate-300 dark:text-slate-600">—</span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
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
          <>
            <div className="text-xs sm:text-sm font-semibold text-slate-600 dark:text-slate-300">
              બાકી દિવસો:{" "}
              <span className="font-extrabold text-amber-700 dark:text-amber-400">
                {status.missingDays.join(", ")}
              </span>
            </div>
            {nextMissingDay && (
              <button
                type="button"
                onClick={() => {
                  setSelectedDay(nextMissingDay);
                  setViewMode("day");
                }}
                className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-extrabold flex items-center justify-center gap-2 cursor-pointer transition whitespace-nowrap"
              >
                આગળ: {nextMissingDay} સેટ કરો
                <ArrowRight className="w-4 h-4 shrink-0" />
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
};
