import React from "react";
import {
  Calendar as CalendarIcon,
  RefreshCw,
  Save,
  ArrowRight,
  ChevronDown,
  Info,
  Clock,
  GraduationCap,
  X,
  ArrowRightCircle,
} from "lucide-react";
import { motion } from "motion/react";
import { LessonPlanRow, LessonPlanMeta, DatabaseRow, SpecialEventType } from "../types";
import { HomeworkCombobox } from "./HomeworkCombobox";
import { EVENT_CATEGORY_LABELS } from "../utils/trainingShift";

export interface SpecialEventActionOptions {
  title: string;
  category: SpecialEventType;
  startDate: string;
  endDate?: string;
  mode: "note_on_next_day" | "dedicated_page";
}

interface StepTwoPlannerProps {
  meta: LessonPlanMeta;
  handleMetaChange: (field: keyof LessonPlanMeta, value: string) => void;
  rows: LessonPlanRow[];
  updateRowField: (index: number, field: keyof LessonPlanRow, value: any) => void;
  toggleManualMode: (index: number) => void;
  handleSubjectChange: (index: number, subject: string) => void;
  handleChapterChange: (index: number, chapter: string) => void;
  handleTopicChange: (index: number, topic: string) => void;
  selectedTeacherSubjects: string[];
  clearAllRows: () => void;
  saveCurrentPlan: () => void;
  setActiveStep: (step: number) => void;
  LESSON_DATABASE: DatabaseRow[];
  STANDARDS: string[];
  TEACHING_AIDS: string[];
  openAidIndex: number | null;
  setOpenAidIndex: (idx: number | null) => void;
  onFillFromTimetable?: () => void;
  onMarkTraining?: (options: SpecialEventActionOptions) => void;
  currentSkipNotes?: string[];
}

