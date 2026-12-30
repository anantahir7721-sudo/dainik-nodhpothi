import React, { useState, useEffect, useMemo } from 'react';
import {
  ShieldCheck,
  Users,
  QrCode,
  CheckCircle2,
  XCircle,
  Clock,
  Search,
  RefreshCw,
  ArrowLeft,
  Loader2,
  Eye,
  X,
  Lock,
  Unlock,
  AlertCircle,
  UserPlus,
} from 'lucide-react';
import {
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  ADMIN_BOOTSTRAP_EMAIL,
  PURCHASABLE_SUBJECTS,
  PaymentRequestDoc,
  UserProfileDoc,
  formatTimestampGujarati,
} from '../utils/accessControl';

interface AdminDashboardProps {
  adminEmail: string;
  onClose: () => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ adminEmail, onClose }) => {
  const isBootstrappedAdmin = adminEmail.toLowerCase() === ADMIN_BOOTSTRAP_EMAIL.toLowerCase();

  const [activeTab, setActiveTab] = useState<'payments' | 'users'>('payments');
  const [statusFilter, setStatusFilter] = useState<'pending' | 'approved' | 'rejected' | 'all'>('pending');
  const [userSearch, setUserSearch] = useState('');

  const [payments, setPayments] = useState<PaymentRequestDoc[]>([]);
  const [users, setUsers] = useState<UserProfileDoc[]>([]);
  const [adminUids, setAdminUids] = useState<Set<string>>(new Set());

  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);
  const [previewImg, setPreviewImg] = useState<{ url: string; title: string } | null>(null);
  const [noteById, setNoteById] = useState<Record<string, string>>({});

  const loadAll = async () => {
    setLoading(true);
    setFeedback(null);
    try {
      const [paySnap, userSnap, adminSnap] = await Promise.all([
        getDocs(query(collection(db, 'paymentRequests'), limit(120))),
        getDocs(query(collection(db, 'users'), limit(200))),
        getDocs(query(collection(db, 'admins'), limit(50))),
      ]);

      const payRows: PaymentRequestDoc[] = paySnap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<PaymentRequestDoc, 'id'>) }))
        .sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0));
      setPayments(payRows);

      const userRows: UserProfileDoc[] = userSnap.docs
        .map((d) => d.data() as UserProfileDoc)
        .sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0));
      setUsers(userRows);

      const admSet = new Set<string>();
      adminSnap.docs.forEach((d) => admSet.add(d.id));
      setAdminUids(admSet);
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'paymentRequests/users');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll().catch((err) => {
      console.error(err);
      setFeedback({ type: 'error', msg: 'ડેટા લોડ કરવામાં સમસ્યા આવી.' });
    });
  }, []);

  const filteredPayments = useMemo(() => {
    if (statusFilter === 'all') return payments;
    return payments.filter((p) => p.status === statusFilter);
  }, [payments, statusFilter]);

  const pendingCount = useMemo(
    () => payments.filter((p) => p.status === 'pending').length,
    [payments]
  );

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        (u.displayName || '').toLowerCase().includes(q) ||
        (u.email || '').toLowerCase().includes(q) ||
        (u.schoolName || '').toLowerCase().includes(q)
    );
  }, [users, userSearch]);

  const handleApprovePayment = async (req: PaymentRequestDoc) => {
    setBusyId(req.id);
    setFeedback(null);
    const note = (noteById[req.id] || 'પેમેન્ટ ચકાસાઈ ગયું. વિષય અનલોક કરેલ છે.').trim().slice(0, 300);
    try {
      const batch = writeBatch(db);
      const payRef = doc(db, 'paymentRequests', req.id);
      batch.update(payRef, {
        status: 'approved',
        adminNote: note,
        reviewedAt: serverTimestamp(),
        reviewedBy: adminEmail,
        updatedAt: serverTimestamp(),
      });
      const userRef = doc(db, 'users', req.userId);
      batch.update(userRef, {
        unlockedSubjects: arrayUnion(...req.subjects),
        updatedAt: serverTimestamp(),
      });
      await batch.commit();

      setPayments((prev) =>
        prev.map((p) => (p.id === req.id ? { ...p, status: 'approved', adminNote: note, reviewedBy: adminEmail } : p))
      );
      setUsers((prev) =>
        prev.map((u) => {
          if (u.uid !== req.userId) return u;
          const next = Array.from(new Set([...(u.unlockedSubjects || []), ...req.subjects]));
          return { ...u, unlockedSubjects: next };
        })
      );
      setFeedback({
        type: 'success',
        msg: `${req.userName || req.userEmail} માટે [${req.subjects.join(', ')}] સફળતાપૂર્વક અનલોક થઈ ગયા!`,
      });
    } catch (err) {
      console.error(err);
      setFeedback({
        type: 'error',
        msg: 'મંજૂર કરવામાં સમસ્યા આવી. કૃપા કરીને ફરી પ્રયત્ન કરો.',
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleRejectPayment = async (req: PaymentRequestDoc) => {
    setBusyId(req.id);
    setFeedback(null);
    const note = (noteById[req.id] || 'પેમેન્ટ સ્ક્રીનશોટ માન્ય નથી. કૃપા કરીને સાચો સ્ક્રીનશોટ ફરી મોકલો.').trim().slice(0, 300);
    try {
      await updateDoc(doc(db, 'paymentRequests', req.id), {
        status: 'rejected',
        adminNote: note,
        reviewedAt: serverTimestamp(),
        reviewedBy: adminEmail,
        updatedAt: serverTimestamp(),
      });
      setPayments((prev) =>
        prev.map((p) => (p.id === req.id ? { ...p, status: 'rejected', adminNote: note, reviewedBy: adminEmail } : p))
      );
      setFeedback({
        type: 'success',
        msg: `${req.userName || req.userEmail} ની વિનંતી નામંજૂર કરવામાં આવી.`,
      });
    } catch (err) {
      console.error(err);
      setFeedback({ type: 'error', msg: 'નામંજૂર કરવામાં સમસ્યા આવી.' });
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleUserSubject = async (user: UserProfileDoc, subject: string) => {
    setBusyId(`${user.uid}_${subject}`);
    setFeedback(null);
    const current = Array.isArray(user.unlockedSubjects) ? user.unlockedSubjects : [];
    const isUnlocked = current.includes(subject);
    const next = isUnlocked
      ? current.filter((s) => s !== subject)
      : [...current, subject];
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        unlockedSubjects: next,
        updatedAt: serverTimestamp(),
      });
      setUsers((prev) =>
        prev.map((u) => (u.uid === user.uid ? { ...u, unlockedSubjects: next } : u))
      );
      setFeedback({
        type: 'success',
        msg: `${user.displayName || user.email} માટે '${subject}' ${isUnlocked ? 'લોક' : 'અનલોક'} કરવામાં આવ્યું.`,
      });
    } catch (err) {
      console.error(err);
      setFeedback({ type: 'error', msg: 'વિષય બદલવામાં સમસ્યા આવી.' });
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleAdminRole = async (user: UserProfileDoc) => {
    if (!isBootstrappedAdmin || user.email.toLowerCase() === ADMIN_BOOTSTRAP_EMAIL.toLowerCase()) {
      return;
    }
    setBusyId(`admin_${user.uid}`);
    setFeedback(null);
    const currentlyAdmin = adminUids.has(user.uid);
    try {
      if (currentlyAdmin) {
        await deleteDoc(doc(db, 'admins', user.uid));
        setAdminUids((prev) => {
          const next = new Set(prev);
          next.delete(user.uid);
          return next;
        });
        setFeedback({ type: 'success', msg: `${user.email} ને એડમિન પરથી હટાવેલ છે.` });
      } else {
        await setDoc(doc(db, 'admins', user.uid), {
          email: user.email,
          createdAt: serverTimestamp(),
        });
        setAdminUids((prev) => new Set(prev).add(user.uid));
        setFeedback({ type: 'success', msg: `${user.email} ને એડમિન બનાવેલ છે.` });
      }
    } catch (err) {
      console.error(err);
      setFeedback({ type: 'error', msg: 'એડમિન રોલ અપડેટ કરવામાં સમસ્યા આવી.' });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 font-sans pb-16">
      {/* Top Bar */}
      <header className="bg-gradient-to-r from-indigo-950 via-indigo-900 to-slate-900 text-white shadow-lg sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 py-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-400/20 border border-amber-300/40 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <h1 className="text-lg sm:text-xl font-extrabold font-display">
                એડમિન કંટ્રોલ પેનલ
              </h1>
              <p className="text-[11px] text-indigo-200">{adminEmail}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={loadAll}
              disabled={loading}
              className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              રીફ્રેશ
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              પ્લાનર પર પાછા
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 mt-6 space-y-5">
        {/* Quick Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm">
            <span className="text-xs font-bold text-slate-500">બાકી પેમેન્ટ</span>
            <p className="text-2xl font-black text-amber-600 mt-1">{pendingCount}</p>
          </div>
          <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm">
            <span className="text-xs font-bold text-slate-500">કુલ વિનંતીઓ</span>
            <p className="text-2xl font-black text-indigo-900 mt-1">{payments.length}</p>
          </div>
          <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm">
            <span className="text-xs font-bold text-slate-500">કુલ શિક્ષકો</span>
            <p className="text-2xl font-black text-emerald-700 mt-1">{users.length}</p>
          </div>
          <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm">
            <span className="text-xs font-bold text-slate-500">મંજૂર આવક</span>
            <p className="text-2xl font-black text-slate-900 mt-1">
              ₹
              {payments
                .filter((p) => p.status === 'approved')
                .reduce((sum, p) => sum + (Number(p.amount) || 0), 0)}
            </p>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2 bg-white p-2 rounded-2xl border border-slate-200 shadow-sm">
          <button
            type="button"
            onClick={() => setActiveTab('payments')}
            className={`flex-1 sm:flex-none px-5 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold flex items-center justify-center gap-2 cursor-pointer ${
              activeTab === 'payments'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <QrCode className="w-4 h-4" />
            પેમેન્ટ વિનંતીઓ ({pendingCount} બાકી)
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('users')}
            className={`flex-1 sm:flex-none px-5 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold flex items-center justify-center gap-2 cursor-pointer ${
              activeTab === 'users'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Users className="w-4 h-4" />
            શિક્ષકો &amp; વિષય અનલોક ({users.length})
          </button>
        </div>

        {feedback && (
          <div
            className={`p-3.5 rounded-2xl border text-xs sm:text-sm font-bold flex items-center gap-2 ${
              feedback.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-rose-50 border-rose-200 text-rose-800'
            }`}
          >
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            )}
            <span>{feedback.msg}</span>
          </div>
        )}

        {loading ? (
          <div className="bg-white rounded-2xl p-12 border border-slate-200 flex items-center justify-center gap-2 text-slate-500 text-sm font-bold">
            <Loader2 className="w-5 h-5 animate-spin text-indigo-600" />
            ડેટા લોડ થઈ રહ્યો છે...
          </div>
        ) : activeTab === 'payments' ? (
          <div className="space-y-4">
            {/* Filter Pills */}
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { id: 'pending', label: 'ચકાસણી બાકી' },
                  { id: 'approved', label: 'મંજૂર' },
                  { id: 'rejected', label: 'નામંજૂર' },
                  { id: 'all', label: 'બધા' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setStatusFilter(f.id)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold border cursor-pointer ${
                    statusFilter === f.id
                      ? 'bg-indigo-900 text-white border-indigo-900'
                      : 'bg-white text-slate-700 border-slate-200 hover:border-indigo-300'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            {filteredPayments.length === 0 ? (
              <div className="bg-white rounded-2xl p-10 border border-slate-200 text-center text-sm text-slate-500 font-medium">
                આ કેટેગરીમાં કોઈ પેમેન્ટ વિનંતી નથી.
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {filteredPayments.map((req) => (
                  <div
                    key={req.id}
                    className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm space-y-3"
                  >
                    <div className="flex items-start gap-3">
                      <button
                        type="button"
                        onClick={() =>
                          setPreviewImg({
                            url: req.screenshotDataUrl,
                            title: `${req.userName} • ₹${req.amount}`,
                          })
                        }
                        className="relative w-24 h-24 rounded-xl overflow-hidden border border-slate-200 bg-slate-100 shrink-0 group cursor-pointer"
                        title="મોટો સ્ક્રીનશોટ જુઓ"
                      >
                        <img
                          src={req.screenshotDataUrl}
                          alt="Screenshot"
                          className="w-full h-full object-cover"
                        />
                        <span className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition flex items-center justify-center text-white">
                          <Eye className="w-5 h-5" />
                        </span>
                      </button>

                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center justify-between gap-1.5">
                          <h3 className="text-sm font-extrabold text-slate-900 truncate">
                            {req.userName || 'શિક્ષક'}
                          </h3>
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
                            {req.status === 'rejected' && <XCircle className="w-3 h-3" />}
                            {req.status === 'approved'
                              ? 'મંજૂર'
                              : req.status === 'rejected'
                              ? 'નામંજૂર'
                              : 'બાકી'}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 truncate">{req.userEmail}</p>
                        {req.schoolName && (
                          <p className="text-[11px] text-slate-500 truncate">{req.schoolName}</p>
                        )}
                        <div className="flex flex-wrap items-center gap-1.5 pt-1">
                          <span className="px-2 py-0.5 rounded-lg bg-indigo-100 text-indigo-900 text-xs font-black">
                            ₹{req.amount}
                          </span>
                          {req.subjects.map((s) => (
                            <span
                              key={s}
                              className="px-2 py-0.5 rounded-lg bg-slate-100 text-slate-800 text-[11px] font-bold"
                            >
                              {s}
                            </span>
                          ))}
                        </div>
                        <p className="text-[11px] text-slate-500">
                          {formatTimestampGujarati(req.createdAt)}
                          {req.upiRef ? ` • UTR: ${req.upiRef}` : ''}
                        </p>
                      </div>
                    </div>

                    {req.status === 'pending' ? (
                      <div className="space-y-2 pt-2 border-t border-slate-100">
                        <input
                          type="text"
                          value={noteById[req.id] || ''}
                          onChange={(e) =>
                            setNoteById((prev) => ({ ...prev, [req.id]: e.target.value }))
                          }
                          placeholder="એડમિન નોંધ (મરજિયાત)..."
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-medium outline-none focus:border-indigo-500"
                        />
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            disabled={busyId === req.id}
                            onClick={() => handleApprovePayment(req)}
                            className="py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                          >
                            {busyId === req.id ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                              <CheckCircle2 className="w-4 h-4" />
                            )}
                            મંજૂર &amp; અનલોક
                          </button>
                          <button
                            type="button"
                            disabled={busyId === req.id}
                            onClick={() => handleRejectPayment(req)}
                            className="py-2.5 px-3 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                          >
                            <XCircle className="w-4 h-4" />
                            નામંજૂર
                          </button>
                        </div>
                      </div>
                    ) : (
                      req.adminNote && (
                        <div className="text-[11px] bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-700">
                          <strong>નોંધ:</strong> {req.adminNote}
                        </div>
                      )
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            <div className="relative max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="text"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="નામ, ઈમેલ અથવા શાળા શોધો..."
                className="w-full bg-white border border-slate-200 rounded-xl pl-10 pr-4 py-2.5 text-xs sm:text-sm font-medium outline-none focus:border-indigo-500"
              />
            </div>

            <div className="space-y-3">
              {filteredUsers.map((u) => {
                const unlocked = Array.isArray(u.unlockedSubjects) ? u.unlockedSubjects : [];
                const isThisAdmin =
                  u.email.toLowerCase() === ADMIN_BOOTSTRAP_EMAIL.toLowerCase() ||
                  adminUids.has(u.uid);

                return (
                  <div
                    key={u.uid}
                    className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm font-extrabold text-slate-900">
                            {u.displayName || 'શિક્ષક'}
                          </h3>
                          {isThisAdmin && (
                            <span className="px-2 py-0.5 rounded-full bg-indigo-900 text-amber-300 text-[10px] font-black">
                              ADMIN
                            </span>
                          )}
                          {u.demoUsed ? (
                            <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-bold">
                              ડેમો: {u.demoSubject} ({u.demoStartDate} → {u.demoEndDate})
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-bold">
                              ડેમો બાકી
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-600 mt-0.5">
                          {u.email}
                          {u.schoolName ? ` • ${u.schoolName}` : ''}
                        </p>
                      </div>

                      {isBootstrappedAdmin &&
                        u.email.toLowerCase() !== ADMIN_BOOTSTRAP_EMAIL.toLowerCase() && (
                          <button
                            type="button"
                            disabled={busyId === `admin_${u.uid}`}
                            onClick={() => handleToggleAdminRole(u)}
                            className={`px-3 py-1.5 rounded-xl text-[11px] font-extrabold border flex items-center gap-1 cursor-pointer ${
                              adminUids.has(u.uid)
                                ? 'bg-rose-50 text-rose-700 border-rose-200'
                                : 'bg-indigo-50 text-indigo-800 border-indigo-200'
                            }`}
                          >
                            <UserPlus className="w-3.5 h-3.5" />
                            {adminUids.has(u.uid) ? 'એડમિન હટાવો' : 'એડમિન બનાવો'}
                          </button>
                        )}
                    </div>

                    <div className="pt-2 border-t border-slate-100">
                      <span className="text-[11px] font-bold text-slate-500 block mb-2">
                        વિષય અનલોક/લોક કરવા ક્લિક કરો ({unlocked.length}/{PURCHASABLE_SUBJECTS.length} અનલોક):
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {PURCHASABLE_SUBJECTS.map((subj) => {
                          const isUnlocked = unlocked.includes(subj);
                          const isBusy = busyId === `${u.uid}_${subj}`;
                          return (
                            <button
                              key={subj}
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleToggleUserSubject(u, subj)}
                              className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border inline-flex items-center gap-1.5 transition cursor-pointer disabled:opacity-50 ${
                                isUnlocked
                                  ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                                  : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-indigo-400'
                              }`}
                            >
                              {isBusy ? (
                                <Loader2 className="w-3 h-3 animate-spin" />
                              ) : isUnlocked ? (
                                <Unlock className="w-3 h-3" />
                              ) : (
                                <Lock className="w-3 h-3" />
                              )}
                              {subj}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </main>

      {/* Fullscreen Screenshot Zoom Modal */}
      {previewImg && (
        <div
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setPreviewImg(null)}
        >
          <div
            className="max-w-3xl w-full bg-white rounded-3xl overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 py-3 bg-indigo-950 text-white">
              <span className="text-sm font-extrabold">{previewImg.title}</span>
              <button
                type="button"
                onClick={() => setPreviewImg(null)}
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-3 bg-slate-900 flex items-center justify-center max-h-[80vh] overflow-auto">
              <img
                src={previewImg.url}
                alt={previewImg.title}
                className="max-h-[75vh] w-auto object-contain rounded-lg"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
