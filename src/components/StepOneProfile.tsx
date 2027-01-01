import React from "react";
import {
  School as SchoolIcon,
  User as UserIcon,
  Lock,
  Moon,
  Sun,
  RefreshCw,
  HelpCircle,
  QrCode,
  ShieldCheck,
  LogOut,
  Check,
} from "lucide-react";
import { motion } from "motion/react";
import { LessonPlanMeta } from "../types";
import { SUBJECT_PRICE_INR } from "../utils/accessControl";

interface StepOneProfileProps {
  meta: LessonPlanMeta;
  handleMetaChange: (field: keyof LessonPlanMeta, value: string) => void;
  subjectsList: string[];
  selectedTeacherSubjects: string[];
  toggleTeacherSubject: (subject: string) => void;
  isLocked?: boolean;
  lockedSubjects?: string[];
  onLockedSubjectClick?: (subject: string) => void;
  userEmail?: string | null;
  isDarkTheme?: boolean;
  onToggleTheme?: () => void;
  onCheckUpdate?: () => void;
  onOpenHelp?: () => void;
  onOpenPayment?: () => void;
  isAdmin?: boolean;
  onOpenAdmin?: () => void;
  onLogout?: () => void;
}

export const StepOneProfile: React.FC<StepOneProfileProps> = ({
  meta,
  handleMetaChange,
  subjectsList,
  selectedTeacherSubjects,
  toggleTeacherSubject,
  isLocked = false,
  lockedSubjects = [],
  onLockedSubjectClick,
  userEmail,
  isDarkTheme = false,
  onToggleTheme,
  onCheckUpdate,
  onOpenHelp,
  onOpenPayment,
  isAdmin = false,
  onOpenAdmin,
  onLogout,
}) => {
  const appVersion =
    typeof import.meta !== "undefined" && import.meta.env?.VITE_APP_VERSION
      ? import.meta.env.VITE_APP_VERSION
      : "1.0.0";

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="w-full max-w-4xl mx-auto space-y-4 no-print"
    >
      {/* Profile Card */}
      <div className="bg-white dark:bg-slate-900 p-4 sm:p-6 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-6">
        <div className="border-b border-slate-100 dark:border-slate-800 pb-3.5">
          <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-slate-100 font-display">
            પ્રોફાઇલ અને વિષયો
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-0.5">
            {userEmail ? `એકાઉન્ટ: ${userEmail}` : "તમારી શાળા અને શિક્ષકની માહિતી આપમેળે સેવ રહેશે."}
          </p>
        </div>

        {isLocked && (
          <div className="p-3.5 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-xl flex items-start gap-2.5 text-xs text-amber-900 dark:text-amber-200 font-semibold">
            <Lock className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <span>પ્રોફાઇલ વિગતો હાલ લોક કરેલી છે. ફેરફાર માટે એડમિનનો સંપર્ક કરો.</span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-slate-50 dark:bg-slate-800/60 p-3.5 rounded-xl border border-slate-200 dark:border-slate-700">
            <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">
              શાળાનું નામ
            </label>
            <div className="relative">
              <SchoolIcon className="absolute left-3 top-3 text-slate-400 w-4 h-4 pointer-events-none" />
              <input
                type="text"
                value={meta.schoolName}
                disabled={isLocked}
                onChange={(e) => handleMetaChange("schoolName", e.target.value)}
                placeholder="શાળાનું નામ અહીં લખો..."
                className="w-full min-h-[44px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl pl-9 pr-3 text-sm font-semibold text-slate-900 dark:text-slate-100 outline-none focus:border-indigo-500 disabled:opacity-60"
              />
            </div>
          </div>

          <div className="bg-slate-50 dark:bg-slate-800/60 p-3.5 rounded-xl border border-slate-200 dark:border-slate-700">
            <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">
              શિક્ષકનું નામ
            </label>
            <div className="relative">
              <UserIcon className="absolute left-3 top-3 text-slate-400 w-4 h-4 pointer-events-none" />
              <input
                type="text"
                value={meta.teacherName}
                disabled={isLocked}
                onChange={(e) => handleMetaChange("teacherName", e.target.value)}
                placeholder="તમારું આખું નામ અહીં લખો..."
                className="w-full min-h-[44px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl pl-9 pr-3 text-sm font-semibold text-slate-900 dark:text-slate-100 outline-none focus:border-indigo-500 disabled:opacity-60"
              />
            </div>
          </div>
        </div>

        {/* Subjects Selection */}
        <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-xl border border-slate-200 dark:border-slate-700">
          <p className="text-xs font-bold text-slate-800 dark:text-slate-200 mb-3">
            તમે ભણાવતા વિષયો પસંદ કરો (ટાઇમ-ટેબલ અને આયોજનમાં આ વિષયો બતાવાશે):
          </p>
          <div className="flex flex-wrap gap-2">
            {subjectsList
              .filter((subj) => subj !== "અન્ય")
              .map((subj) => {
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
                    className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition flex items-center gap-2 cursor-pointer border ${
                      isSubjLocked
                        ? "bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 border-dashed border-amber-300 dark:border-amber-700"
                        : isSelected
                        ? "bg-indigo-600 text-white border-indigo-600"
                        : "bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-indigo-300"
                    } ${isLocked && !isSubjLocked ? "opacity-80 cursor-not-allowed" : ""}`}
                  >
                    {isSubjLocked ? (
                      <Lock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                    ) : isSelected ? (
                      <Check className="w-3.5 h-3.5 text-white shrink-0" />
                    ) : null}
                    <span>{subj}</span>
                    {isSubjLocked && (
                      <span className="text-[11px] font-extrabold text-amber-700 dark:text-amber-300 tabular-nums">
                        ₹{SUBJECT_PRICE_INR}
                      </span>
                    )}
                  </button>
                );
              })}
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-3">
            નોંધ: &quot;અન્ય&quot; વહીવટી કે પ્રવૃત્તિ તાસનો વિકલ્પ હંમેશા ઉપલબ્ધ રહેશે.
          </p>
        </div>
      </div>

      {/* App Settings & Actions Card */}
      <div className="bg-white dark:bg-slate-900 p-4 sm:p-5 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-2.5">
        <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-100 pb-2 border-b border-slate-100 dark:border-slate-800">
          એપ સેટિંગ્સ અને સહાય
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {onToggleTheme && (
            <button
              type="button"
              onClick={onToggleTheme}
              className="min-h-[48px] px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-between text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100 cursor-pointer transition"
            >
              <span className="flex items-center gap-2.5">
                {isDarkTheme ? (
                  <Sun className="w-4 h-4 text-amber-400 shrink-0" />
                ) : (
                  <Moon className="w-4 h-4 text-indigo-600 shrink-0" />
                )}
                થીમ: {isDarkTheme ? "ડાર્ક મોડ" : "લાઇટ મોડ"}
              </span>
              <span className="text-xs text-indigo-600 dark:text-indigo-400 font-semibold">
                બદલો
              </span>
            </button>
          )}

          {onCheckUpdate && (
            <button
              type="button"
              onClick={onCheckUpdate}
              className="min-h-[48px] px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-between text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100 cursor-pointer transition"
            >
              <span className="flex items-center gap-2.5">
                <RefreshCw className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                અપડેટ તપાસો
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                v{appVersion}
              </span>
            </button>
          )}

          {onOpenHelp && (
            <button
              type="button"
              onClick={onOpenHelp}
              className="min-h-[48px] px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2.5 text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100 cursor-pointer transition"
            >
              <HelpCircle className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
              વાપરવાની સરળ રીત (મદદ)
            </button>
          )}

          {!isAdmin && lockedSubjects.length > 0 && onOpenPayment && (
            <button
              type="button"
              onClick={onOpenPayment}
              className="min-h-[48px] px-4 py-2.5 rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 dark:hover:bg-amber-900/50 flex items-center gap-2.5 text-xs sm:text-sm font-extrabold text-amber-900 dark:text-amber-200 cursor-pointer transition"
            >
              <QrCode className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
              નવો વિષય અનલોક કરો (₹{SUBJECT_PRICE_INR})
            </button>
          )}

          {isAdmin && onOpenAdmin && (
            <button
              type="button"
              onClick={onOpenAdmin}
              className="min-h-[48px] px-4 py-2.5 rounded-xl border border-indigo-200 dark:border-indigo-700 bg-indigo-50 dark:bg-indigo-950/50 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 flex items-center gap-2.5 text-xs sm:text-sm font-extrabold text-indigo-900 dark:text-indigo-200 cursor-pointer transition"
            >
              <ShieldCheck className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
              એડમિન પેનલ ખોલો
            </button>
          )}

          {onLogout && (
            <button
              type="button"
              onClick={onLogout}
              className="min-h-[48px] px-4 py-2.5 rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-900/50 flex items-center gap-2.5 text-xs sm:text-sm font-bold text-rose-700 dark:text-rose-300 cursor-pointer transition"
            >
              <LogOut className="w-4 h-4 shrink-0" />
              એકાઉન્ટમાંથી લોગઆઉટ કરો
            </button>
          )}
        </div>
      </div>
    </motion.div>
  );
};