export const StepTwoPlanner: React.FC<StepTwoPlannerProps> = ({
  meta,
  handleMetaChange,
  rows,
  updateRowField,
  toggleManualMode,
  handleSubjectChange,
  handleChapterChange,
  handleTopicChange,
  selectedTeacherSubjects,
  clearAllRows,
  saveCurrentPlan,
  setActiveStep,
  LESSON_DATABASE,
  STANDARDS,
  TEACHING_AIDS,
  openAidIndex,
  setOpenAidIndex,
  onFillFromTimetable,
  onMarkTraining,
  currentSkipNotes,
}) => {
  const [showTrainingBox, setShowTrainingBox] = React.useState(false);
  const [trainingNote, setTrainingNote] = React.useState("");
  const [eventCategory, setEventCategory] = React.useState<SpecialEventType>("Training");
  const [eventEndDate, setEventEndDate] = React.useState("");
  const [eventMode, setEventMode] = React.useState<"note_on_next_day" | "dedicated_page">(
    "note_on_next_day"
  );

  const handleConfirmTraining = () => {
    if (onMarkTraining) {
      const catLabel = EVENT_CATEGORY_LABELS[eventCategory] || "તાલીમ";
      onMarkTraining({
        title: trainingNote.trim() || catLabel,
        category: eventCategory,
        startDate: meta.date,
        endDate: eventEndDate && eventEndDate >= meta.date ? eventEndDate : undefined,
        mode: eventMode,
      });
    }
    setTrainingNote("");
    setEventEndDate("");
    setShowTrainingBox(false);
  };

  const getAvailableChapters = (row: LessonPlanRow) =>
    row.subject === "અન્ય"
      ? ["અન્ય શૈક્ષણિક/વહીવટી પ્રવૃત્તિઓ"]
      : Array.from(
          new Set(
            LESSON_DATABASE.filter(
              (item) => item.Standard === row.standard && item.Subject === row.subject
            ).map((item) => item.Chapter)
          )
        );

  const getAvailableTopics = (row: LessonPlanRow) =>
    row.subject === "અન્ય"
      ? [
          "નોટબુક ડાયરી તપાસવી",
          "વહીવટી કામગીરી",
          "ઓનલાઇન ડેટા એન્ટ્રી",
          "ઓફિસ વર્ક અને ફાઈલિંગ",
          "શિષ્યવૃતિ યાદી કામગીરી",
          "Udice+ રજિસ્ટર નોંધણી",
          "અન્ય વિશેષ સહ-શૈક્ષણિક પ્રવૃત્તિ",
        ].map((t) => ({ Topic: t, Teaching_Time: "" }))
      : LESSON_DATABASE.filter(
          (item) =>
            item.Standard === row.standard &&
            item.Subject === row.subject &&
            item.Chapter === row.chapter
        );

  const renderTeachingAidSelector = (row: LessonPlanRow, index: number) => {
    const mMode = !!row.isManualMode;
    if (mMode) {
      return (
        <input
          type="text"
          value={row.teachingAid}
          onChange={(e) => updateRowField(index, "teachingAid", e.target.value)}
          placeholder="સાધનનું નામ..."
          className="w-full min-h-[42px] md:min-h-0 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-900 dark:text-slate-100 focus:border-indigo-500 outline-none"
        />
      );
    }

    const selectedAids = row.teachingAid
      ? row.teachingAid.split(", ").filter(Boolean)
      : [];

    return (
      <div className="relative">
        <button
          type="button"
          disabled={!row.topic}
          onClick={() => setOpenAidIndex(openAidIndex === index ? null : index)}
          className="w-full min-h-[42px] md:min-h-0 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:bg-slate-100 dark:disabled:bg-slate-800/50 disabled:text-slate-400 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs md:text-[11px] font-bold text-slate-800 dark:text-slate-200 flex items-center justify-between gap-1 transition cursor-pointer"
        >
          <span className="truncate max-w-[160px] md:max-w-[125px]">
            {row.teachingAid ? row.teachingAid : "-- સાધન પસંદ કરો --"}
          </span>
          <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
        </button>
        {openAidIndex === index && (
          <>
            <div
              className="fixed inset-0 z-40"
              onClick={() => setOpenAidIndex(null)}
            />
            <div className="absolute left-0 right-0 mt-1 max-h-[220px] overflow-y-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl p-2 z-50">
              <div className="text-[10px] font-extrabold text-slate-700 dark:text-slate-300 border-b border-slate-100 dark:border-slate-800 pb-1 mb-1.5 px-1 text-center">
                સાધનો પસંદ કરો (એક કે વધુ)
              </div>
              <div className="space-y-1">
                {TEACHING_AIDS.map((aid) => {
                  const isSel = selectedAids.includes(aid);
                  return (
                    <button
                      key={aid}
                      type="button"
                      onClick={() => {
                        const next = isSel
                          ? selectedAids.filter((a) => a !== aid)
                          : [...selectedAids, aid];
                        updateRowField(index, "teachingAid", next.join(", "));
                      }}
                      className={`w-full flex items-center gap-2 px-2 py-2 md:py-1.5 rounded-lg text-xs md:text-[11px] font-semibold text-left transition cursor-pointer ${
                        isSel
                          ? "bg-indigo-50 dark:bg-indigo-950/60 text-indigo-800 dark:text-indigo-200 font-extrabold"
                          : "text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                      }`}
                    >
                      <span
                        className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                          isSel
                            ? "bg-indigo-600 border-indigo-600"
                            : "border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800"
                        }`}
                      >
                        {isSel && (
                          <svg
                            className="w-2.5 h-2.5 stroke-2 stroke-current text-white"
                            viewBox="0 0 24 24"
                            fill="none"
                          >
                            <polyline points="20 6 9 17 4 12" />
                          </svg>
                        )}
                      </span>
                      <span className="truncate flex-1">{aid}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </>
        )}
      </div>
    );
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="w-full bg-white dark:bg-slate-900 p-4 sm:p-5 md:p-6 rounded-2xl border border-slate-200 dark:border-slate-700 no-print"
    >
      {/* Clean Daily Header & Focused Actions */}
      <div className="border-b border-slate-100 dark:border-slate-800 pb-4 mb-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div>
          <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-slate-100 font-display">
            દૈનિક ૮-તાસનું આયોજન
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-0.5">
            તારીખ પસંદ કરીને ધોરણ, વિષય, પાઠ અને મુદ્દો પસંદ કરો.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onFillFromTimetable && (
            <button
              type="button"
              onClick={onFillFromTimetable}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 min-h-[44px] bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 text-indigo-800 dark:text-indigo-200 font-bold rounded-xl border border-indigo-200 dark:border-indigo-800 text-xs transition cursor-pointer whitespace-nowrap"
            >
              <Clock className="w-4 h-4 shrink-0" />
              ટાઇમ-ટેબલ મુજબ ભરો
            </button>
          )}

          {onMarkTraining && (
            <button
              type="button"
              onClick={() => setShowTrainingBox((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 min-h-[44px] bg-amber-50 dark:bg-amber-950/50 hover:bg-amber-100 dark:hover:bg-amber-900/60 text-amber-900 dark:text-amber-200 font-bold rounded-xl border border-amber-300 dark:border-amber-700 text-xs transition cursor-pointer whitespace-nowrap"
            >
              <GraduationCap className="w-4 h-4 shrink-0" />
              તાલીમ / પરીક્ષા / CL
            </button>
          )}

          <button
            type="button"
            onClick={clearAllRows}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 min-h-[44px] bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold rounded-xl text-xs transition cursor-pointer whitespace-nowrap"
          >
            <RefreshCw className="w-4 h-4 shrink-0" />
            સાફ કરો
          </button>
        </div>
      </div>

      {/* Compact Previous Skipped Days Note Banner */}
      {currentSkipNotes && currentSkipNotes.length > 0 && (
        <div className="mb-4 px-3.5 py-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 text-amber-950 dark:text-amber-200 text-xs font-bold flex flex-wrap items-center gap-2">
          <span className="text-amber-700 dark:text-amber-400">અગાઉના દિવસની નોંધ:</span>
          <span>{currentSkipNotes.join("  |  ")}</span>
        </div>
      )}

      {/* Special Day / Training / Exam / CL inline panel */}
      {showTrainingBox && (
        <div className="mb-5 p-4 rounded-2xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-700 space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-sm font-extrabold text-amber-950 dark:text-amber-200">
                તાલીમ / પરીક્ષા / ડ્યુટી / CL નોંધો અને આયોજન આગળ ખસેડો
              </h3>
              <p className="text-xs text-amber-900/85 dark:text-amber-200/80 mt-0.5 leading-relaxed">
                તે દિવસનું આયોજન આપમેળે આગળના શાળાના દિવસે ખસી જશે.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowTrainingBox(false)}
              className="p-2 text-amber-800 dark:text-amber-300 hover:bg-amber-200/50 dark:hover:bg-amber-900/50 rounded-lg cursor-pointer"
              aria-label="બંધ કરો"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div>
              <label className="block text-[11px] font-bold text-amber-950 dark:text-amber-200 mb-1">
                કારણ પસંદ કરો
              </label>
              <select
                value={eventCategory}
                onChange={(e) => {
                  setEventCategory(e.target.value as SpecialEventType);
                }}
                className="w-full min-h-[44px] bg-white dark:bg-slate-800 border border-amber-300 dark:border-amber-700 rounded-xl px-3 text-xs font-bold text-slate-900 dark:text-slate-100"
              >
                {(Object.keys(EVENT_CATEGORY_LABELS) as SpecialEventType[]).map((k) => (
                  <option key={k} value={k}>
                    {EVENT_CATEGORY_LABELS[k]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-amber-950 dark:text-amber-200 mb-1">
                શરૂઆતની તારીખ
              </label>
              <input
                type="date"
                value={meta.date}
                onChange={(e) => handleMetaChange("date", e.target.value)}
                className="w-full min-h-[44px] bg-white dark:bg-slate-800 border border-amber-300 dark:border-amber-700 rounded-xl px-3 text-xs font-bold text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-amber-950 dark:text-amber-200 mb-1">
                અંતિમ તારીખ (વૈકલ્પિક)
              </label>
              <input
                type="date"
                value={eventEndDate}
                min={meta.date}
                onChange={(e) => setEventEndDate(e.target.value)}
                className="w-full min-h-[44px] bg-white dark:bg-slate-800 border border-amber-300 dark:border-amber-700 rounded-xl px-3 text-xs font-bold text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <label
              className={`flex items-center gap-2 px-3 py-2 min-h-[42px] rounded-xl border text-xs font-bold cursor-pointer ${
                eventMode === "note_on_next_day"
                  ? "bg-white dark:bg-slate-800 border-amber-600 text-amber-950 dark:text-amber-200"
                  : "bg-amber-100/50 dark:bg-amber-950/50 border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-300"
              }`}
            >
              <input
                type="radio"
                name="eventMode"
                checked={eventMode === "note_on_next_day"}
                onChange={() => setEventMode("note_on_next_day")}
              />
              આગળના દિવસની ઉપર નાની નોંધ (ભલામણ)
            </label>
            <label
              className={`flex items-center gap-2 px-3 py-2 min-h-[42px] rounded-xl border text-xs font-bold cursor-pointer ${
                eventMode === "dedicated_page"
                  ? "bg-white dark:bg-slate-800 border-amber-600 text-amber-950 dark:text-amber-200"
                  : "bg-amber-100/50 dark:bg-amber-950/50 border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-300"
              }`}
            >
              <input
                type="radio"
                name="eventMode"
                checked={eventMode === "dedicated_page"}
                onChange={() => setEventMode("dedicated_page")}
              />
              મોટા અક્ષરે અલગ નોંધ પેજ
            </label>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              value={trainingNote}
              onChange={(e) => setTrainingNote(e.target.value)}
              placeholder={`વિગત લખો (દા.ત. ${EVENT_CATEGORY_LABELS[eventCategory]})...`}
              className="flex-1 min-h-[44px] bg-white dark:bg-slate-800 border border-amber-300 dark:border-amber-700 rounded-xl px-3.5 text-sm font-semibold text-slate-900 dark:text-slate-100 outline-none focus:border-amber-500"
            />
            <button
              type="button"
              onClick={handleConfirmTraining}
              className="min-h-[44px] px-5 bg-amber-600 hover:bg-amber-700 text-white font-extrabold rounded-xl text-xs sm:text-sm transition flex items-center justify-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap"
            >
              <ArrowRightCircle className="w-4 h-4 shrink-0" />
              સેવ અને આગળ ખસેડો
            </button>
          </div>
        </div>
      )}

      {/* Date & Day Pickers */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-5 max-w-2xl">
        <div className="bg-slate-50 dark:bg-slate-800/60 p-3 rounded-xl border border-slate-200 dark:border-slate-700">
          <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1">
            આયોજન તારીખ
          </label>
          <div className="relative">
            <CalendarIcon className="absolute left-3 top-3 text-indigo-600 dark:text-indigo-400 w-4 h-4 pointer-events-none" />
            <input
              type="date"
              value={meta.date}
              onChange={(e) => handleMetaChange("date", e.target.value)}
              className="w-full min-h-[44px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg pl-9 pr-3 text-sm focus:border-indigo-500 text-slate-900 dark:text-slate-100 font-bold outline-none"
            />
          </div>
        </div>

        <div className="bg-slate-50 dark:bg-slate-800/60 p-3 rounded-xl border border-slate-200 dark:border-slate-700">
          <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1">
            વાર
          </label>
          <div className="relative">
            <CalendarIcon className="absolute left-3 top-3 text-slate-400 w-4 h-4 pointer-events-none" />
            <input
              type="text"
              value={meta.dayOfWeek}
              onChange={(e) => handleMetaChange("dayOfWeek", e.target.value)}
              placeholder="વાર (દા.ત. બુધવાર)"
              className="w-full min-h-[44px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg pl-9 pr-3 text-sm focus:border-indigo-500 text-indigo-700 dark:text-indigo-300 font-bold outline-none"
            />
          </div>
        </div>
      </div>

      {/* MOBILE VIEW: Touch-Friendly Period Cards (< md) */}
      <div className="md:hidden space-y-3 mb-6">
        {rows.map((row, index) => {
          const mMode = !!row.isManualMode;
          const availableChapters = getAvailableChapters(row);
          const availableTopics = getAvailableTopics(row);

          return (
            <div
              key={row.periodNo}
              className="p-3.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-800/50 space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200/70 dark:border-slate-700">
                <span className="text-sm font-extrabold text-slate-900 dark:text-slate-100 tabular-nums">
                  તાસ {row.periodNo}
                </span>
                <button
                  type="button"
                  onClick={() => toggleManualMode(index)}
                  className={`px-3 py-1.5 min-h-[36px] rounded-lg text-xs font-bold border transition cursor-pointer whitespace-nowrap ${
                    mMode
                      ? "bg-amber-50 dark:bg-amber-950/60 text-amber-900 dark:text-amber-200 border-amber-300 dark:border-amber-700"
                      : "bg-indigo-50 dark:bg-indigo-950/60 text-indigo-800 dark:text-indigo-200 border-indigo-200 dark:border-indigo-800"
                  }`}
                >
                  {mMode ? "જાતે લખો" : "યાદીમાંથી"}
                </button>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <select
                  value={row.standard}
                  disabled={mMode}
                  onChange={(e) => updateRowField(index, "standard", e.target.value)}
                  className="col-span-1 min-h-[44px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-2 text-xs font-bold text-slate-900 dark:text-slate-100 disabled:opacity-60"
                >
                  {STANDARDS.map((st) => (
                    <option key={st} value={st}>
                      ધોરણ {st}
                    </option>
                  ))}
                </select>
                <select
                  value={row.subject}
                  onChange={(e) => handleSubjectChange(index, e.target.value)}
                  className="col-span-2 min-h-[44px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 text-xs font-extrabold text-slate-900 dark:text-slate-100"
                >
                  <option value="">-- વિષય --</option>
                  {selectedTeacherSubjects.map((sub) => (
                    <option key={sub} value={sub}>
                      {sub}
                    </option>
                  ))}
                  <option value="અન્ય">અન્ય (પ્રવૃત્તિ/ફ્રી તાસ)</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-1">
                  પ્રકરણ / પાઠ
                </label>
                {mMode ? (
                  <textarea
                    value={row.chapter}
                    rows={2}
                    onChange={(e) => updateRowField(index, "chapter", e.target.value)}
                    placeholder="પાઠ/પ્રકરણનું નામ જાતે લખો..."
                    className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-semibold text-slate-900 dark:text-slate-100 resize-none outline-none focus:border-indigo-500"
                  />
                ) : (
                  <select
                    value={row.chapter}
                    disabled={!row.subject}
                    onChange={(e) => handleChapterChange(index, e.target.value)}
                    className="w-full min-h-[44px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 text-xs font-bold text-slate-900 dark:text-slate-100 disabled:opacity-60"
                  >
                    <option value="">-- પાઠ પસંદ કરો --</option>
                    {availableChapters.map((ch) => (
                      <option key={ch} value={ch}>
                        {ch}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-1">
                  શીખવવાનો મુદ્દો
                </label>
                {mMode ? (
                  <div className="space-y-2">
                    <textarea
                      value={row.topic}
                      rows={2}
                      onChange={(e) => updateRowField(index, "topic", e.target.value)}
                      placeholder="મુખ્ય શિક્ષણ મુદ્દો..."
                      className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 dark:text-slate-100 resize-none outline-none focus:border-indigo-500"
                    />
                    <textarea
                      value={row.learningOutcome}
                      rows={2}
                      onChange={(e) =>
                        updateRowField(index, "learningOutcome", e.target.value)
                      }
                      placeholder="અધ્યયન નિષ્પત્તિ..."
                      className="w-full bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-800 rounded-xl px-3 py-2 text-xs font-semibold text-emerald-800 dark:text-emerald-300 resize-none outline-none focus:border-indigo-500"
                    />
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    <select
                      value={row.topic}
                      disabled={!row.chapter}
                      onChange={(e) => handleTopicChange(index, e.target.value)}
                      className="w-full min-h-[44px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 text-xs font-bold text-slate-900 dark:text-slate-100 disabled:opacity-60"
                    >
                      <option value="">-- શિક્ષણ મુદ્દો --</option>
                      {availableTopics.map((t) => (
                        <option key={t.Topic} value={t.Topic}>
                          {t.Topic} {t.Teaching_Time ? `(સમય: ${t.Teaching_Time})` : ""}
                        </option>
                      ))}
                    </select>
                    {row.learningOutcome && (
                      <div className="text-[11px] text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-100 dark:border-emerald-800/70 rounded-lg p-2 font-medium leading-relaxed">
                        <span className="font-bold block">અધ્યયન નિષ્પત્તિ:</span>
                        {row.learningOutcome}
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 gap-2">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-1">
                    સાધન (Teaching Aid)
                  </label>
                  {renderTeachingAidSelector(row, index)}
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-1">
                    ગૃહકાર્ય (Homework)
                  </label>
                  <HomeworkCombobox
                    value={row.homework}
                    onChange={(val) => updateRowField(index, "homework", val)}
                    subject={row.subject}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* DESKTOP VIEW: Full 8-Period Table (md+) */}
      <div className="hidden md:block overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 mb-6">
        <table className="w-full text-left border-collapse min-w-[900px]">
          <thead>
            <tr className="bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 font-bold text-xs border-b border-slate-200 dark:border-slate-700 font-display">
              <th className="py-2.5 px-2 text-center w-[6%] border-r border-slate-200 dark:border-slate-700">
                તાસ
              </th>
              <th className="py-2.5 px-2 text-center w-[10%] border-r border-slate-200 dark:border-slate-700">
                પદ્ધતિ
              </th>
              <th className="py-2.5 px-3 w-[15%] border-r border-slate-200 dark:border-slate-700">
                ધોરણ / વિષય
              </th>
              <th className="py-2.5 px-3 w-[20%] border-r border-slate-200 dark:border-slate-700">
                પ્રકરણ / પાઠ
              </th>
              <th className="py-2.5 px-3 w-[26%] border-r border-slate-200 dark:border-slate-700">
                શીખવવાનો મુદ્દો &amp; નિષ્પત્તિ
              </th>
              <th className="py-2.5 px-3 w-[11%] border-r border-slate-200 dark:border-slate-700 text-center">
                સાધન
              </th>
              <th className="py-2.5 px-3 w-[12%]">ગૃહકાર્ય</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {rows.map((row, index) => {
              const mMode = !!row.isManualMode;
              const availableChapters = getAvailableChapters(row);
              const availableTopics = getAvailableTopics(row);

              return (
                <tr
                  key={row.periodNo}
                  className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40 transition"
                >
                  <td className="py-2 px-1 border-r border-slate-100 dark:border-slate-800 text-center font-extrabold text-[13px] bg-slate-50 dark:bg-slate-800/70 text-slate-900 dark:text-slate-100 tabular-nums">
                    {row.periodNo}
                  </td>
                  <td className="py-2 px-1 border-r border-slate-200 dark:border-slate-700 text-center">
                    <button
                      type="button"
                      onClick={() => toggleManualMode(index)}
                      className={`px-2 py-1.5 rounded-lg text-[10.5px] font-bold transition whitespace-nowrap cursor-pointer border ${
                        mMode
                          ? "bg-amber-50 dark:bg-amber-950/60 text-amber-900 dark:text-amber-200 border-amber-300 dark:border-amber-700"
                          : "bg-indigo-50 dark:bg-indigo-950/60 text-indigo-800 dark:text-indigo-200 border-indigo-200 dark:border-indigo-800"
                      }`}
                    >
                      {mMode ? "જાતે લખો" : "યાદીમાંથી"}
                    </button>
                  </td>
                  <td className="py-2 px-2 border-r border-slate-100 dark:border-slate-800">
                    <div className="space-y-1">
                      <select
                        value={row.standard}
                        disabled={mMode}
                        onChange={(e) => updateRowField(index, "standard", e.target.value)}
                        className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded px-1.5 py-1 text-[11px] font-bold text-slate-800 dark:text-slate-100 disabled:opacity-50"
                      >
                        {STANDARDS.map((st) => (
                          <option key={st} value={st}>
                            ધોરણ {st}
                          </option>
                        ))}
                      </select>
                      <select
                        value={row.subject}
                        onChange={(e) => handleSubjectChange(index, e.target.value)}
                        className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded px-1.5 py-1 text-[11px] font-extrabold text-slate-900 dark:text-slate-100"
                      >
                        <option value="">-- વિષય --</option>
                        {selectedTeacherSubjects.map((sub) => (
                          <option key={sub} value={sub}>
                            {sub}
                          </option>
                        ))}
                        <option value="અન્ય">અન્ય (પ્રવૃત્તિ/ફ્રી તાસ)</option>
                      </select>
                    </div>
                  </td>
                  <td className="py-2 px-2 border-r border-slate-100 dark:border-slate-800">
                    {mMode ? (
                      <textarea
                        value={row.chapter}
                        rows={2}
                        onChange={(e) => updateRowField(index, "chapter", e.target.value)}
                        placeholder="પાઠ/પ્રકરણ..."
                        className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded px-1.5 py-1 text-xs font-semibold text-slate-900 dark:text-slate-100 resize-none outline-none focus:border-indigo-500"
                      />
                    ) : (
                      <select
                        value={row.chapter}
                        disabled={!row.subject}
                        onChange={(e) => handleChapterChange(index, e.target.value)}
                        className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded px-1 py-1 text-[11px] font-bold text-slate-800 dark:text-slate-100 disabled:opacity-50"
                      >
                        <option value="">-- પાઠ પસંદ કરો --</option>
                        {availableChapters.map((ch) => (
                          <option key={ch} value={ch}>
                            {ch}
                          </option>
                        ))}
                      </select>
                    )}
                  </td>
                  <td className="py-2 px-2.5 border-r border-slate-100 dark:border-slate-800">
                    {mMode ? (
                      <div className="space-y-1.5">
                        <textarea
                          value={row.topic}
                          rows={2}
                          onChange={(e) => updateRowField(index, "topic", e.target.value)}
                          placeholder="મુખ્ય મુદ્દો..."
                          className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded px-1.5 py-0.5 text-xs font-bold text-slate-900 dark:text-slate-100 resize-none outline-none focus:border-indigo-500"
                        />
                        <textarea
                          value={row.learningOutcome}
                          rows={2}
                          onChange={(e) =>
                            updateRowField(index, "learningOutcome", e.target.value)
                          }
                          placeholder="અધ્યયન નિષ્પત્તિ..."
                          className="w-full bg-white dark:bg-slate-800 border border-emerald-200 dark:border-emerald-800 rounded px-1.5 py-0.5 text-[10.5px] font-semibold text-emerald-800 dark:text-emerald-300 resize-none outline-none focus:border-indigo-500"
                        />
                      </div>
                    ) : (
                      <div className="space-y-1">
                        <select
                          value={row.topic}
                          disabled={!row.chapter}
                          onChange={(e) => handleTopicChange(index, e.target.value)}
                          className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded px-1 py-1 text-[11px] font-bold text-slate-800 dark:text-slate-100 disabled:opacity-50"
                        >
                          <option value="">-- શિક્ષણ મુદ્દો --</option>
                          {availableTopics.map((t) => (
                            <option key={t.Topic} value={t.Topic}>
                              {t.Topic} {t.Teaching_Time ? `(સમય: ${t.Teaching_Time})` : ""}
                            </option>
                          ))}
                        </select>
                        {row.learningOutcome && (
                          <div className="text-[10px] text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-100 dark:border-emerald-800/70 rounded p-1.5 font-semibold leading-relaxed">
                            <span className="font-bold block mb-0.5">અધ્યયન નિષ્પત્તિ:</span>
                            {row.learningOutcome}
                          </div>
                        )}
                      </div>
                    )}
                  </td>
                  <td className="py-2 px-2 border-r border-slate-100 dark:border-slate-800">
                    {renderTeachingAidSelector(row, index)}
                  </td>
                  <td className="py-2 px-2.5">
                    <HomeworkCombobox
                      value={row.homework}
                      onChange={(val) => updateRowField(index, "homework", val)}
                      subject={row.subject}
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Save & Next Actions */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
        <div className="text-xs text-slate-600 dark:text-slate-400 font-medium flex items-center gap-2">
          <Info className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <span>આયોજન તમારા ફોનમાં સેવ રાખવા માટે સેવ કરો.</span>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <button
            type="button"
            onClick={saveCurrentPlan}
            className="min-h-[46px] flex items-center justify-center gap-2 px-5 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm rounded-xl transition active:scale-[0.99] cursor-pointer whitespace-nowrap"
          >
            <Save className="w-4 h-4 shrink-0" />
            સેવ કરો
          </button>

          <button
            type="button"
            onClick={() => {
              saveCurrentPlan();
              setActiveStep(3);
            }}
            className="min-h-[46px] px-6 bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold rounded-xl flex items-center justify-center gap-2 text-sm transition cursor-pointer whitespace-nowrap"
          >
            PDF &amp; પ્રિન્ટ જુઓ
            <ArrowRight className="w-4 h-4 shrink-0" />
          </button>
        </div>
      </div>
    </motion.div>
  );
};
