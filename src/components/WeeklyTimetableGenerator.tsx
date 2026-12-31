import React, { useState, useEffect, useMemo } from "react";
import { 
  Calendar, 
  Clock, 
  Sparkles, 
  CheckCircle2, 
  AlertCircle, 
  HelpCircle, 
  CalendarDays, 
  Plus, 
  Trash2, 
  BookOpen, 
  ArrowRight,
  Info,
  CalendarCheck,
  Check,
  X,
  Play
} from "lucide-react";
import { DatabaseRow, SavedLessonPlan, LessonPlanRow, WeeklyTimetable, WeeklyPeriod } from "../types";

interface WeeklyTimetableGeneratorProps {
  userSubjects: string[];
  subjectDatabase: DatabaseRow[];
  onGenerationComplete: (generatedPlans: SavedLessonPlan[]) => void;
  onClose: () => void;
  demoMaxDays?: number;
}

// Gujarati Days list matching timetable columns
const GUJARATI_DAYS_LIST = ["સોમવાર", "મંગળવાર", "બુધવાર", "ગુરુવાર", "શુક્રવાર", "શનિવાર"];

export const WeeklyTimetableGenerator: React.FC<WeeklyTimetableGeneratorProps> = ({
  userSubjects,
  subjectDatabase,
  onGenerationComplete,
  onClose,
  demoMaxDays,
}) => {
  // Master Timetable State: Initialize Mon-Sat with 8 periods each and persist
  const [timetable, setTimetable] = useState<WeeklyTimetable>(() => {
    try {
      const saved = localStorage.getItem("lp_master_timetable_v1");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
          return parsed as WeeklyTimetable;
        }
      }
    } catch (e) {
      console.error("Failed to parse saved master timetable", e);
    }
    const initial: WeeklyTimetable = {};
    GUJARATI_DAYS_LIST.forEach((day) => {
      initial[day] = Array.from({ length: 8 }, (_, i) => ({
        type: "free",
        value: "",
        standard: "9"
      }));
    });
    return initial;
  });

  // Persist timetable on every change
  useEffect(() => {
    try {
      localStorage.setItem("lp_master_timetable_v1", JSON.stringify(timetable));
    } catch (e) {
      console.error("Failed to save master timetable", e);
    }
  }, [timetable]);

  // Modal & Generation States
  const [showConfigModal, setShowConfigModal] = useState(false);
  const [startDate, setStartDate] = useState(() => {
    const today = new Date();
    return today.toISOString().split("T")[0];
  });
  const [endDate, setEndDate] = useState(() => {
    const future = new Date();
    future.setDate(future.getDate() + 30); // 30 days range default
    return future.toISOString().split("T")[0];
  });

  // Holiday Selection
  const [selectedHolidays, setSelectedHolidays] = useState<string[]>([]);
  const [selectedLeaves, setSelectedLeaves] = useState<string[]>([]);
  
  // Generation output tracking
  const [generating, setGenerating] = useState(false);
  const [genProgress, setGenProgress] = useState(0);
  const [genMessage, setGenMessage] = useState("");

  // Edit state for master weekly schedule cells
  const [selectedDay, setSelectedDay] = useState("સોમવાર");
  const [selectedPeriod, setSelectedPeriod] = useState<number>(0); // 0 to 7 index

  // Get days in selected range
  const datesInRange = useMemo(() => {
    if (!startDate || !endDate || startDate > endDate) return [];
    const dates: { dateStr: string; dayName: string; isSunday: boolean }[] = [];
    const start = new Date(startDate);
    const end = new Date(endDate);
    
    // Safety cap at 366 days (1 year)
    let current = new Date(start);
    let limit = 0;
    const maxCap = demoMaxDays && demoMaxDays > 0 ? demoMaxDays : 366;
    while (current <= end && limit < maxCap) {
      const y = current.getFullYear();
      const m = String(current.getMonth() + 1).padStart(2, '0');
      const d = String(current.getDate()).padStart(2, '0');
      const dateStr = `${y}-${m}-${d}`;
      
      const dayIdx = current.getDay();
      const isSunday = dayIdx === 0;
      
      // Gujarati day mapping
      const gujDays = ["રવિવાર", "સોમવાર", "મંગળવાર", "બુધવાર", "ગુરુવાર", "શુક્રવાર", "શનિવાર"];
      const dayName = gujDays[dayIdx];

      dates.push({ dateStr, dayName, isSunday });
      current.setDate(current.getDate() + 1);
      limit++;
    }
    return dates;
  }, [startDate, endDate, demoMaxDays]);

  // Update cell values in the Master Timetable
  const updateCell = (day: string, periodIdx: number, field: keyof WeeklyPeriod, value: string) => {
    setTimetable((prev) => {
      const updatedDay = [...prev[day]];
      updatedDay[periodIdx] = {
        ...updatedDay[periodIdx],
        [field]: value
      };
      return {
        ...prev,
        [day]: updatedDay
      };
    });
  };

  // Toggle Holiday or Leave for a specific date
  const toggleHoliday = (dateStr: string) => {
    setSelectedLeaves(prev => prev.filter(d => d !== dateStr));
    setSelectedHolidays(prev => 
      prev.includes(dateStr) ? prev.filter(d => d !== dateStr) : [...prev, dateStr]
    );
  };

  const toggleLeave = (dateStr: string) => {
    setSelectedHolidays(prev => prev.filter(d => d !== dateStr));
    setSelectedLeaves(prev => 
      prev.includes(dateStr) ? prev.filter(d => d !== dateStr) : [...prev, dateStr]
    );
  };

  // Main 1-Click Lesson Planning Generation Engine!
  const generateLessonPlans = async () => {
    setGenerating(true);
    setGenProgress(5);
    setGenMessage("તમારો વિષય સિલેબસ ડેટાબેઝ ઇન્ડેક્સ તૈયાર થઈ રહ્યો છે...");

    // 1. Group subjectDatabase by Subject to progress sequentially
    // Format: key is Subject, value is DatabaseRow[]
    const syllabusBySubject: Record<string, DatabaseRow[]> = {};
    subjectDatabase.forEach((row) => {
      if (!syllabusBySubject[row.Subject]) {
        syllabusBySubject[row.Subject] = [];
      }
      syllabusBySubject[row.Subject].push(row);
    });

    // 2. Track progressive index pointers for each subject
    const subjectPointers: Record<string, number> = {};
    userSubjects.forEach((sub) => {
      subjectPointers[sub] = 0;
    });

    const generatedPlans: SavedLessonPlan[] = [];

    // 3. Process day-by-day
    const validDates = datesInRange;
    const totalDays = validDates.length;

    for (let i = 0; i < totalDays; i++) {
      const { dateStr, dayName, isSunday } = validDates[i];
      
      // Update visual progress
      const percent = Math.floor(((i + 1) / totalDays) * 90) + 5;
      setGenProgress(percent);
      setGenMessage(`તારીખ: ${dateStr} (${dayName}) આયોજન તૈયાર થઈ રહ્યું છે...`);

      // Delay a tiny bit for beautiful progressive animation
      await new Promise(r => setTimeout(r, 40));

      // Check if Sunday, Holiday, or Leave
      const isHoliday = selectedHolidays.includes(dateStr);
      const isLeave = selectedLeaves.includes(dateStr);

      const meta = {
        date: dateStr,
        dayOfWeek: dayName,
        teacherName: localStorage.getItem("lp_user_name") || "",
        schoolName: localStorage.getItem("lp_school_name") || ""
      };

      const rows: LessonPlanRow[] = [];

      if (isSunday || isHoliday || isLeave) {
        // Create an empty/holiday day sheet
        for (let p = 1; p <= 8; p++) {
          rows.push({
            periodNo: p,
            standard: "",
            subject: isSunday ? "સાપ્તાહિક રજા (રવિવાર)" : isHoliday ? "જાહેર તહેવાર રજા" : "શિક્ષક રજા (Leave)",
            chapter: "",
            topic: "",
            learningOutcome: "",
            teachingAid: "",
            homework: ""
          });
        }
      } else {
        // Teach day: Load schedule for this day
        const daySchedule = timetable[dayName] || [];
        
        for (let p = 0; p < 8; p++) {
          const schedulePeriod = daySchedule[p];
          const periodNo = p + 1;

          if (schedulePeriod && schedulePeriod.type === "subject") {
            const subject = schedulePeriod.value;
            const standard = schedulePeriod.standard;
            
            // Fetch next topic from database sequentially
            const list = syllabusBySubject[subject] || [];
            const pointer = subjectPointers[subject] || 0;

            if (list.length > 0) {
              const dbRow = list[pointer % list.length]; // loop syllabus if we exceed
              
              rows.push({
                periodNo,
                standard: standard || dbRow.Standard,
                subject: dbRow.Subject,
                chapter: dbRow.Chapter,
                topic: dbRow.Topic,
                learningOutcome: dbRow.Learning_Outcome,
                teachingAid: dbRow.Teaching_Aid,
                homework: dbRow.Homework
              });

              // Increment pointer to get next topic on next occurrence of this subject
              subjectPointers[subject] = pointer + 1;
            } else {
              // No DB topics found for this subject, default empty row
              rows.push({
                periodNo,
                standard: standard || "9",
                subject: subject,
                chapter: "સામાન્ય અભ્યાસક્રમ ચર્ચા",
                topic: "પુનરાવર્તન અને મૂલ્યાંકન",
                learningOutcome: "ચલાવેલ પ્રકરણોનું દઢીકરણ થાય છે",
                teachingAid: "બ્લેક બોર્ડ",
                homework: "સ્વાધ્યાય કાર્ય કરવું"
              });
            }
          } else if (schedulePeriod && schedulePeriod.type === "office") {
            rows.push({
              periodNo,
              standard: "",
              subject: "વહીવટી કાર્ય",
              chapter: "શાળા ઓફિસ કામ",
              topic: "સરકારી કચેરી સંબંધી કામગીરી અથવા વહીવટી નોંધણી",
              learningOutcome: "વહીવટી ફરજો પૂર્ણ થાય છે",
              teachingAid: "નોંધ વહી",
              homework: ""
            });
          } else if (schedulePeriod && schedulePeriod.type === "other") {
            rows.push({
              periodNo,
              standard: "",
              subject: "અન્ય પ્રવૃત્તિ",
              chapter: "સહ અભ્યાસિક પ્રવૃત્તિ",
              topic: schedulePeriod.value || "સાંસ્કૃતિક, રમત-ગમત અથવા બાલસભા પ્રવૃત્તિ",
              learningOutcome: "વિદ્યાર્થીઓનો સર્વાંગી વિકાસ થાય છે",
              teachingAid: "સાધનો",
              homework: ""
            });
          } else {
            // Free / empty period
            rows.push({
              periodNo,
              standard: "",
              subject: "ખાલી તાસ",
              chapter: "",
              topic: "",
              learningOutcome: "",
              teachingAid: "",
              homework: ""
            });
          }
        }
      }

      generatedPlans.push({
        date: dateStr,
        meta,
        rows
      });
    }

    setGenProgress(100);
    setGenMessage(`આયોજન સફળતાપૂર્વક પૂર્ણ! કુલ ${generatedPlans.length} દિવસોનું આયોજન બોર્ડ ડેટાબેઝમાં સાચવવામાં આવી રહ્યું છે...`);
    await new Promise(r => setTimeout(r, 1000));

    // Upload to server
    const phone = localStorage.getItem("lp_phone") || "";
    const sessionId = localStorage.getItem("lp_sessionId") || "";
    
    if (phone && sessionId) {
      try {
        // First retrieve existing plans to merge them
        const loadRes = await fetch(`/api/plans?phone=${phone}&sessionId=${sessionId}`);
        const loadData = await loadRes.json();
        
        let mergedPlans = userPlansMerge(loadData.plans || [], generatedPlans);

        await fetch("/api/plans", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ phone, sessionId, plans: mergedPlans })
        });
      } catch (err) {
        console.error("Cloud upload error during bulk generation", err);
      }
    }

    setGenerating(false);
    setShowConfigModal(false);
    onGenerationComplete(generatedPlans);
  };

  // Helper to merge newly bulk-generated plans, replacing existing dates to avoid duplicates
  const userPlansMerge = (existing: SavedLessonPlan[], generated: SavedLessonPlan[]) => {
    const datesMap = new Map<string, SavedLessonPlan>();
    existing.forEach(p => datesMap.set(p.date, p));
    generated.forEach(p => datesMap.set(p.date, p)); // Overwrites duplicates
    return Array.from(datesMap.values()).sort((a, b) => a.date.localeCompare(b.date));
  };

  return (
    <div className="bg-white rounded-3xl shadow-xl border border-slate-200 overflow-hidden mb-8 no-print animate-fadeIn">
      
      {/* Title */}
      <div className="bg-indigo-950 p-6 text-white flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-amber-500 rounded-xl flex items-center justify-center text-indigo-950 font-bold">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg md:text-xl font-extrabold font-display">સાપ્તાહિક માસ્ટર ટાઇમ ટેબલ</h2>
            <p className="text-xs text-indigo-200 mt-0.5">દરરોજના ૮ તાસનું તમારું પિરીયડ આયોજન સેટ કરી ૧-ક્લિકમાં આખા મહિના કે વર્ષનું આયોજન કરો!</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white text-xs font-bold rounded-lg transition cursor-pointer"
        >
          બંધ કરો
        </button>
      </div>

      {/* Grid Content */}
      <div className="p-6">
        <div className="bg-indigo-50/70 border border-indigo-100 p-4 rounded-2xl text-xs text-indigo-950 leading-relaxed font-bold mb-6 flex gap-2">
          <Info className="w-5 h-5 text-indigo-600 shrink-0" />
          <div>
            <p>આયોજન પ્રક્રિયા:</p>
            <ol className="list-decimal list-inside space-y-1 text-[11px] text-slate-600 mt-1">
              <li>નીચે સોમવાર થી શનિવારના કોષ્ટકમાં તમારા ૮ તાસ કસ્ટમાઇઝ કરો (વિષય શિક્ષણ, વહીવટી કામ, કે ખાલી તાસ).</li>
              <li>"એકસાથે આખું આયોજન કરો" બટન દબાવો, તારીખો પસંદ કરો અને રજાઓ ટીક કરો.</li>
              <li>સિસ્ટમ આપમેળે દરરોજના તાસ વાઇઝ વિષય સિલેબસના મુદ્દાઓ અને અધ્યયન નિષ્પત્તિ ક્રમવાર ગોઠવીને તમામ પીડીએફ પેજીસ એક જ ક્લિકમાં તૈયાર કરી આપશે!</li>
            </ol>
          </div>
        </div>

        {/* Desktop Timetable Editor */}
        <div className="overflow-x-auto border border-slate-200 rounded-2xl mb-6">
          <table className="w-full text-center border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-700">
                <th className="py-3 px-4 text-left border-r border-slate-200 w-24">તાસ (Period)</th>
                {GUJARATI_DAYS_LIST.map((day) => (
                  <th key={day} className="py-3 px-2 border-r border-slate-200 min-w-[130px] font-display">
                    {day}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-xs font-semibold">
              {Array.from({ length: 8 }).map((_, periodIdx) => {
                const periodNo = periodIdx + 1;
                return (
                  <tr key={periodIdx} className="hover:bg-slate-50/50 transition">
                    <td className="py-3.5 px-4 font-extrabold text-indigo-950 text-center bg-slate-50 border-r border-slate-200">
                      તાસ {periodNo}
                    </td>
                    {GUJARATI_DAYS_LIST.map((day) => {
                      const cell = timetable[day][periodIdx];
                      return (
                        <td key={day} className="p-2 border-r border-slate-200 text-center">
                          <div className="space-y-1.5">
                            {/* Type selector */}
                            <select
                              value={cell.type}
                              onChange={(e) => updateCell(day, periodIdx, "type", e.target.value as any)}
                              className="w-full text-[10.5px] font-bold text-slate-700 bg-white border border-slate-200 rounded-lg px-1.5 py-1 focus:border-indigo-500"
                            >
                              <option value="free">ખાલી તાસ</option>
                              <option value="subject">વિષય શિક્ષણ</option>
                              <option value="office">વહીવટી કાર્ય</option>
                              <option value="other">અન્ય પ્રવૃત્તિ</option>
                            </select>

                            {/* Conditional inputs */}
                            {cell.type === "subject" && (
                              <div className="space-y-1">
                                <select
                                  value={cell.value}
                                  onChange={(e) => updateCell(day, periodIdx, "value", e.target.value)}
                                  className="w-full text-[11px] font-extrabold text-indigo-950 bg-amber-50 border border-amber-200 rounded-lg px-1 py-1"
                                >
                                  <option value="">વિષય પસંદ કરો</option>
                                  {userSubjects.map(s => (
                                    <option key={s} value={s}>{s}</option>
                                  ))}
                                </select>
                                <div className="flex gap-1">
                                  <span className="text-[9px] text-slate-400 font-bold shrink-0 self-center">ધોરણ:</span>
                                  <select
                                    value={cell.standard}
                                    onChange={(e) => updateCell(day, periodIdx, "standard", e.target.value)}
                                    className="w-full text-[10px] bg-slate-50 border rounded p-0.5"
                                  >
                                    <option value="9">ધોરણ 9</option>
                                    <option value="10">ધોરણ 10</option>
                                    <option value="8">ધોરણ 8</option>
                                    <option value="7">ધોરણ 7</option>
                                    <option value="6">ધોરણ 6</option>
                                  </select>
                                </div>
                              </div>
                            )}

                            {cell.type === "other" && (
                              <input
                                type="text"
                                placeholder="દા.ત. બાલસભા"
                                value={cell.value}
                                onChange={(e) => updateCell(day, periodIdx, "value", e.target.value)}
                                className="w-full text-[10px] font-bold bg-slate-50 border border-slate-200 rounded px-1 py-0.5 text-center"
                              />
                            )}

                            {cell.type === "office" && (
                              <span className="text-[10px] font-bold text-slate-400">ઓફિસ કામગીરી</span>
                            )}

                            {cell.type === "free" && (
                              <span className="text-[10px] text-slate-300 italic">—</span>
                            )}
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Generate CTA */}
        <div className="flex justify-end pt-4 border-t border-slate-100">
          <button
            type="button"
            onClick={() => setShowConfigModal(true)}
            className="px-8 py-4 bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold rounded-2xl shadow-lg hover:shadow-indigo-500/10 transition-all flex items-center gap-2 cursor-pointer text-sm"
          >
            <Sparkles className="w-5 h-5 text-amber-300 animate-pulse shrink-0" />
            એકસાથે ૧-ક્લિકમાં આખા મહિના કે વર્ષનું આયોજન જનરેટ કરો 🚀
          </button>
        </div>
      </div>

      {/* Generation configuration modal popup */}
      {showConfigModal && (
        <div className="fixed inset-0 bg-slate-900/60 flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 max-w-2xl w-full p-6 space-y-6 max-h-[90vh] overflow-y-auto">
            
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2">
                <CalendarDays className="w-6 h-6 text-indigo-600 shrink-0" />
                <h3 className="text-lg font-extrabold text-indigo-950 font-display">૧-ક્લિક ઓટોમેટેડ આયોજન બોક્સ</h3>
              </div>
              <button
                type="button"
                disabled={generating}
                onClick={() => setShowConfigModal(false)}
                className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer disabled:opacity-30"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {generating ? (
              /* Generating status page */
              <div className="py-12 text-center space-y-6">
                <div className="w-20 h-20 bg-indigo-50 rounded-full flex items-center justify-center mx-auto relative animate-pulse">
                  <Sparkles className="w-10 h-10 text-indigo-600 animate-spin" />
                </div>
                
                <div className="space-y-2">
                  <h4 className="text-base font-bold text-slate-800">આયોજન પત્રક જનરેટ થઈ રહ્યું છે...</h4>
                  <p className="text-xs text-slate-500 font-semibold">{genMessage}</p>
                </div>

                <div className="max-w-md mx-auto">
                  <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                    <div 
                      className="bg-indigo-600 h-full rounded-full transition-all duration-300"
                      style={{ width: `${genProgress}%` }}
                    />
                  </div>
                  <span className="text-[11px] text-slate-400 font-extrabold mt-1.5 block">{genProgress}% પૂર્ણ</span>
                </div>
              </div>
            ) : (
              /* Setup Config interface */
              <div className="space-y-5">
                
                {/* Date Selection */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50 p-4 rounded-2xl border border-slate-150">
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">શરૂઆતની તારીખ (Start Date)</label>
                    <input
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-700 focus:border-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">અંતિમ તારીખ (End Date)</label>
                    <input
                      type="date"
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-700 focus:border-indigo-500"
                    />
                  </div>
                </div>

                {/* Leaves and Holidays selection */}
                <div className="space-y-2">
                  <div className="flex items-center gap-1 text-xs font-bold text-indigo-950 font-display">
                    <CalendarCheck className="w-4 h-4 text-indigo-600" />
                    <span>રજાઓ અને કેન્સલેશન ટીક માર્ક કરો:</span>
                  </div>
                  <p className="text-[10px] text-slate-400 font-semibold leading-relaxed">
                    * રવિવાર સિવાય તહેવાર રજા કે તમારી રજાઓ હોય તે દિવસો નીચેની યાદીમાંથી ટીક કરી લો. એ દિવસોમાં વિષય શિક્ષણનું આયોજન થશે નહિ પણ રજા પત્રક બનશે.
                  </p>

                  <div className="border border-slate-200 rounded-2xl max-h-48 overflow-y-auto p-3 bg-slate-50 divide-y divide-slate-150 text-xs">
                    {datesInRange.length === 0 ? (
                      <p className="text-center py-6 text-slate-400 font-bold">કૃપા કરીને સાચી તારીખો પસંદ કરો.</p>
                    ) : (
                      datesInRange.map(({ dateStr, dayName, isSunday }) => {
                        const formatted = dateStr.split("-").reverse().join("/");
                        const isHoliday = selectedHolidays.includes(dateStr);
                        const isLeave = selectedLeaves.includes(dateStr);

                        return (
                          <div key={dateStr} className={`py-2 px-1 flex items-center justify-between gap-4 ${isSunday ? "bg-slate-100/50" : ""}`}>
                            <div>
                              <span className="font-bold text-slate-800">{formatted}</span>
                              <span className="text-[10px] text-slate-500 ml-1.5">({dayName})</span>
                              {isSunday && <span className="bg-slate-200 text-slate-600 font-bold px-1.5 py-0.5 rounded text-[9px] ml-2">રવિવાર</span>}
                            </div>
                            
                            {!isSunday && (
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => toggleHoliday(dateStr)}
                                  className={`px-2 py-1 rounded-md text-[10px] font-bold border transition cursor-pointer ${
                                    isHoliday 
                                      ? "bg-amber-100 text-amber-800 border-amber-300" 
                                      : "bg-white text-slate-500 hover:bg-slate-100 border-slate-200"
                                  }`}
                                >
                                  {isHoliday ? "✓ જાહેર રજા" : "જાહેર રજા"}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => toggleLeave(dateStr)}
                                  className={`px-2 py-1 rounded-md text-[10px] font-bold border transition cursor-pointer ${
                                    isLeave 
                                      ? "bg-rose-100 text-rose-800 border-rose-300" 
                                      : "bg-white text-slate-500 hover:bg-slate-100 border-slate-200"
                                  }`}
                                >
                                  {isLeave ? "✓ શિક્ષક Leave" : "તમારી રજા (Leave)"}
                                </button>
                              </div>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>

                {/* Footer Control */}
                <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setShowConfigModal(false)}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition cursor-pointer"
                  >
                    રદ કરો
                  </button>
                  <button
                    type="button"
                    onClick={generateLessonPlans}
                    disabled={datesInRange.length === 0}
                    className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white text-xs font-extrabold rounded-xl shadow transition flex items-center gap-1.5 cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5 fill-current shrink-0" />
                    આયોજન જનરેટ કરવા દો! ⚡
                  </button>
                </div>

              </div>
            )}

          </div>
        </div>
      )}

    </div>
  );
};
