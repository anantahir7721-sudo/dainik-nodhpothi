import React from "react";
import { 
  School as SchoolIcon, 
  User as UserIcon, 
  ArrowRight,
  Lock,
  AlertTriangle
} from "lucide-react";
import { motion } from "motion/react";
import { LessonPlanMeta } from "../types";

interface StepOneProfileProps {
  meta: LessonPlanMeta;
  handleMetaChange: (field: keyof LessonPlanMeta, value: string) => void;
  subjectsList: string[];
  selectedTeacherSubjects: string[];
  toggleTeacherSubject: (subject: string) => void;
  setActiveStep: (step: number) => void;
  isLocked?: boolean;
  lockedSubjects?: string[];
  onLockedSubjectClick?: (subject: string) => void;
}

export const StepOneProfile: React.FC<StepOneProfileProps> = ({
  meta,
  handleMetaChange,
  subjectsList,
  selectedTeacherSubjects,
  toggleTeacherSubject,
  setActiveStep,
  isLocked = false,
  lockedSubjects = [],
  onLockedSubjectClick,
}) => {
  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="w-full max-w-4xl mx-auto bg-white p-6 md:p-8 rounded-2xl shadow-md border border-slate-200 no-print"
    >
      {/* Header */}
      <div className="border-b border-indigo-50 pb-4 mb-6">
        <h2 className="text-xl font-extrabold text-indigo-950 flex items-center gap-2 font-display">
          <span className="w-1.5 h-6 bg-indigo-600 rounded-full inline-block"></span>
          ૧. તમારી અને શાળાની માહિતી
        </h2>
        <p className="text-xs sm:text-sm text-slate-600 mt-1.5 leading-relaxed">
          ફક્ત એક વાર શાળાનું નામ, તમારું નામ અને તમે ભણાવતા વિષયો પસંદ કરો — આ બધું આપમેળે સેવ રહેશે.
        </p>
      </div>

      {/* Lock Status Banner */}
      {isLocked && (
        <div className="mb-6 p-4 bg-amber-50 border border-amber-200 rounded-2xl flex items-start gap-3 text-xs text-amber-900 font-bold leading-relaxed">
          <Lock className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <span className="font-extrabold block text-[13px] mb-0.5">🔒 પ્રોફાઇલ વિગતો લોક કરેલી છે</span>
            શિક્ષકની સુરક્ષા અને લાઇસન્સ પોલિસી મુજબ રજીસ્ટ્રેશન સમયની મૂળભૂત વિગતો અથવા પસંદ કરેલ વિષયો આપમેળે બદલી શકાશે નહીં. કોઈ ફેરફાર માટે એડમિનની મંજૂરી મેળવવી અનિવાર્ય છે.
          </div>
        </div>
      )}

      {/* Content elements: School name and Teacher name */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        <div className="bg-slate-50 p-4 rounded-2xl border border-slate-150">
          <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">શાળાનું નામ</label>
          <div className="relative">
            <SchoolIcon className="absolute left-3.5 top-3 text-slate-400 w-4.5 h-4.5" />
            <input
              type="text"
              value={meta.schoolName}
              disabled={isLocked}
              onChange={(e) => handleMetaChange("schoolName", e.target.value)}
              placeholder="શાળાનું નામ અહીં લખો..."
              className={`w-full bg-white border border-slate-200 rounded-xl pl-10 pr-4 py-2.5 text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 font-medium transition ${
                isLocked ? "bg-slate-100 text-slate-500 cursor-not-allowed" : ""
              }`}
            />
          </div>
        </div>

        <div className="bg-slate-50 p-4 rounded-2xl border border-slate-150">
          <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">શિક્ષકનું નામ</label>
          <div className="relative">
            <UserIcon className="absolute left-3.5 top-3 text-slate-400 w-4.5 h-4.5" />
            <input
              type="text"
              value={meta.teacherName}
              disabled={isLocked}
              onChange={(e) => handleMetaChange("teacherName", e.target.value)}
              placeholder="તમારું આખું નામ અહીં લખો..."
              className={`w-full bg-white border border-slate-200 rounded-xl pl-10 pr-4 py-2.5 text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 font-medium transition ${
                isLocked ? "bg-slate-100 text-slate-500 cursor-not-allowed" : ""
              }`}
            />
          </div>
        </div>
      </div>

      {/* Subjects Selection */}
      <div className="bg-gradient-to-r from-indigo-50/70 to-blue-50/70 p-5 rounded-2xl border border-indigo-100 mb-8 shadow-sm">
        <label className="block text-xs font-bold text-indigo-950 uppercase tracking-wider mb-3 flex items-center gap-2 font-display">
          <span className="w-2.5 h-2.5 bg-indigo-600 rounded-full inline-block animate-pulse"></span>
          તમે લેતા વિષયો સિલેક્ટ કરો (કોષ્ટક આયોજનમાં ફક્ત આ વિષયો જોવા મળશે):
        </label>
        <div className="flex flex-wrap gap-2.5">
          {subjectsList.filter(subj => subj !== "અન્ય").map((subj) => {
            const isSelected = selectedTeacherSubjects.includes(subj);
            const isSubjLocked = lockedSubjects.includes(subj);
            return (
              <button
                key={subj}
                type="button"
                disabled={isLocked && !isSubjLocked}
                onClick={() => {
                  if (isSubjLocked) {
                    if (onLockedSubjectClick) onLockedSubjectClick(subj);
                    return;
                  }
                  toggleTeacherSubject(subj);
                }}
                className={`px-4 py-2.5 rounded-xl text-xs md:text-sm font-bold transition-all flex items-center gap-2 select-none cursor-pointer ${
                  isSubjLocked
                    ? "bg-amber-50 text-amber-900 border border-dashed border-amber-300 hover:bg-amber-100"
                    : isSelected
                    ? "bg-indigo-600 text-white shadow-md ring-2 ring-indigo-200"
                    : "bg-white text-slate-600 hover:bg-slate-100 border border-slate-200"
                } ${isLocked && !isSubjLocked ? "opacity-90 cursor-not-allowed" : ""}`}
                title={isSubjLocked ? "આ વિષય અનલોક કરવા ₹99 પેમેન્ટ કરો" : undefined}
              >
                {isSubjLocked ? (
                  <Lock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                ) : (
                  <span className={`w-2 h-2 rounded-full ${isSelected ? "bg-white" : "bg-slate-300"}`} />
                )}
                <span>{subj}</span>
                {isSubjLocked && (
                  <span className="text-[10px] font-black text-amber-700 bg-amber-200/70 px-1.5 py-0.5 rounded-md">
                    ₹99
                  </span>
                )}
              </button>
            );
          })}
        </div>
        <p className="text-[11px] text-slate-500 mt-3 font-semibold text-right">
          નોંધ: આ સિવાય "અન્ય" વહીવટી કે ઇતર પ્રવૃત્તિ તાસનો વિકલ્પ હંમેશા કોષ્ટકમાં ઉપલબ્ધ રહેશે.
        </p>
      </div>

      {/* Forward navigation CTA */}
      <div className="flex justify-end pt-4 border-t border-slate-150">
        <button
          type="button"
          onClick={() => setActiveStep(2)}
          className="w-full sm:w-auto px-8 py-4 bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold rounded-xl shadow-lg transition duration-200 flex items-center justify-center gap-2 text-sm md:text-base cursor-pointer"
        >
          બીજા સ્ટેપ (કોષ્ટક આયોજન) પર જાઓ
          <ArrowRight className="w-5 h-5 shrink-0" />
        </button>
      </div>
    </motion.div>
  );
};
