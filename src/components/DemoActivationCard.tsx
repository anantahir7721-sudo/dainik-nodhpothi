import React, { useState } from 'react';
import { Sparkles, CheckCircle2, QrCode, LogOut, Loader2, ShieldAlert } from 'lucide-react';
import { motion } from 'motion/react';
import { PURCHASABLE_SUBJECTS, DEMO_DAYS, SUBJECT_PRICE_INR } from '../utils/accessControl';

interface DemoActivationCardProps {
  userName: string;
  userEmail: string;
  onActivateDemo: (subject: string) => Promise<void>;
  onOpenPayment: () => void;
  onLogout: () => void;
}

export const DemoActivationCard: React.FC<DemoActivationCardProps> = ({
  userName,
  userEmail,
  onActivateDemo,
  onOpenPayment,
  onLogout,
}) => {
  const [selectedSubject, setSelectedSubject] = useState<string>(PURCHASABLE_SUBJECTS[0] || 'ગણિત');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleStart = async () => {
    if (!selectedSubject) return;
    setErrorMsg(null);
    setSubmitting(true);
    try {
      await onActivateDemo(selectedSubject);
    } catch (err) {
      setErrorMsg('ડેમો શરૂ કરવામાં સમસ્યા આવી. કૃપા કરીને ફરી પ્રયત્ન કરો.');
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-indigo-50/40 to-amber-50/30 flex items-center justify-center p-4 font-sans">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-2xl bg-white rounded-3xl shadow-xl border border-indigo-100 overflow-hidden"
      >
        <div className="bg-gradient-to-r from-indigo-900 to-blue-800 text-white p-6 flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-2xl bg-amber-400/20 border border-amber-300/40 flex items-center justify-center shrink-0">
              <Sparkles className="w-6 h-6 text-amber-300" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-extrabold font-display">
                તમારો ફ્રી ડેમો શરૂ કરો!
              </h2>
              <p className="text-xs text-indigo-100 mt-0.5">
                સ્વાગત છે, <strong>{userName || userEmail}</strong>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onLogout}
            className="text-xs font-bold text-indigo-200 hover:text-white flex items-center gap-1 shrink-0 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            લોગઆઉટ
          </button>
        </div>

        <div className="p-6 space-y-5">
          <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-950 text-xs sm:text-sm flex items-start gap-2.5">
            <ShieldAlert className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              <strong>મહત્વની નોંધ:</strong> તમને ફક્ત <strong>એક જ વાર</strong> કોઈ પણ{' '}
              <strong>૧ વિષય</strong> માટે <strong>{DEMO_DAYS} દિવસ (૧ અઠવાડિયું)</strong>{' '}
              ફ્રી ડેમો મળશે. ડેમો પૂરો થયા પછી ₹{SUBJECT_PRICE_INR}/વિષય પેમેન્ટ કરીને ચાલુ રાખી શકાશે.
            </p>
          </div>

          <div>
            <label className="block text-xs sm:text-sm font-extrabold text-slate-800 mb-3">
              ડેમો માટે ૧ વિષય પસંદ કરો:
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {PURCHASABLE_SUBJECTS.map((subj) => {
                const isActive = selectedSubject === subj;
                return (
                  <button
                    key={subj}
                    type="button"
                    onClick={() => setSelectedSubject(subj)}
                    className={`p-3 rounded-2xl border-2 text-xs sm:text-sm font-extrabold transition flex items-center justify-between gap-2 cursor-pointer ${
                      isActive
                        ? 'bg-indigo-600 text-white border-indigo-600 shadow-md'
                        : 'bg-slate-50 text-slate-800 border-slate-200 hover:border-indigo-300'
                    }`}
                  >
                    <span className="truncate">{subj}</span>
                    {isActive && <CheckCircle2 className="w-4 h-4 shrink-0 text-amber-300" />}
                  </button>
                );
              })}
            </div>
          </div>

          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold">
              {errorMsg}
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <button
              type="button"
              disabled={submitting || !selectedSubject}
              onClick={handleStart}
              className="flex-1 py-3.5 px-5 rounded-2xl bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 text-white font-extrabold text-sm shadow-lg flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {submitting ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <Sparkles className="w-5 h-5 text-amber-300" />
              )}
              <span>
                {submitting
                  ? 'ડેમો શરૂ થઈ રહ્યો છે...'
                  : `${selectedSubject} નો ૧-અઠવાડિયાનો ડેમો શરૂ કરો`}
              </span>
            </button>

            <button
              type="button"
              onClick={onOpenPayment}
              className="py-3.5 px-5 rounded-2xl bg-amber-100 hover:bg-amber-200 text-amber-950 font-extrabold text-sm border border-amber-300 flex items-center justify-center gap-2 cursor-pointer"
            >
              <QrCode className="w-4 h-4" />
              સીધું ₹{SUBJECT_PRICE_INR}/વિષય ખરીદો
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
