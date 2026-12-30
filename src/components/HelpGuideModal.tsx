import React from "react";
import {
  HelpCircle,
  X,
  UserCheck,
  Table2,
  GraduationCap,
  CalendarRange,
  Printer,
  CheckCircle2,
} from "lucide-react";

interface HelpGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const HelpGuideModal: React.FC<HelpGuideModalProps> = ({
  isOpen,
  onClose,
}) => {
  if (!isOpen) return null;

  const steps = [
    {
      icon: UserCheck,
      color: "bg-indigo-100 text-indigo-700",
      title: "૧. તમારી માહિતી ભરો",
      desc: "પ્રથમ પેજ પર શાળાનું નામ, તમારું નામ અને તમે ભણાવતા વિષયો પસંદ કરો. આ વિગતો આપમેળે સેવ રહેશે.",
    },
    {
      icon: Table2,
      color: "bg-blue-100 text-blue-700",
      title: "૨. આજનું ૮ તાસનું આયોજન બનાવો",
      desc: "બીજા પેજ પર તારીખ પસંદ કરો. દરેક તાસમાં ધોરણ → વિષય → પાઠ → મુદ્દો પસંદ કરશો એટલે અધ્યયન નિષ્પત્તિ, સાધન અને ગૃહકાર્ય આપમેળે ભરાઈ જશે! ગૃહકાર્યમાં લખી પણ શકો અને યાદીમાંથી પસંદ પણ કરી શકો.",
    },
    {
      icon: GraduationCap,
      color: "bg-amber-100 text-amber-800",
      title: "૩. તાલીમ (Training) હોય તો શું કરવું?",
      desc: "જો કોઈ દિવસે તમે તાલીમમાં હોવ, તો 'તાલીમ (Training) — આગળ ખસેડો' બટન દબાવી તાલીમનું નામ લખો. એ દિવસ 'તાલીમ' તરીકે નોંધાઈ જશે અને એ દિવસનું આયોજન આપમેળે આગળના શાળાના દિવસે ખસી જશે!",
    },
    {
      icon: CalendarRange,
      color: "bg-emerald-100 text-emerald-700",
      title: "૪. આખા મહિનાનું આયોજન ૧ ક્લિકમાં",
      desc: "ઉપર 'માસવાર આયોજન' બટન દબાવો. રવિવાર, જાહેર રજાઓ અને તમારી રજા/તાલીમ આપમેળે ગણાશે અને કોર્સ સમયસર પૂરો થાય તે માટે બાકીના ટોપિક્સ આપમેળે ગોઠવાઈ જશે.",
    },
    {
      icon: Printer,
      color: "bg-purple-100 text-purple-700",
      title: "૫. જુઓ, PDF સેવ કરો અથવા પ્રિન્ટ કરો",
      desc: "ત્રીજા પેજ પરથી આયોજનનું A4 પ્રિવ્યુ જુઓ, PDF ડાઉનલોડ કરો, ડાયરેક્ટ પ્રિન્ટ કરો અથવા તારીખથી તારીખ સુધીની સંયુક્ત PDF મેળવો.",
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 no-print"
      onClick={onClose}
    >
      <div
        className="bg-white w-full max-w-xl max-h-[92vh] rounded-3xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden text-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-gradient-to-r from-indigo-900 to-blue-800 text-white p-4 sm:p-5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <HelpCircle className="w-6 h-6 text-amber-300 shrink-0" />
            <div>
              <h2 className="text-base sm:text-lg font-extrabold font-display">
                એપ વાપરવાની સરળ માર્ગદર્શિકા
              </h2>
              <p className="text-[11px] text-indigo-100">
                ફક્ત ૫ સરળ પગલામાં સંપૂર્ણ પાઠ આયોજન
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="બંધ કરો"
            className="p-1.5 rounded-xl hover:bg-white/15 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-3 overflow-y-auto">
          {steps.map((s) => {
            const Icon = s.icon;
            return (
              <div
                key={s.title}
                className="flex items-start gap-3 p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80"
              >
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${s.color}`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900">
                    {s.title}
                  </h3>
                  <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                    {s.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        <div className="p-4 border-t border-slate-200 bg-slate-50 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold rounded-xl text-sm shadow transition flex items-center gap-2 cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4" />
            સમજાઈ ગયું, શરૂ કરો!
          </button>
        </div>
      </div>
    </div>
  );
};
