import React from "react";
import { 
  Download, 
  Calendar as CalendarIcon, 
  ClipboardList, 
  FolderOpen, 
  Trash2, 
  CheckCircle2, 
  FileSpreadsheet, 
  ArrowLeft,
  Eye
} from "lucide-react";
import { LessonPlanRow, LessonPlanMeta, SavedLessonPlan } from "../types";
import { EVENT_CATEGORY_LABELS, resolveSpecialEventForDisplay, sanitizeStringArray } from "../utils/trainingShift";
import { formatEventDateHeader } from "../utils/pdfExport";

interface StepThreeExportProps {
  meta: LessonPlanMeta;
  rows: LessonPlanRow[];
  savedPlans: SavedLessonPlan[];
  loadSavedPlan: (plan: SavedLessonPlan) => void;
  deleteSavedPlan: (date: string) => void;
  downloadLessonPlanPdf: () => void;
  triggerDirectPrint: () => void;
  downloadRangePdf: () => void;
  rangeStartDate: string;
  setRangeStartDate: (d: string) => void;
  rangeEndDate: string;
  setRangeEndDate: (d: string) => void;
  includeEmptyDays: boolean;
  setIncludeEmptyDays: (v: boolean) => void;
  matchingPlansForRange: SavedLessonPlan[];
  formatDateGujarati: (d: string) => string;
  printAreaRef: React.RefObject<HTMLDivElement | null>;
  setActiveStep: (step: number) => void;
  setStatusMsg: (msg: { type: "success" | "error" | "info"; msg: string } | null) => void;
}

