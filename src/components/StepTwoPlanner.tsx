import React from "react";
import { 
  Calendar as CalendarIcon, 
  Sparkles, 
  RefreshCw, 
  Save, 
  ArrowLeft, 
  ArrowRight,
  ChevronDown,
  Info,
  CalendarRange,
  Clock,
  GraduationCap,
  X,
  ArrowRightCircle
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
  autoFillSampleData: () => void;
  clearAllRows: () => void;
  saveCurrentPlan: () => void;
  setActiveStep: (step: number) => void;
  LESSON_DATABASE: DatabaseRow[];
  STANDARDS: string[];
  TEACHING_AIDS: string[];
  openAidIndex: number | null;
  setOpenAidIndex: (idx: number | null) => void;
  onOpenMonthlyModal?: () => void;
  onOpenEasyMonthWizard?: () => void;
  onOpenTimetable?: () => void;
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
  autoFillSampleData,
  clearAllRows,
  saveCurrentPlan,
  setActiveStep,
  LESSON_DATABASE,
  STANDARDS,
  TEACHING_AIDS,
  openAidIndex,
  setOpenAidIndex,
  onOpenMonthlyModal,
  onOpenEasyMonthWizard,
  onOpenTimetable,
  onMarkTraining,
  currentSkipNotes,
}) => {
  const [showTrainingBox, setShowTrainingBox] = React.useState(false);
  const [trainingNote, setTrainingNote] = React.useState("");
  const [eventCategory, setEventCategory] = React.useState<SpecialEventType>("Training");
  const [eventEndDate, setEventEndDate] = React.useState("");
  const [eventMode, setEventMode] = React.useState<"note_on_next_day" | "dedicated_page">("note_on_next_day");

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

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="w-full bg-white p-4 sm:p-5 md:p-6 rounded-2xl shadow-md border border-slate-200 no-print"
    >
      {/* Title / Instruction bar */}
      <div className="border-b border-indigo-100 pb-4 mb-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h2 className="text-lg sm:text-xl font-extrabold text-indigo-950 flex items-center gap-2 font-display">
            <span className="w-1.5 h-6 bg-indigo-600 rounded-full inline-block"></span>
            ૨. આજની તારીખ અને ૮ તાસનું આયોજન
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            તારીખ પસંદ કરીને ધોરણ → વિષય → પાઠ → મુદ્દો પસંદ કરો; બાકીની વિગતો આપમેળે ભરાશે.
          </p>
        </div>

        {/* Action triggers shortcut in simple row */}
        <div className="flex flex-wrap items-center gap-2">
          {onMarkTraining && (
            <button
              type="button"
              onClick={() => setShowTrainingBox(prev => !prev)}
              className="flex items-center gap-1.5 px-3.5 py-2.5 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-400 hover:to-amber-400 text-white font-black rounded-xl shadow-sm text-xs transition duration-150 cursor-pointer"
            >
              <GraduationCap className="w-4 h-4 shrink-0" />
              તાલીમ / પરીક્ષા / CL → આગળ ખસેડો
            </button>
          )}

          {onOpenEasyMonthWizard && (
            <button
              type="button"
              onClick={onOpenEasyMonthWizard}
              className="flex items-center gap-1.5 px-3.5 py-2.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-black rounded-xl shadow-sm text-xs transition duration-150 cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-amber-200 shrink-0" />
              ૧ મહિનાનું સરળ આયોજન
            </button>
          )}

          {onOpenMonthlyModal && (
            <button
              type="button"
              onClick={onOpenMonthlyModal}
              className="flex items-center gap-1.5 px-3.5 py-2.5 bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 font-black rounded-xl shadow-sm text-xs transition duration-150 cursor-pointer border border-amber-300"
            >
              <CalendarRange className="w-4 h-4 shrink-0" />
              માસવાર આયોજન 📅
            </button>
          )}

          {onOpenTimetable && (
            <button
              type="button"
              onClick={onOpenTimetable}
              className="flex items-center gap-1.5 px-3.5 py-2.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-900 font-bold rounded-xl border border-indigo-200 text-xs transition duration-150 cursor-pointer"
            >
              <Clock className="w-4 h-4 text-indigo-600 shrink-0" />
              ટાઇમ ટેબલ
            </button>
          )}

          <button
            type="button"
            onClick={autoFillSampleData}
            className="flex items-center gap-1.5 px-3.5 py-2.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-900 font-bold rounded-xl border border-indigo-200 text-xs transition duration-150 cursor-pointer"
          >
            <Sparkles className="w-4 h-4 text-indigo-600 shrink-0" />
            નમૂનો ભરો
          </button>
          <button
            type="button"
            onClick={clearAllRows}
            className="flex items-center gap-1.5 px-3.5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs transition duration-150 cursor-pointer"
          >
            <RefreshCw className="w-4 h-4 shrink-0" />
            બધું સાફ કરો
          </button>
        </div>
      </div>

      {/* Compact Previous Skipped Days Note Banner */}
      {currentSkipNotes && currentSkipNotes.length > 0 && (
        <div className="mb-4 px-3.5 py-2 rounded-xl bg-amber-50 border border-amber-300 border-l-4 border-l-amber-600 text-amber-950 text-xs font-extrabold flex flex-wrap items-center gap-2">
          <span className="text-amber-700">📌 અગાઉના દિવસની નોંધ:</span>
          <span>{currentSkipNotes.join("  |  ")}</span>
        </div>
      )}

      {/* Special Day / Training / Exam / CL inline panel */}
      {showTrainingBox && (
        <div className="mb-5 p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-amber-50 to-orange-50 border-2 border-amber-300 shadow-sm space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0">
                <GraduationCap className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-black text-amber-950">
                  તાલીમ / પરીક્ષા / ડ્યુટી / CL નોંધો &amp; આયોજન આગળ ખસેડો
                </h3>
                <p className="text-xs text-amber-900/85 mt-0.5 leading-relaxed">
                  એક દિવસ કે વધુ દિવસની રેન્જ પસંદ કરો — તે દિવસોનું શિક્ષણ આયોજન આપમેળે <strong>આગળના શાળાના દિવસે</strong> ખસી જશે અને બધા તાસમાં ફરી-ફરીને લખાશે નહીં!
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowTrainingBox(false)}
              className="p-1 text-amber-800 hover:bg-amber-200/60 rounded-lg cursor-pointer"
              aria-label="બંધ કરો"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div>
              <label className="block text-[10px] font-extrabold text-amber-950 mb-1">કારણ પસંદ કરો</label>
              <select
                value={eventCategory}
                onChange={(e) => {
                  const next = e.target.value as SpecialEventType;
                  setEventCategory(next);
                  if (!trainingNote.trim()) setTrainingNote("");
                }}
                className="w-full bg-white border border-amber-300 rounded-xl px-3 py-2 text-xs font-bold text-slate-900"
              >
                {(Object.keys(EVENT_CATEGORY_LABELS) as SpecialEventType[]).map((k) => (
                  <option key={k} value={k}>
                    {EVENT_CATEGORY_LABELS[k]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-extrabold text-amber-950 mb-1">શરૂઆતની તારીખ</label>
              <input
                type="date"
                value={meta.date}
                onChange={(e) => handleMetaChange("date", e.target.value)}
                className="w-full bg-white border border-amber-300 rounded-xl px-3 py-2 text-xs font-bold text-slate-900"
              />
            </div>
            <div>
              <label className="block text-[10px] font-extrabold text-amber-950 mb-1">અંતિમ તારીખ (વૈકલ્પિક)</label>
              <input
                type="date"
                value={eventEndDate}
                min={meta.date}
                onChange={(e) => setEventEndDate(e.target.value)}
                className="w-full bg-white border border-amber-300 rounded-xl px-3 py-2 text-xs font-bold text-slate-900"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <label className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-bold cursor-pointer ${
              eventMode === "note_on_next_day"
                ? "bg-white border-amber-600 text-amber-950 shadow-sm"
                : "bg-amber-100/50 border-amber-200 text-amber-900"
            }`}>
              <input
                type="radio"
                name="eventMode"
                checked={eventMode === "note_on_next_day"}
                onChange={() => setEventMode("note_on_next_day")}
              />
              આગળના દિવસની ઉપર નાની નોંધ (ભલામણ)
            </label>
            <label className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-bold cursor-pointer ${
              eventMode === "dedicated_page"
                ? "bg-white border-amber-600 text-amber-950 shadow-sm"
                : "bg-amber-100/50 border-amber-200 text-amber-900"
            }`}>
              <input
                type="radio"
                name="eventMode"
                checked={eventMode === "dedicated_page"}
                onChange={() => setEventMode("dedicated_page")}
              />
              મોટા અક્ષરે અલગ નોંધ પેજ બનાવો
            </label>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              value={trainingNote}
              onChange={(e) => setTrainingNote(e.target.value)}
              placeholder={`વિગત લખો (દા.ત. XYZ તાલીમ, દ્વિતીય પરીક્ષા, ${EVENT_CATEGORY_LABELS[eventCategory]})...`}
              className="flex-1 bg-white border border-amber-300 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-slate-900 focus:outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-200"
            />
            <button
              type="button"
              onClick={handleConfirmTraining}
              className="px-5 py-2.5 bg-amber-600 hover:bg-amber-700 text-white font-black rounded-xl text-xs sm:text-sm shadow transition flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
            >
              <ArrowRightCircle className="w-4 h-4 shrink-0" />
              સેવ કરો &amp; આગળ ખસેડો
            </button>
          </div>
        </div>
      )}

      {/* Date Pickers row */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6 max-w-2xl">
        <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-150">
          <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">આયોજન તારીખ</label>
          <div className="relative">
            <CalendarIcon className="absolute left-3 top-2.5 text-indigo-650 w-4 h-4" />
            <input
              type="date"
              value={meta.date}
              onChange={(e) => handleMetaChange("date", e.target.value)}
              className="w-full bg-white border border-slate-200 rounded-lg pl-9 pr-3 py-2 text-sm focus:border-indigo-500 text-indigo-900 font-bold transition"
            />
          </div>
        </div>

        <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-150">
          <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">વાર (ઓટો-મેળવેલ અથવા કસ્ટમ)</label>
          <div className="relative">
            <CalendarIcon className="absolute left-3 top-2.5 text-slate-400 w-4 h-4" />
            <input
              type="text"
              value={meta.dayOfWeek}
              onChange={(e) => handleMetaChange("dayOfWeek", e.target.value)}
              placeholder="વાર (દા.ત. બુધવાર)"
              className="w-full bg-white border border-slate-200 rounded-lg pl-9 pr-3 py-2 text-sm focus:border-indigo-505 text-indigo-700 font-bold transition"
            />
          </div>
        </div>
      </div>

      {/* Table block */}
      <p className="md:hidden text-[11px] font-bold text-indigo-700 bg-indigo-50 border border-indigo-100 rounded-lg px-3 py-1.5 mb-2 flex items-center gap-1.5">
        <Info className="w-3.5 h-3.5 shrink-0" />
        બધી કોલમ જોવા માટે કોષ્ટકને ડાબે-જમણે સ્ક્રોલ (Swipe) કરો →
      </p>
      <div className="overflow-x-auto rounded-xl border border-slate-200 shadow-sm bg-white mb-6">
        <table className="w-full text-left border-collapse min-w-[950px]">
          <thead>
            <tr className="bg-slate-50 text-indigo-950 font-bold text-xs uppercase border-b border-slate-200 font-display">
              <th className="py-2.5 px-2 text-center w-[6%] border-r border-slate-200">તાસ</th>
              <th className="py-2.5 px-2 text-center w-[10%] border-r border-slate-200">પદ્ધતિ</th>
              <th className="py-2.5 px-3 w-[15%] border-r border-slate-200">ધોરણ / વિષય</th>
              <th className="py-2.5 px-3 w-[20%] border-r border-slate-200">પ્રકરણ / પાઠ</th>
              <th className="py-2.5 px-3 w-[30%] border-r border-slate-200 font-semibold">શીખવવાનો મુદ્દો અને અધ્યયન નિષ્પત્તિ</th>
              <th className="py-2.5 px-3 w-[15%] border-r border-slate-200 text-center">સાધન (Teaching Aid)</th>
              <th className="py-2.5 px-3 w-[14%]">ગૃહકાર્ય (Homework)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((row, index) => {
              const mMode = !!row.isManualMode;
              
              const availableChapters = row.subject === "અન્ય"
                ? ["અન્ય શૈક્ષણિક/વહીવટી પ્રવૃત્તિઓ"]
                : Array.from(
                    new Set(
                      LESSON_DATABASE
                        .filter(item => item.Standard === row.standard && item.Subject === row.subject)
                        .map(item => item.Chapter)
                    )
                  );

              const availableTopics = row.subject === "અન્ય"
                ? [
                    "નોટબુક ડાયરી તપાસવી",
                    "વહીવટી કામગીરી",
                    "ઓનલાઇન ડેટા એન્ટ્રી",
                    "ઓફિસ વર્ક અને ફાઈલિંગ",
                    "શિષ્યવૃતિ યાદી કામગીરી",
                    "Udice+ રજિસ્ટર નોંધણી",
                    "અન્ય વિશેષ સહ-શૈક્ષણિક પ્રવૃત્તિ"
                  ].map(t => ({ Topic: t }))
                : LESSON_DATABASE
                    .filter(
                      item => 
                        item.Standard === row.standard && 
                        item.Subject === row.subject && 
                        item.Chapter === row.chapter
                    );

              return (
                <tr key={row.periodNo} className="hover:bg-slate-50/50 transition">
                  {/* Period No */}
                  <td className="py-2 px-1 border-r border-slate-100 text-center font-extrabold text-[13px] bg-slate-50 text-indigo-900 shadow-inner">
                    {row.periodNo}
                  </td>

                  {/* Method Toggle */}
                  <td className="py-2 px-1 border-r border-slate-200 text-center">
                    <button
                      type="button"
                      onClick={() => toggleManualMode(index)}
                      title={mMode ? "યાદીમાંથી પસંદ કરવા દબાવો" : "જાતે લખવા માટે દબાવો"}
                      className={`px-2 py-1.5 rounded-lg text-[10.5px] font-bold transition whitespace-nowrap cursor-pointer ${
                        mMode 
                          ? "bg-amber-100 text-amber-900 border border-amber-300" 
                          : "bg-indigo-50 text-indigo-900 border border-indigo-200"
                      }`}
                    >
                      {mMode ? "✍️ જાતે લખો" : "📋 યાદીમાંથી"}
                    </button>
                  </td>

                  {/* Standard & Subject selection */}
                  <td className="py-2 px-2 border-r border-slate-100">
                    <div className="space-y-1">
                      <select
                        value={row.standard}
                        disabled={mMode}
                        onChange={(e) => updateRowField(index, "standard", e.target.value)}
                        className="w-full bg-white border border-slate-205 rounded px-1.5 py-0.5 text-[11px] font-bold text-slate-800 disabled:bg-slate-100"
                      >
                        {STANDARDS.map(st => <option key={st} value={st}>ધોરણ {st}</option>)}
                      </select>
                      <select
                        value={row.subject}
                        onChange={(e) => handleSubjectChange(index, e.target.value)}
                        className="w-full bg-white border border-slate-205 rounded px-1.5 py-0.5 text-[11px] font-extrabold text-indigo-950"
                      >
                        <option value="">-- વિષય --</option>
                        {selectedTeacherSubjects.map(sub => <option key={sub} value={sub}>{sub}</option>)}
                        <option value="અન્ય" className="text-amber-700 font-bold">અન્ય (પ્રવૃત્તિ/ફ્રી તાસ)</option>
                      </select>
                    </div>
                  </td>

                  {/* Chapter / Lesson */}
                  <td className="py-2 px-2 border-r border-slate-100">
                    {mMode ? (
                      <textarea
                        value={row.chapter}
                        rows={2}
                        onChange={(e) => updateRowField(index, "chapter", e.target.value)}
                        placeholder="પાઠ/પ્રકરણનું નામ જાતે લખો..."
                        className="w-full bg-white border border-slate-200 rounded px-1.5 py-1 text-xs font-semibold focus:border-indigo-500 resize-none leading-normal"
                      />
                    ) : (
                      <select
                        value={row.chapter}
                        disabled={!row.subject}
                        onChange={(e) => handleChapterChange(index, e.target.value)}
                        className="w-full bg-white border border-slate-205 rounded px-1 py-1 text-[11px] font-bold text-slate-800 disabled:bg-slate-50 disabled:text-slate-400"
                      >
                        <option value="">-- પાઠ પસંદ કરો --</option>
                        {availableChapters.map(ch => <option key={ch} value={ch}>{ch}</option>)}
                      </select>
                    )}
                  </td>

                  {/* Topic / Learning Outcome */}
                  <td className="py-2 px-2.5 border-r border-slate-100">
                    {mMode ? (
                      <div className="space-y-1.5">
                        <textarea
                          value={row.topic}
                          rows={2}
                          onChange={(e) => updateRowField(index, "topic", e.target.value)}
                          placeholder="મુખ્ય શિક્ષણ મુદ્દો..."
                          className="w-full bg-white border border-slate-200 rounded px-1.5 py-0.5 text-xs font-bold focus:border-indigo-500 resize-none leading-normal"
                        />
                        <textarea
                          value={row.learningOutcome}
                          rows={2}
                          onChange={(e) => updateRowField(index, "learningOutcome", e.target.value)}
                          placeholder="અધ્યયન નિષ્પત્તિ..."
                          className="w-full bg-white border border-indigo-100 rounded px-1.5 py-0.5 text-[10.5px] font-semibold text-emerald-800 focus:border-indigo-500 resize-none leading-normal"
                        />
                      </div>
                    ) : (
                      <div className="space-y-1">
                        <select
                          value={row.topic}
                          disabled={!row.chapter}
                          onChange={(e) => handleTopicChange(index, e.target.value)}
                          className="w-full bg-white border border-slate-205 rounded px-1 py-1 text-[11px] font-bold text-slate-800 disabled:bg-slate-50 disabled:text-slate-400"
                        >
                          <option value="">-- શિક્ષણ મુદ્દો --</option>
                          {availableTopics.map(t => (
                            <option key={t.Topic} value={t.Topic}>
                              {t.Topic} {t.Teaching_Time ? `(સમય: ${t.Teaching_Time})` : ""}
                            </option>
                          ))}
                        </select>
                        {row.teachingTime && (
                          <div className="text-[10px] text-amber-800 bg-amber-50 border border-amber-200/50 rounded-md px-1.5 py-0.5 font-bold inline-flex items-center gap-1 select-none">
                            ⏱️ અપેક્ષિત સમય: {row.teachingTime}
                          </div>
                        )}
                        {row.learningOutcome && (
                          <div className="text-[10px] text-emerald-800 bg-emerald-50 border border-emerald-100/50 rounded p-1.5 font-semibold leading-relaxed">
                            <span className="font-extrabold text-emerald-900 block mb-0.5">અધ્યયન નિષ્પત્તિ:</span>
                            {row.learningOutcome}
                          </div>
                        )}
                      </div>
                    )}
                  </td>

                  {/* Teaching Aid Multi Select */}
                  <td className="py-2 px-2 border-r border-slate-100">
                    {mMode ? (
                      <input
                        type="text"
                        value={row.teachingAid}
                        onChange={(e) => updateRowField(index, "teachingAid", e.target.value)}
                        placeholder="સાધન નું નામ..."
                        className="w-full bg-white border border-slate-200 rounded px-1.5 py-1 text-xs font-medium focus:border-indigo-500"
                      />
                    ) : (
                      <div className="relative">
                        <button
                          type="button"
                          disabled={!row.topic}
                          onClick={() => setOpenAidIndex(openAidIndex === index ? null : index)}
                          className="w-full bg-slate-50 hover:bg-slate-100 disabled:bg-slate-100 disabled:text-slate-400 border border-slate-200 rounded px-1.5 py-1.5 text-[11px] font-bold text-slate-800 flex items-center justify-between gap-1 transition-all cursor-pointer"
                        >
                          <span className="truncate max-w-[125px]">
                            {row.teachingAid ? row.teachingAid : "-- સાધન પસંદ કરો --"}
                          </span>
                          <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        </button>
                        {openAidIndex === index && (
                          <>
                            <div 
                              className="fixed inset-0 z-40 bg-none" 
                              onClick={() => setOpenAidIndex(null)}
                            />
                            <div className="absolute left-0 right-0 mt-1 max-h-[220px] overflow-y-auto bg-white border border-indigo-150 rounded-xl shadow-xl p-2 z-50 animate-in fade-in slide-in-from-top-1 text-right">
                              <div className="text-[10px] font-extrabold text-indigo-950 border-b border-indigo-50 pb-1 mb-1.5 px-1 uppercase tracking-wide text-center">
                                સાધનો પસંદ કરો (એક કે વધુ)
                              </div>
                              <div className="space-y-1 text-right">
                                {TEACHING_AIDS.map((aid) => {
                                  const selectedAids = row.teachingAid ? row.teachingAid.split(", ").filter(Boolean) : [];
                                  const isSel = selectedAids.includes(aid);
                                  return (
                                    <button
                                      key={aid}
                                      type="button"
                                      onClick={() => {
                                        const next = isSel 
                                          ? selectedAids.filter(a => a !== aid)
                                          : [...selectedAids, aid];
                                        updateRowField(index, "teachingAid", next.join(", "));
                                      }}
                                      className={`w-full flex items-center gap-2 px-1.5 py-1.5 rounded text-[11px] font-semibold text-right transition cursor-pointer ${
                                        isSel 
                                          ? "bg-indigo-50 text-indigo-900 font-extrabold" 
                                          : "text-slate-600 hover:bg-slate-50"
                                      }`}
                                    >
                                      <span className={`w-3.5 h-3.5 rounded border flex items-center justify-center shrink-0 transition-all ${
                                        isSel 
                                          ? "bg-indigo-600 border-indigo-600" 
                                          : "border-slate-300 bg-white"
                                      }`}>
                                        {isSel && (
                                          <svg className="w-2.5 h-2.5 stroke-2 stroke-current text-white" viewBox="0 0 24 24" fill="none">
                                            <polyline points="20 6 9 17 4 12" />
                                          </svg>
                                        )}
                                      </span>
                                      <span className="truncate flex-1 text-right">{aid}</span>
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          </>
                        )}
                      </div>
                    )}
                  </td>

                  {/* Homework */}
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

      {/* Float helper footer info */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mt-6 bg-emerald-50/60 p-4 rounded-xl border border-emerald-100">
        <div className="text-xs text-slate-700 font-semibold flex items-center gap-2">
          <Info className="w-4 h-4 text-emerald-700 shrink-0" />
          <span>આજનું આયોજન તમારા ફોન/કોમ્પ્યુટરમાં સાચવવા માટે "સેવ કરો" બટન દબાવો.</span>
        </div>
        
        <button
          type="button"
          onClick={saveCurrentPlan}
          className="w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-sm rounded-xl shadow-sm transition transform active:scale-95 shrink-0 cursor-pointer"
        >
          <Save className="w-4 h-4" />
          આયોજન સેવ કરો 💾
        </button>
      </div>

      {/* Stepper Wizard Bottom Controls */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mt-6 pt-5 border-t border-slate-100">
        <button
          type="button"
          onClick={() => setActiveStep(1)}
          className="w-full sm:w-auto px-6 py-3 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold rounded-xl flex items-center justify-center gap-2 text-sm transition-all cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 shrink-0" />
          પાછલું પેજ (તમારી માહિતી)
        </button>
        
        <button
          type="button"
          onClick={() => {
            saveCurrentPlan();
            setActiveStep(3);
          }}
          className="w-full sm:w-auto px-8 py-3.5 bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold rounded-xl shadow-lg flex items-center justify-center gap-2 text-sm md:text-base border border-indigo-700 transition cursor-pointer"
        >
          આગળ વધો: જુઓ &amp; PDF ડાઉનલોડ કરો
          <ArrowRight className="w-4 h-4 shrink-0" />
        </button>
      </div>
    </motion.div>
  );
};
