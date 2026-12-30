import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  QrCode,
  Copy,
  Check,
  Upload,
  CheckCircle2,
  Clock,
  AlertCircle,
  Loader2,
  ExternalLink,
  Trash2,
  History,
  Lock,
} from 'lucide-react';
import { motion } from 'motion/react';
import QRCode from 'qrcode';
import {
  addDoc,
  collection,
  getDocs,
  limit,
  query,
  serverTimestamp,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  PURCHASABLE_SUBJECTS,
  SUBJECT_PRICE_INR,
  UPI_ID,
  PaymentRequestDoc,
  buildUpiPaymentUri,
  compressScreenshotToDataUrl,
  formatTimestampGujarati,
} from '../utils/accessControl';

interface PaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  userId: string;
  userEmail: string;
  userName: string;
  schoolName: string;
  unlockedSubjects: string[];
  demoExpiredMessage?: string | null;
  blockingMode?: boolean;
  onSubmitted?: () => void;
  onLogout?: () => void;
}

export const PaymentModal: React.FC<PaymentModalProps> = ({
  isOpen,
  onClose,
  userId,
  userEmail,
  userName,
  schoolName,
  unlockedSubjects,
  demoExpiredMessage,
  blockingMode = false,
  onSubmitted,
  onLogout,
}) => {
  const [activeTab, setActiveTab] = useState<'pay' | 'history'>('pay');
  const availableToBuy = useMemo(
    () => PURCHASABLE_SUBJECTS.filter((s) => !unlockedSubjects.includes(s)),
    [unlockedSubjects]
  );

  const [selectedSubjects, setSelectedSubjects] = useState<string[]>(() =>
    availableToBuy.length > 0 ? [availableToBuy[0]] : []
  );
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [upiRef, setUpiRef] = useState('');
  const [screenshotDataUrl, setScreenshotDataUrl] = useState<string>('');
  const [screenshotSizeKb, setScreenshotSizeKb] = useState<number>(0);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

  const [historyList, setHistoryList] = useState<PaymentRequestDoc[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  // Sync default selection when availableToBuy updates
  useEffect(() => {
    setSelectedSubjects((prev) => {
      const valid = prev.filter((s) => availableToBuy.includes(s));
      if (valid.length > 0) return valid;
      return availableToBuy.length > 0 ? [availableToBuy[0]] : [];
    });
  }, [availableToBuy]);

  const totalAmount = selectedSubjects.length * SUBJECT_PRICE_INR;
  const upiUri = useMemo(
    () => buildUpiPaymentUri(selectedSubjects, userEmail),
    [selectedSubjects, userEmail]
  );

  // Generate real scannable UPI QR Code whenever amount/selection changes
  useEffect(() => {
    if (!isOpen || selectedSubjects.length === 0) {
      setQrDataUrl('');
      return;
    }
    let cancelled = false;
    QRCode.toDataURL(upiUri, {
      width: 260,
      margin: 2,
      color: { dark: '#1e1b4b', light: '#ffffff' },
      errorCorrectionLevel: 'M',
    })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch((err) => {
        console.error('QR generation error:', err);
      });
    return () => {
      cancelled = true;
    };
  }, [isOpen, upiUri, selectedSubjects.length]);

  const fetchMyRequests = async () => {
    if (!userId) return;
    setLoadingHistory(true);
    try {
      const q = query(
        collection(db, 'paymentRequests'),
        where('userId', '==', userId),
        limit(30)
      );
      const snap = await getDocs(q);
      const rows: PaymentRequestDoc[] = snap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<PaymentRequestDoc, 'id'>) }))
        .sort((a, b) => {
          const ta = a.createdAt?.toMillis?.() || 0;
          const tb = b.createdAt?.toMillis?.() || 0;
          return tb - ta;
        });
      setHistoryList(rows);
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'paymentRequests');
    } finally {
      setLoadingHistory(false);
    }
  };

  useEffect(() => {
    if (isOpen && userId) {
      fetchMyRequests().catch((err) => {
        console.error(err);
      });
    }
  }, [isOpen, userId]);

  if (!isOpen) return null;

  const toggleSubject = (subj: string) => {
    setSelectedSubjects((prev) =>
      prev.includes(subj) ? prev.filter((s) => s !== subj) : [...prev, subj]
    );
  };

  const handleCopyUpi = async () => {
    try {
      await navigator.clipboard.writeText(UPI_ID);
      setCopiedUpi(true);
      setTimeout(() => setCopiedUpi(false), 2000);
    } catch {
      setFeedback({ type: 'error', msg: `UPI ID કોપી કરો: ${UPI_ID}` });
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFeedback(null);
    setUploadingImage(true);
    try {
      const compressed = await compressScreenshotToDataUrl(file);
      setScreenshotDataUrl(compressed);
      setScreenshotSizeKb(Math.round((compressed.length * 0.75) / 1024));
    } catch (err) {
      setFeedback({
        type: 'error',
        msg: err instanceof Error ? err.message : 'સ્ક્રીનશોટ અપલોડ કરવામાં ભૂલ આવી.',
      });
    } finally {
      setUploadingImage(false);
      e.target.value = '';
    }
  };

  const handleSubmit = async () => {
    setFeedback(null);
    if (selectedSubjects.length === 0) {
      setFeedback({ type: 'error', msg: 'કૃપા કરીને ઓછામાં ઓછો ૧ વિષય પસંદ કરો.' });
      return;
    }
    if (!screenshotDataUrl) {
      setFeedback({ type: 'error', msg: 'કૃપા કરીને પેમેન્ટનો સ્ક્રીનશોટ અપલોડ કરો.' });
      return;
    }

    setSubmitting(true);
    try {
      await addDoc(collection(db, 'paymentRequests'), {
        userId,
        userEmail,
        userName: (userName || userEmail.split('@')[0]).slice(0, 120),
        schoolName: (schoolName || '').slice(0, 160),
        subjects: selectedSubjects,
        amount: totalAmount,
        upiId: UPI_ID,
        upiRef: upiRef.trim().slice(0, 60),
        screenshotDataUrl,
        status: 'pending',
        adminNote: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      setFeedback({
        type: 'success',
        msg: 'તમારી પેમેન્ટ વિનંતી અને સ્ક્રીનશોટ એડમિનને સફળતાપૂર્વક મોકલાઈ ગયા છે! ચકાસણી બાદ વિષય તરત અનલોક થશે.',
      });
      setScreenshotDataUrl('');
      setScreenshotSizeKb(0);
      setUpiRef('');
      await fetchMyRequests();
      setActiveTab('history');
      if (onSubmitted) onSubmitted();
    } catch (err) {
      console.error(err);
      setFeedback({
        type: 'error',
        msg: 'પેમેન્ટ વિનંતી મોકલવામાં સમસ્યા આવી. કૃપા કરીને ફરી પ્રયત્ન કરો.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const content = (
    <motion.div
      initial={{ opacity: 0, scale: 0.97 }}
      animate={{ opacity: 1, scale: 1 }}
      className="w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-indigo-100 overflow-hidden max-h-[92vh] flex flex-col"
    >
      {/* Header */}
      <div className="bg-gradient-to-r from-indigo-950 via-indigo-900 to-blue-800 text-white p-5 flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-400/20 border border-amber-300/40 flex items-center justify-center shrink-0">
            <QrCode className="w-5 h-5 text-amber-300" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-extrabold font-display">
              વિષય અનલોક કરો (₹{SUBJECT_PRICE_INR} / વિષય)
            </h2>
            <p className="text-[11px] sm:text-xs text-indigo-200">
              UPI QR સ્કેન કરી પેમેન્ટ સ્ક્રીનશોટ અપલોડ કરો
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {blockingMode && onLogout && (
            <button
              type="button"
              onClick={onLogout}
              className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold cursor-pointer"
            >
              લોગઆઉટ
            </button>
          )}
          {!blockingMode && (
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20 cursor-pointer"
              aria-label="બંધ કરો"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="grid grid-cols-2 gap-1.5 p-2 bg-slate-100 border-b border-slate-200 shrink-0">
        <button
          type="button"
          onClick={() => setActiveTab('pay')}
          className={`py-2 px-3 rounded-xl text-xs sm:text-sm font-extrabold flex items-center justify-center gap-1.5 cursor-pointer ${
            activeTab === 'pay' ? 'bg-white text-indigo-900 shadow-sm' : 'text-slate-600'
          }`}
        >
          <QrCode className="w-4 h-4" />
          નવું પેમેન્ટ કરો
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('history')}
          className={`py-2 px-3 rounded-xl text-xs sm:text-sm font-extrabold flex items-center justify-center gap-1.5 cursor-pointer ${
            activeTab === 'history' ? 'bg-white text-indigo-900 shadow-sm' : 'text-slate-600'
          }`}
        >
          <History className="w-4 h-4" />
          મારી વિનંતીઓ ({historyList.length})
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="p-5 overflow-y-auto space-y-5 text-slate-800">
        {demoExpiredMessage && (
          <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-950 text-xs sm:text-sm flex items-start gap-2.5 font-semibold">
            <Lock className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <span>{demoExpiredMessage}</span>
          </div>
        )}

        {feedback && (
          <div
            className={`p-3.5 rounded-2xl border text-xs sm:text-sm font-bold flex items-start gap-2 ${
              feedback.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-rose-50 border-rose-200 text-rose-800'
            }`}
          >
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            )}
            <span>{feedback.msg}</span>
          </div>
        )}

        {activeTab === 'pay' ? (
          availableToBuy.length === 0 ? (
            <div className="p-8 text-center space-y-2">
              <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto" />
              <h3 className="text-base font-extrabold text-slate-900">
                તમારા બધા વિષયો અનલોક છે!
              </h3>
              <p className="text-xs text-slate-600">
                તમે કોઈ પણ વિષયનું દૈનિક કે માસવાર આયોજન બનાવી શકો છો.
              </p>
            </div>
          ) : (
            <>
              {/* Step 1: Select subjects */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs sm:text-sm font-extrabold text-indigo-950">
                    ૧. અનલોક કરવા માટે વિષયો પસંદ કરો:
                  </span>
                  <span className="px-3 py-1 rounded-full bg-indigo-100 text-indigo-900 text-xs font-black">
                    કુલ: ₹{totalAmount} ({selectedSubjects.length} × ₹{SUBJECT_PRICE_INR})
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {availableToBuy.map((subj) => {
                    const checked = selectedSubjects.includes(subj);
                    return (
                      <button
                        key={subj}
                        type="button"
                        onClick={() => toggleSubject(subj)}
                        className={`p-2.5 rounded-xl border-2 text-xs font-extrabold flex items-center justify-between gap-1.5 transition cursor-pointer ${
                          checked
                            ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                            : 'bg-slate-50 text-slate-800 border-slate-200 hover:border-indigo-300'
                        }`}
                      >
                        <span className="truncate">{subj}</span>
                        <span className="text-[10px] opacity-90 shrink-0">₹{SUBJECT_PRICE_INR}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Step 2: Real Scannable UPI QR */}
              {selectedSubjects.length > 0 && (
                <div className="p-4 rounded-2xl bg-gradient-to-br from-indigo-50 to-slate-50 border border-indigo-200 grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                  <div className="flex flex-col items-center justify-center bg-white p-3 rounded-2xl border border-indigo-100 shadow-sm">
                    {qrDataUrl ? (
                      <img
                        src={qrDataUrl}
                        alt={`UPI QR Code ₹${totalAmount}`}
                        className="w-48 h-48 object-contain"
                      />
                    ) : (
                      <div className="w-48 h-48 flex items-center justify-center text-slate-400">
                        <Loader2 className="w-8 h-8 animate-spin" />
                      </div>
                    )}
                    <span className="mt-1 text-xs font-black text-indigo-950">
                      સ્કેન કરો &amp; ₹{totalAmount} ચૂકવો
                    </span>
                  </div>

                  <div className="space-y-3 text-xs">
                    <div>
                      <span className="text-[11px] font-bold text-slate-500 block mb-1">
                        ૨. GPay / PhonePe / Paytm થી UPI પર ચૂકવો:
                      </span>
                      <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-xl p-2">
                        <code className="text-[11px] font-bold text-indigo-900 break-all flex-1">
                          {UPI_ID}
                        </code>
                        <button
                          type="button"
                          onClick={handleCopyUpi}
                          className="px-2.5 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-800 font-bold flex items-center gap-1 shrink-0 cursor-pointer"
                        >
                          {copiedUpi ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                              કોપી થયું
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              કોપી
                            </>
                          )}
                        </button>
                      </div>
                    </div>

                    <a
                      href={upiUri}
                      className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold flex items-center justify-center gap-2 shadow-sm transition"
                    >
                      <ExternalLink className="w-4 h-4" />
                      UPI એપમાં ₹{totalAmount} ચૂકવો
                    </a>

                    <p className="text-[11px] text-slate-600 leading-relaxed">
                      પેમેન્ટ સફળ થયા પછી તેનો <strong>સ્ક્રીનશોટ</strong> પાડો અને નીચે અપલોડ કરો.
                    </p>
                  </div>
                </div>
              )}

              {/* Step 3: Screenshot Upload & Submit */}
              <div className="space-y-3">
                <label className="block text-xs sm:text-sm font-extrabold text-indigo-950">
                  ૩. પેમેન્ટનો સ્ક્રીનશોટ અપલોડ કરો (જરૂરી):
                </label>

                {screenshotDataUrl ? (
                  <div className="flex items-center gap-3 p-3 rounded-2xl bg-emerald-50 border border-emerald-200">
                    <img
                      src={screenshotDataUrl}
                      alt="Uploaded payment screenshot"
                      className="w-20 h-20 object-cover rounded-xl border border-emerald-300 bg-white shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-extrabold text-emerald-900">
                        સ્ક્રીનશોટ તૈયાર છે ✅
                      </p>
                      <p className="text-[11px] text-emerald-700 mt-0.5">
                        સાઈઝ: ~{screenshotSizeKb} KB (સુરક્ષિત કમ્પ્રેસ્ડ)
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setScreenshotDataUrl('');
                        setScreenshotSizeKb(0);
                      }}
                      className="p-2 rounded-xl bg-white hover:bg-rose-50 text-rose-600 border border-rose-200 cursor-pointer"
                      aria-label="સ્ક્રીનશોટ હટાવો"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <label className="w-full py-5 px-4 rounded-2xl border-2 border-dashed border-indigo-300 hover:border-indigo-500 bg-indigo-50/40 hover:bg-indigo-50 flex flex-col items-center justify-center gap-2 cursor-pointer transition text-center">
                    {uploadingImage ? (
                      <Loader2 className="w-7 h-7 text-indigo-600 animate-spin" />
                    ) : (
                      <Upload className="w-7 h-7 text-indigo-600" />
                    )}
                    <span className="text-xs sm:text-sm font-extrabold text-indigo-900">
                      {uploadingImage
                        ? 'સ્ક્રીનશોટ તૈયાર થઈ રહ્યો છે...'
                        : 'અહીં ક્લિક કરી પેમેન્ટ સ્ક્રીનશોટ પસંદ કરો'}
                    </span>
                    <span className="text-[11px] text-slate-500">
                      JPG, PNG અથવા WebP ઈમેજ (ઓટો કમ્પ્રેસ થશે)
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                  </label>
                )}

                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    UTR / Transaction ID (મરજિયાત, ઝડપી ચકાસણી માટે):
                  </label>
                  <input
                    type="text"
                    value={upiRef}
                    onChange={(e) => setUpiRef(e.target.value)}
                    maxLength={60}
                    placeholder="દા.ત. 436123456789"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm font-semibold focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none"
                  />
                </div>

                <button
                  type="button"
                  disabled={submitting || uploadingImage || selectedSubjects.length === 0 || !screenshotDataUrl}
                  onClick={handleSubmit}
                  className="w-full py-3.5 px-5 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-black text-sm shadow-md flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {submitting ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <CheckCircle2 className="w-5 h-5" />
                  )}
                  <span>
                    {submitting
                      ? 'એડમિનને મોકલાઈ રહ્યું છે...'
                      : `₹${totalAmount} પેમેન્ટ સ્ક્રીનશોટ એડમિનને મોકલો`}
                  </span>
                </button>
              </div>
            </>
          )
        ) : (
          <div className="space-y-3">
            {loadingHistory ? (
              <div className="py-10 flex items-center justify-center text-slate-500 gap-2 text-xs font-bold">
                <Loader2 className="w-5 h-5 animate-spin text-indigo-600" />
                વિનંતીઓ લોડ થઈ રહી છે...
              </div>
            ) : historyList.length === 0 ? (
              <div className="py-10 text-center text-xs sm:text-sm text-slate-500 font-medium">
                હજુ સુધી કોઈ પેમેન્ટ વિનંતી મોકલવામાં આવી નથી.
              </div>
            ) : (
              historyList.map((req) => (
                <div
                  key={req.id}
                  className="p-3.5 rounded-2xl border border-slate-200 bg-slate-50/70 flex items-start gap-3"
                >
                  {req.screenshotDataUrl && (
                    <img
                      src={req.screenshotDataUrl}
                      alt="Payment proof"
                      className="w-14 h-14 object-cover rounded-xl border border-slate-200 bg-white shrink-0"
                    />
                  )}
                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs sm:text-sm font-extrabold text-slate-900">
                        ₹{req.amount} • {req.subjects.join(', ')}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-black inline-flex items-center gap-1 ${
                          req.status === 'approved'
                            ? 'bg-emerald-100 text-emerald-800'
                            : req.status === 'rejected'
                            ? 'bg-rose-100 text-rose-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {req.status === 'approved' && <CheckCircle2 className="w-3 h-3" />}
                        {req.status === 'pending' && <Clock className="w-3 h-3" />}
                        {req.status === 'rejected' && <AlertCircle className="w-3 h-3" />}
                        {req.status === 'approved'
                          ? 'મંજૂર (Unlocked)'
                          : req.status === 'rejected'
                          ? 'નામંજૂર'
                          : 'ચકાસણી બાકી'}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500">
                      તારીખ: {formatTimestampGujarati(req.createdAt)}
                      {req.upiRef ? ` • UTR: ${req.upiRef}` : ''}
                    </p>
                    {req.adminNote && (
                      <p className="text-[11px] font-bold text-indigo-800 bg-indigo-50 px-2 py-1 rounded-lg">
                        એડમિન નોંધ: {req.adminNote}
                      </p>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </motion.div>
  );

  if (blockingMode) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-100 via-indigo-50/40 to-amber-50/30 flex items-center justify-center p-4 font-sans">
        {content}
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 font-sans">
      {content}
    </div>
  );
};