export const StepThreeExport: React.FC<StepThreeExportProps> = ({
  meta,
  rows,
  savedPlans,
  loadSavedPlan,
  deleteSavedPlan,
  downloadLessonPlanPdf,
  triggerDirectPrint,
  downloadRangePdf,
  rangeStartDate,
  setRangeStartDate,
  rangeEndDate,
  setRangeEndDate,
  includeEmptyDays,
  setIncludeEmptyDays,
  matchingPlansForRange,
  formatDateGujarati,
  printAreaRef,
  setActiveStep,
  setStatusMsg,
}) => {
  const [showPreviewModal, setShowPreviewModal] = React.useState(false);
  const currentSavedPlan = React.useMemo(
    () => savedPlans.find((p) => p.date === meta.date),
    [savedPlans, meta.date]
  );
  const currentSpecialEvent = React.useMemo(
    () => resolveSpecialEventForDisplay(currentSavedPlan || { date: meta.date, meta, rows }),
    [currentSavedPlan, meta, rows]
  );
  const currentSkipNotes = sanitizeStringArray(currentSavedPlan?.previousSkipNotes) || [];

  return (
    <div className="w-full max-w-3xl mx-auto flex flex-col gap-6 no-print">
      
      {/* Main Download Options Card */}
      <div className="bg-indigo-950 text-white p-6 rounded-2xl shadow-md border border-indigo-800">
        <div className="mb-4">
          <h3 className="text-lg font-bold font-display flex items-center gap-2 text-white">
            <CheckCircle2 className="w-5 h-5 text-amber-300 shrink-0" />
            દૈનિક આયોજન ડાઉનલોડ પેનલ
          </h3>
          <p className="text-xs text-indigo-200 mt-1">
            તમારું આયોજિત પત્રક પ્રીવ્યુ તરીકે જુઓ, પીડીએફ ફાઇલમાં સેવ કરો અથવા ડાયરેક્ટ પ્રિન્ટ કરવા મોકલો.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-4">
          <button
            type="button"
            onClick={() => setShowPreviewModal(true)}
            className="flex items-center justify-center gap-2 px-4 py-3.5 bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold rounded-xl transition duration-200 active:scale-95 text-xs sm:text-sm shadow-md border border-indigo-500 cursor-pointer"
          >
            <Eye className="w-4.5 h-4.5 shrink-0 text-amber-300" />
            ૧. પહેલા જુઓ (Preview)
          </button>
          <button
            type="button"
            onClick={downloadLessonPlanPdf}
            className="flex items-center justify-center gap-2 px-4 py-3.5 bg-amber-500 hover:bg-amber-400 text-slate-900 font-extrabold rounded-xl transition duration-200 active:scale-95 text-xs sm:text-sm shadow-md cursor-pointer"
          >
            <Download className="w-4 h-4 shrink-0" />
            ૨. PDF ડાઉનલોડ કરો
          </button>
          <button
            type="button"
            onClick={triggerDirectPrint}
            className="flex items-center justify-center gap-2 px-4 py-3.5 bg-white/10 hover:bg-white/20 text-white font-extrabold rounded-xl border border-white/20 transition duration-200 active:scale-95 text-xs sm:text-sm shadow-md cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4 shrink-0 text-emerald-300" />
            ૩. સીધું પ્રિન્ટ કરો
          </button>
        </div>
      </div>

      {/* Range PDF Report Card */}
      <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-700">
        <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-100 flex items-center gap-1.5 font-display border-b border-slate-100 dark:border-slate-800 pb-3 mb-3">
          <CalendarIcon className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
          તારીખ ગાળા રિપોર્ટ (PDF ડાઉનલોડ એકસાથે)
        </h3>
        <p className="text-xs text-slate-600 dark:text-slate-400 mb-4 leading-normal">
          પસંદ કરેલી બે તારીખો વચ્ચેના તમામ સેવ કરેલા આયોજનોની એક સંયુક્ત PDF ફાઇલ ડાઉનલોડ કરો.
        </p>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
          <div>
            <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">શરૂઆતની તારીખ</label>
            <input
              type="date"
              value={rangeStartDate}
              onChange={(e) => setRangeStartDate(e.target.value)}
              className="w-full min-h-[44px] bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-900 dark:text-slate-100"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">અંતિમ તારીખ</label>
            <input
              type="date"
              value={rangeEndDate}
              onChange={(e) => setRangeEndDate(e.target.value)}
              className="w-full min-h-[44px] bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-900 dark:text-slate-100"
            />
          </div>
        </div>

        <div className="bg-indigo-50/70 dark:bg-indigo-950/40 p-3 rounded-xl border border-indigo-100 dark:border-indigo-800/70 mb-4 flex items-center gap-2.5 min-h-[44px]">
          <input
            type="checkbox"
            id="include-empty"
            checked={includeEmptyDays}
            onChange={(e) => setIncludeEmptyDays(e.target.checked)}
            className="w-4 h-4 accent-indigo-600 shrink-0"
          />
          <label htmlFor="include-empty" className="text-xs font-bold text-indigo-950 dark:text-indigo-200 cursor-pointer select-none">
            ખાલી/અન-સેવ્ડ દિવસો પણ પ્રિન્ટ કરો (બાય-ડિફોલ્ટ ફક્ત સેવ કરેલા દિવસો જ પ્રિન્ટ થશે)
          </label>
        </div>

        <div className="space-y-2.5">
          <div className="text-xs font-bold text-indigo-900 dark:text-indigo-200 bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-800/60 px-3 py-2.5 rounded-xl flex items-center justify-between">
            <span className="tabular-nums">ગાળામાં મળ્યા: {matchingPlansForRange.length} દિવસો</span>
            {matchingPlansForRange.length > 0 && (
              <span className="text-xs font-extrabold text-indigo-700 dark:text-indigo-300 tabular-nums">
                {matchingPlansForRange.length} પેજ PDF
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={downloadRangePdf}
            disabled={matchingPlansForRange.length === 0}
            className="w-full min-h-[46px] flex items-center justify-center gap-2 py-2.5 px-4 bg-indigo-900 hover:bg-indigo-800 text-white font-extrabold rounded-xl text-xs sm:text-sm transition disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-400 disabled:cursor-not-allowed cursor-pointer"
          >
            <Download className="w-4 h-4 shrink-0" />
            સંયુક્ત PDF ડાઉનલોડ કરો
          </button>
        </div>
      </div>

      {/* List of Saved Plans (History List) */}
      <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-700">
        <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-100 mb-3 flex items-center gap-1.5 font-display border-b border-slate-100 dark:border-slate-800 pb-2.5 tabular-nums">
          <ClipboardList className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
          સેવ કરેલ આયોજન ઇતિહાસ ({savedPlans.length})
        </h3>
        
        {savedPlans.length === 0 ? (
          <div className="flex flex-col items-center justify-center text-center p-6 border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50/50 dark:bg-slate-800/40">
            <ClipboardList className="w-6 h-6 text-slate-400 mb-1" />
            <p className="text-xs text-slate-500 dark:text-slate-400 font-bold">કોઈ ઈતિહાસ રેકોર્ડ મળ્યો નથી.</p>
          </div>
        ) : (
          <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
            {savedPlans.map((plan) => {
              const ev = resolveSpecialEventForDisplay(plan);
              const skipNotes = sanitizeStringArray(plan.previousSkipNotes) || [];
              const dateRangeText =
                ev && ev.endDate && ev.endDate !== ev.startDate
                  ? `${formatDateGujarati(ev.startDate)} થી ${formatDateGujarati(ev.endDate)}`
                  : formatDateGujarati(plan.date);
              return (
              <div 
                key={plan.date} 
                className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700 transition"
              >
                <div className="flex flex-col min-w-0">
                  <span className="text-xs font-extrabold text-slate-900 dark:text-slate-100 tabular-nums">
                    {dateRangeText}
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5 mt-1">
                    <span className="text-[11px] font-semibold text-indigo-700 dark:text-indigo-300">
                      {ev && ev.endDate && ev.endDate !== ev.startDate ? "ખાસ આયોજન" : plan.meta?.dayOfWeek || ""}
                    </span>
                    {ev && (
                      <span className="text-[11px] font-bold text-amber-800 dark:text-amber-300">
                        • {EVENT_CATEGORY_LABELS[ev.category] || "નોંધ"} : {ev.title}
                      </span>
                    )}
                    {skipNotes.length > 0 && (
                      <span className="text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                        • {skipNotes.join(" | ")}
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      loadSavedPlan(plan);
                      setActiveStep(2);
                      setStatusMsg({ type: "success", msg: `${formatDateGujarati(plan.date)} નું આયોજન કોષ્ટકમાં લોડ થયું છે.` });
                    }}
                    className="inline-flex items-center gap-1 px-3 py-2 min-h-[40px] bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 text-indigo-800 dark:text-indigo-200 font-bold text-xs rounded-xl transition border border-indigo-200 dark:border-indigo-800 cursor-pointer"
                    title="કોષ્ટકમાં ખોલો"
                  >
                    <FolderOpen className="w-3.5 h-3.5" />
                    ખોલો
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteSavedPlan(plan.date)}
                    className="inline-flex items-center gap-1 px-3 py-2 min-h-[40px] bg-rose-50 dark:bg-rose-950/50 hover:bg-rose-100 dark:hover:bg-rose-900/60 text-rose-700 dark:text-rose-300 font-bold text-xs rounded-xl transition border border-rose-200 dark:border-rose-800 cursor-pointer"
                    title="કાઢી નાખો"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    હટાવો
                  </button>
                </div>
              </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Dynamic Render: Modal / Offscreen Responsive Container */}
      <div 
        className={showPreviewModal 
          ? "fixed inset-0 bg-slate-950/85 backdrop-blur-sm z-50 flex items-center justify-center p-2 sm:p-4 overflow-y-auto no-print" 
          : "absolute opacity-0 pointer-events-none -left-[9999px] -top-[9999px] overflow-hidden no-print"
        }
      >
        <div 
          className="relative bg-slate-100 rounded-3xl max-w-4xl w-full p-4 md:p-6 lg:p-8 max-h-[96vh] overflow-y-auto flex flex-col items-center shadow-2xl border border-indigo-950/20"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Modal Header */}
          <div className="w-full flex items-center justify-between mb-4 pb-3 border-b border-slate-200/80">
            <div className="flex items-center gap-2">
              <span className="w-1.5 h-6 bg-indigo-650 rounded-full inline-block"></span>
              <h3 className="text-sm sm:text-base md:text-lg font-extrabold text-indigo-950 font-display">
                દૈનિક આયોજન પોથી - પ્રીવ્યુ પત્રક
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setShowPreviewModal(false)}
              className="p-2 px-4 bg-rose-600 hover:bg-rose-700 text-white font-extrabold rounded-xl text-xs transition duration-150 cursor-pointer shadow-md select-none"
            >
              પૂર્ણ કરો (Close) ❌
            </button>
          </div>

          {/* Exact A4 scaling viewport frame */}
          <div className="w-full overflow-x-auto bg-slate-200/40 p-2 sm:p-4 rounded-2xl border border-slate-300 flex justify-center max-h-[70vh] shadow-inner mb-4 overflow-y-auto">
            
            {/* Visual A4 paper preview node */}
            <div 
              ref={printAreaRef}
              id="print-a4-preview-node"
              className="print-preview-a4 w-[794px] h-[1123px] bg-white text-[13px] leading-relaxed p-[32px] shadow-2xl relative flex flex-col justify-between select-none shrink-0"
              style={{
                fontFamily: '"Anek Gujarati", "Inter", sans-serif',
              }}
            >
              {/* Header info */}
              <div>
                <div className="border-4 text-center rounded-xl mb-4 relative overflow-hidden font-sans" style={{ borderColor: "#312e81", backgroundColor: "#f5f7ff", padding: "10px" }}>
                  <h2 className="text-3xl font-extrabold text-indigo-950 font-display tracking-tight mb-1">
                    દૈનિક આયોજન પોથી
                  </h2>
                  
                  <p className="text-sm font-bold text-slate-700 tracking-wide mb-1 flex items-center justify-center gap-1">
                    <span className="text-indigo-800 font-extrabold mr-1">શાળા:</span> {meta.schoolName || "(શાળાનું નામ)"}
                  </p>
                  
                  <p className="text-xs font-bold text-slate-500 flex items-center justify-center gap-1">
                    વિષય શિક્ષક: <span className="text-indigo-950 font-extrabold text-[13px]">{meta.teacherName || "(તમારું નામ)"}</span>
                  </p>
                </div>

                {/* Date / Day strip */}
                <div className="grid grid-cols-2 bg-gradient-to-r from-blue-900 to-indigo-950 text-white font-extrabold px-4 py-2.5 rounded-lg mb-2.5 shadow-md font-sans">
                  <div>
                    શિક્ષણ તારીખ:{" "}
                    <span className="text-amber-400">
                      {currentSpecialEvent && currentSpecialEvent.endDate && currentSpecialEvent.endDate !== currentSpecialEvent.startDate
                        ? `${formatDateGujarati(currentSpecialEvent.startDate)} થી ${formatDateGujarati(currentSpecialEvent.endDate)}`
                        : formatDateGujarati(meta.date)}
                    </span>
                  </div>
                  <div className="text-right">
                    શિક્ષણ વાર:{" "}
                    <span className="text-amber-400">
                      {currentSpecialEvent && currentSpecialEvent.endDate && currentSpecialEvent.endDate !== currentSpecialEvent.startDate
                        ? "ખાસ આયોજન"
                        : meta.dayOfWeek || "—"}
                    </span>
                  </div>
                </div>

                {/* Compact previous skip notes strip */}
                {currentSkipNotes.length > 0 && (
                  <div className="mb-2.5 px-3 py-1.5 rounded-lg bg-amber-50 border border-amber-400 border-l-4 border-l-amber-600 text-[11px] font-extrabold text-amber-950 font-sans">
                    <span className="text-amber-700 mr-1.5">📌 અગાઉના દિવસની નોંધ:</span>
                    {currentSkipNotes.join("  |  ")}
                  </div>
                )}

                {/* Big Banner for Special Event OR 8 Period Preview Table */}
                {currentSpecialEvent ? (
                  <div className="border-4 border-amber-600 rounded-2xl bg-amber-50 min-h-[680px] flex flex-col items-center justify-center text-center px-10 py-14 font-sans">
                    <div className="bg-amber-600 text-white text-sm font-black px-6 py-2 rounded-full mb-6">
                      {EVENT_CATEGORY_LABELS[currentSpecialEvent.category] || "ખાસ નોંધ"}
                    </div>
                    <div className="text-xl font-extrabold text-slate-800 border-b-2 border-dashed border-amber-500 pb-3 mb-6">
                      {formatEventDateHeader(currentSpecialEvent)}
                    </div>
                    <div className="text-5xl font-black text-amber-950 leading-tight break-words max-w-full">
                      {currentSpecialEvent.title}
                    </div>
                    <p className="text-sm font-bold text-slate-600 mt-6">
                      {currentSpecialEvent.endDate && currentSpecialEvent.endDate !== currentSpecialEvent.startDate
                        ? "આ દિવસો દરમિયાન નિયમિત શિક્ષણ કાર્ય બંધ / ખાસ આયોજન"
                        : "આ દિવસે નિયમિત શિક્ષણ કાર્ય બંધ / ખાસ આયોજન"}
                    </p>
                  </div>
                ) : (
                <div className="border border-indigo-950 rounded-lg overflow-hidden shadow-sm font-sans">
                  <table className="w-full text-left border-collapse text-indigo-950">
                    <thead>
                      <tr className="bg-indigo-950 text-white font-extrabold text-xs">
                        <th className="py-2.5 px-2 text-center border-r border-white w-[6%]">તાસ</th>
                        <th className="py-2.5 px-2 text-center border-r border-white w-[14%]">ધોરણ / વિષય</th>
                        <th className="py-2.5 px-3 border-r border-white w-[18%]">પ્રકરણ / પાઠ</th>
                        <th className="py-2.5 px-3 border-r border-white w-[46%]">શીખવવાનો મુદ્દો અને અધ્યયન નિષ્પત્તિ</th>
                        <th className="py-2.5 px-3 w-[16%]">શૈક્ષણિક સાધનો</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((row, rIdx) => {
                        const bg = rIdx % 2 === 0 ? "#ffffff" : "#f8fafc";
                        const hasContent = !!(row.subject || row.topic);
                        
                        return (
                          <tr key={row.periodNo} style={{ backgroundColor: bg }} className="border-b border-slate-200 text-[11px] h-[86px]">
                            <td className="py-2 px-1 text-center font-extrabold border-r border-indigo-950 text-indigo-900 bg-slate-50 text-[11.5px]">
                              {row.periodNo}
                            </td>
                            <td className="py-2 px-1 text-center font-extrabold border-r border-indigo-950 leading-tight">
                              {hasContent ? (
                                <>
                                  <div className="text-[9.5px] text-indigo-700 font-bold mb-0.5 font-sans">ધોરણ {row.standard}</div>
                                  <div className="text-[11px] text-slate-900 font-extrabold font-sans">{row.subject}</div>
                                </>
                              ) : <span className="text-slate-300 font-normal">—</span>}
                            </td>
                            <td className="py-2 px-2.5 font-bold border-r border-indigo-950 text-slate-800 leading-snug font-sans">
                              {row.chapter ? row.chapter : <span className="text-slate-300 font-normal">—</span>}
                            </td>
                            <td className="py-2 px-3 border-r border-indigo-950 text-slate-800 leading-snug font-sans">
                              {hasContent ? (
                                <>
                                  <div className="font-extrabold text-slate-950 text-[11px]">
                                    {row.topic} {row.teachingTime ? `(સમય: ${row.teachingTime})` : ""}
                                  </div>
                                  {row.learningOutcome && (
                                    <div className="text-[9px] text-emerald-700/90 font-medium border-t border-dashed border-slate-200 mt-1 pt-1">
                                      <span className="font-bold text-emerald-800">અધ્યયન નિષ્પત્તિ:</span> {row.learningOutcome}
                                    </div>
                                  )}
                                </>
                              ) : <span className="text-slate-300 font-normal">—</span>}
                            </td>
                            <td className="py-2 px-2.5 text-center font-bold text-slate-700 leading-snug font-sans">
                              {row.teachingAid ? (
                                <div className="text-[10px] text-amber-800 font-extrabold leading-snug">
                                  {row.teachingAid}
                                </div>
                              ) : <span className="text-slate-300 font-normal">—</span>}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                )}
              </div>

              {/* Footer signatures */}
              <div className="mt-auto w-full">
                <div className="text-center text-[10px] text-slate-400 font-bold mb-7 border-t border-slate-150 pt-2 flex items-center justify-between font-sans">
                  <span>* સંયુક્ત દૈનિક પાઠ આયોજન અહેવાલ (પત્રક પેજ ૧)</span>
                  <span>પત્રક આઈડી: LP-{meta.date?.replace(/-/g, "")}</span>
                </div>

                <div className="flex justify-between items-end px-4 font-sans">
                  <div className="text-center">
                    <div className="w-[130px] mb-1.5" style={{ borderBottom: "1.5px solid #1e1b4b" }}></div>
                    <p className="text-[11px] font-bold text-slate-800">શિક્ષકની સહી</p>
                    <p className="text-[9.5px] text-indigo-700 font-extrabold">{meta.teacherName}</p>
                  </div>
                  
                  <div className="text-center">
                    <div className="w-[130px] mb-1.5" style={{ borderBottom: "1.5px solid #1e1b4b" }}></div>
                    <p className="text-[11px] font-bold text-slate-800">આચાર્યશ્રીની સહી</p>
                    <p className="text-[9.5px] text-slate-400">{meta.schoolName || "સરકારી શાળા"}</p>
                  </div>
                </div>
              </div>

            </div>
          </div>

          {/* Modal Footer */}
          <div className="w-full flex flex-col sm:flex-row items-center justify-between gap-3 pt-3 border-t border-slate-200">
            <span className="text-xs font-bold text-slate-500">
              * A4 સિંગલ પેજ આયોજન સેટિંગ્સ
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={downloadLessonPlanPdf}
                className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-900 font-extrabold rounded-xl transition text-xs sm:text-sm cursor-pointer shadow-md"
              >
                પ્રિન્ટ PDF સેવ કરો
              </button>
              <button
                type="button"
                onClick={triggerDirectPrint}
                className="px-4 py-2 bg-indigo-650 hover:bg-indigo-700 text-white font-extrabold rounded-xl transition text-xs sm:text-sm cursor-pointer shadow-md"
              >
                ડાયરેક્ટ પ્રિન્ટ
              </button>
            </div>
          </div>

        </div>
      </div>

      {/* Step 3 navigation back control */}
      <div className="flex items-center mt-4 border-t border-slate-200 dark:border-slate-700 pt-4 no-print">
        <button
          type="button"
          onClick={() => setActiveStep(2)}
          className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-bold rounded-xl flex items-center justify-center gap-2 text-sm transition cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 shrink-0" />
          પાછા આયોજન પર જાઓ
        </button>
      </div>

    </div>
  );
};
