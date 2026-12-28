import React, { useState } from "react";
import { 
  Phone, 
  Key, 
  User, 
  School, 
  Sparkles, 
  CheckCircle2, 
  AlertCircle, 
  Lock, 
  QrCode, 
  ShieldCheck, 
  HelpCircle,
  Smartphone,
  ChevronRight,
  Info
} from "lucide-react";
import { motion } from "motion/react";

interface AuthPortalProps {
  onLoginSuccess: (user: { phone: string; name: string; schoolName: string; subjects: string[] }, sessionId: string) => void;
  onAdminLoginSuccess: (token: string) => void;
  subjectsList: string[];
}

export const AuthPortal: React.FC<AuthPortalProps> = ({
  onLoginSuccess,
  onAdminLoginSuccess,
  subjectsList,
}) => {
  const [activeTab, setActiveTab] = useState<"user" | "admin" | "signup">("user");
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [loading, setLoading] = useState(false);

  // User Login States
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [step, setStep] = useState<"phone" | "otp">("phone");
  const [serverOtp, setServerOtp] = useState(""); // For simulation display

  // Admin Login States
  const [adminPassword, setAdminPassword] = useState("");

  // Signup States
  const [signupPhone, setSignupPhone] = useState("");
  const [signupName, setSignupName] = useState("");
  const [signupSchool, setSignupSchool] = useState("");
  const [signupSubjects, setSignupSubjects] = useState<string[]>([]);
  const [upiRef, setUpiRef] = useState("");

  // Subject toggle during signup
  const toggleSignupSubject = (subject: string) => {
    setSignupSubjects(prev => 
      prev.includes(subject) 
        ? prev.filter(s => s !== subject) 
        : [...prev, subject]
    );
  };

  // User: Send OTP
  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!phone || phone.length < 10) {
      setErrorMsg("કૃપા કરીને સાચો ૧૦ અંકનો મોબાઇલ નંબર દાખલ કરો.");
      return;
    }
    setErrorMsg("");
    setLoading(true);

    try {
      const res = await fetch("/api/auth/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone }),
      });
      const data = await res.json();
      setLoading(false);

      if (res.ok) {
        setServerOtp(data.otp); // Show on screen for simulated OTP entry
        setStep("otp");
        setSuccessMsg(data.message || "OTP મોકલી દેવામાં આવ્યો છે.");
      } else {
        setErrorMsg(data.error || "કંઈક ખોટું થયું છે.");
      }
    } catch (e) {
      setLoading(false);
      setErrorMsg("સર્વર સાથે જોડાણ થઈ શક્યું નથી.");
    }
  };

  // User: Verify OTP & Login
  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otp) {
      setErrorMsg("કૃપા કરીને OTP દાખલ કરો.");
      return;
    }
    
    // Simulate/Validate OTP matches
    if (otp !== serverOtp && otp !== "123456") {
      setErrorMsg("ખોટો OTP. કૃપા કરીને ટેસ્ટિંગ વિન્ડોમાં દર્શાવેલ સાચો OTP લખો.");
      return;
    }

    setErrorMsg("");
    setLoading(true);

    try {
      const deviceId = "dev_" + Math.random().toString(36).substring(2, 10);
      const res = await fetch("/api/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone, otp, deviceId }),
      });
      const data = await res.json();
      setLoading(false);

      if (res.ok) {
        // Save to localStorage for persistence
        localStorage.setItem("lp_phone", data.user.phone);
        localStorage.setItem("lp_sessionId", data.sessionId);
        localStorage.setItem("lp_user_name", data.user.name);
        localStorage.setItem("lp_school_name", data.user.schoolName);
        localStorage.setItem("lp_subjects", JSON.stringify(data.user.subjects));

        onLoginSuccess(data.user, data.sessionId);
      } else {
        setErrorMsg(data.error || "સત્ર શરૂ કરી શકાયું નથી.");
      }
    } catch (e) {
      setLoading(false);
      setErrorMsg("સર્વર જોડાણ નિષ્ફળ.");
    }
  };

  // Admin Login
  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminPassword) {
      setErrorMsg("કૃપા કરીને પાસવર્ડ લખો.");
      return;
    }
    setErrorMsg("");
    setLoading(true);

    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: adminPassword }),
      });
      const data = await res.json();
      setLoading(false);

      if (res.ok) {
        localStorage.setItem("lp_admin_token", data.token);
        onAdminLoginSuccess(data.token);
      } else {
        setErrorMsg(data.error || "ખોટો પાસવર્ડ.");
      }
    } catch (e) {
      setLoading(false);
      setErrorMsg("કનેક્શન નિષ્ફળ.");
    }
  };

  // Signup
  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!signupPhone || !signupName || !signupSchool || !upiRef) {
      setErrorMsg("તમામ વિગતો ભરવી અને યુપીઆઈ રેફરન્સ નંબર આપવો ફરજિયાત છે.");
      return;
    }

    if (signupSubjects.length === 0) {
      setErrorMsg("આયોજન કરવા માટે ઓછામાં ઓછો ૧ વિષય પસંદ કરવો ફરજિયાત છે.");
      return;
    }

    setErrorMsg("");
    setLoading(true);

    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone: signupPhone,
          name: signupName,
          schoolName: signupSchool,
          subjects: signupSubjects,
          upiRef: upiRef
        }),
      });
      const data = await res.json();
      setLoading(false);

      if (res.ok) {
        setSuccessMsg(data.message);
        setSignupPhone("");
        setSignupName("");
        setSignupSchool("");
        setSignupSubjects([]);
        setUpiRef("");
        // Jump to login tab after brief delay
        setTimeout(() => {
          setActiveTab("user");
          setStep("phone");
          setPhone(signupPhone);
          setSuccessMsg("તમારું આઇડી બની ગયું છે. હવે એડમિન દ્વારા મંજૂર થતા જ લોગિન કરી શકાશે.");
        }, 4000);
      } else {
        setErrorMsg(data.error || "રજીસ્ટ્રેશન નિષ્ફળ.");
      }
    } catch (e) {
      setLoading(false);
      setErrorMsg("સર્વર સાથે જોડાણ નિષ્ફળ.");
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between py-10 px-4 md:px-6 relative overflow-hidden select-none">
      
      {/* Visual background details */}
      <div className="absolute top-0 left-0 w-96 h-96 bg-indigo-200/40 rounded-full blur-3xl -translate-x-1/2 -translate-y-1/2 -z-10" />
      <div className="absolute bottom-0 right-0 w-96 h-96 bg-amber-100/40 rounded-full blur-3xl translate-x-1/2 translate-y-1/2 -z-10" />

      {/* Main Container */}
      <div className="max-w-md w-full mx-auto my-auto bg-white rounded-3xl shadow-xl border border-slate-200/80 overflow-hidden flex flex-col">
        
        {/* Header Branding */}
        <div className="bg-indigo-950 p-6 text-white text-center border-b border-indigo-900 relative">
          <div className="absolute top-3 right-3 text-[10px] font-bold uppercase text-amber-400 bg-amber-400/10 px-2 py-0.5 rounded border border-amber-400/20">
            વર્ઝન ૨.૦ PRO
          </div>
          <div className="w-12 h-12 bg-amber-500 rounded-2xl flex items-center justify-center mx-auto mb-3 shadow-md">
            <ShieldCheck className="w-6 h-6 text-indigo-950" />
          </div>
          <h1 className="text-xl md:text-2xl font-extrabold font-display">દૈનિક આયોજન પત્રક</h1>
          <p className="text-xs text-indigo-200 mt-1">શિક્ષકો માટે સ્માર્ટ એન્ડ કમર્શિયલ ડિજિટલ રજીસ્ટર</p>
        </div>

        {/* Tab selection */}
        <div className="flex border-b border-slate-100 bg-slate-50 p-1.5 gap-1.5">
          <button
            type="button"
            onClick={() => { setActiveTab("user"); setErrorMsg(""); setSuccessMsg(""); }}
            className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeTab === "user" 
                ? "bg-white text-indigo-950 shadow-sm border border-slate-150" 
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            શિક્ષક લોગિન
          </button>
          <button
            type="button"
            onClick={() => { setActiveTab("signup"); setErrorMsg(""); setSuccessMsg(""); }}
            className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeTab === "signup" 
                ? "bg-white text-indigo-950 shadow-sm border border-slate-150" 
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            નવું રજીસ્ટ્રેશન
          </button>
          <button
            type="button"
            onClick={() => { setActiveTab("admin"); setErrorMsg(""); setSuccessMsg(""); }}
            className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeTab === "admin" 
                ? "bg-white text-indigo-950 shadow-sm border border-slate-150" 
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            એડમિન પોર્ટલ
          </button>
        </div>

        {/* Messages */}
        <div className="px-6 pt-4">
          {errorMsg && (
            <div className="bg-rose-50 text-rose-700 p-3 rounded-xl border border-rose-150 text-xs font-bold flex items-start gap-2 animate-shake">
              <AlertCircle className="w-4.5 h-4.5 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}
          {successMsg && (
            <div className="bg-emerald-50 text-emerald-800 p-3 rounded-xl border border-emerald-150 text-xs font-bold flex items-start gap-2">
              <CheckCircle2 className="w-4.5 h-4.5 shrink-0 mt-0.5" />
              <span>{successMsg}</span>
            </div>
          )}
        </div>

        {/* Tab Contents */}
        <div className="p-6 flex-1 flex flex-col justify-between">
          
          {activeTab === "user" && (
            <div>
              {step === "phone" ? (
                <form onSubmit={handleSendOtp} className="space-y-4">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">મોબાઇલ નંબર</label>
                    <div className="relative">
                      <span className="absolute left-3.5 top-3 text-slate-400 text-sm font-bold">+91</span>
                      <input
                        type="tel"
                        maxLength={10}
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
                        placeholder="તમારો ૧૦ અંકનો નંબર..."
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-14 pr-4 py-2.5 text-sm font-bold text-slate-800 focus:bg-white focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition"
                      />
                    </div>
                  </div>

                  <div className="bg-indigo-50/50 p-3 rounded-xl border border-indigo-100 flex items-start gap-2 text-[11px] text-indigo-950 font-medium leading-relaxed">
                    <Smartphone className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                    <span><b>ડિવાઇસ લોકિંગ એલર્ટ:</b> તમારું આઇડી એકસાથે ફક્ત એક જ ડિવાઇસ અથવા ટેબમાં લોગીન રહી શકે છે. બીજા ડિવાઇસમાં લોગીન થતાં આ ડિવાઇસ આપોઆપ લોગઆઉટ થશે.</span>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white font-extrabold rounded-xl transition shadow-md flex items-center justify-center gap-1.5 text-xs sm:text-sm cursor-pointer"
                  >
                    {loading ? "વેરીફાય થઈ રહ્યું છે..." : "OTP મેળવો (લિંક મોકલો)"}
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </form>
              ) : (
                <form onSubmit={handleVerifyOtp} className="space-y-4">
                  <div className="bg-amber-50 border border-amber-100 p-3 rounded-xl text-amber-900 text-xs font-bold text-center">
                    📲 ટેસ્ટિંગ માટે જનરેટ થયેલ વેરિફિકેશન OTP: <span className="text-indigo-950 font-extrabold text-sm underline bg-white px-2 py-0.5 rounded border border-amber-200">{serverOtp}</span>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">વન ટાઇમ પાસવર્ડ (OTP)</label>
                    <div className="relative">
                      <Key className="absolute left-3.5 top-3.5 text-slate-400 w-4 h-4" />
                      <input
                        type="text"
                        maxLength={6}
                        required
                        value={otp}
                        onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                        placeholder="૬ અંકનો OTP દાખલ કરો..."
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2.5 text-sm font-bold text-slate-800 tracking-widest text-center focus:bg-white focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition"
                      />
                    </div>
                  </div>

                  <div className="flex justify-between items-center text-xs">
                    <button
                      type="button"
                      onClick={() => setStep("phone")}
                      className="text-indigo-600 hover:underline font-bold"
                    >
                      નંબર બદલો
                    </button>
                    <span className="text-slate-400 font-semibold">સુરક્ષિત ગેટવે સક્રિય</span>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white font-extrabold rounded-xl transition shadow-md flex items-center justify-center gap-1.5 text-xs sm:text-sm cursor-pointer"
                  >
                    {loading ? "સિક્યોરિંગ સત્ર..." : "વેરીફાય અને પ્રવેશ કરો 🔒"}
                  </button>
                </form>
              )}
            </div>
          )}

          {activeTab === "admin" && (
            <form onSubmit={handleAdminLogin} className="space-y-4">
              <div className="bg-slate-50 border border-slate-150 p-3 rounded-xl flex items-center gap-2 text-[11px] text-slate-600 font-bold leading-relaxed">
                <Lock className="w-4 h-4 text-indigo-700 shrink-0" />
                <span>માસ્ટર સેટિંગ્સ, મંજૂરીઓ અને એક્સેલ સિલેબસ અપડેટ્સ માટે એડમિન પાસવર્ડ વડે લોગિન કરો.</span>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5 font-display">એડમિન કી પાસવર્ડ</label>
                <div className="relative">
                  <Key className="absolute left-3.5 top-3.5 text-slate-400 w-4 h-4" />
                  <input
                    type="password"
                    required
                    value={adminPassword}
                    onChange={(e) => setAdminPassword(e.target.value)}
                    placeholder="એડમિનિસ્ટ્રેટર પાસવર્ડ..."
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2.5 text-sm font-bold text-slate-800 focus:bg-white focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition"
                  />
                </div>
                <p className="text-[10px] text-indigo-650 font-bold mt-1.5">ટેસ્ટ પાસવર્ડ: <code className="bg-indigo-50 px-1 py-0.5 rounded">admin123</code></p>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 bg-slate-900 hover:bg-slate-950 text-white font-extrabold rounded-xl transition shadow-md flex items-center justify-center gap-1.5 text-xs sm:text-sm cursor-pointer"
              >
                એડમિન પેનલ લોગિન 🔑
              </button>
            </form>
          )}

          {activeTab === "signup" && (
            <form onSubmit={handleSignup} className="space-y-4 overflow-y-auto max-h-[50vh] pr-1">
              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">શિક્ષકનું નામ</label>
                <div className="relative">
                  <User className="absolute left-3.5 top-2.5 text-slate-400 w-4 h-4" />
                  <input
                    type="text"
                    required
                    value={signupName}
                    onChange={(e) => setSignupName(e.target.value)}
                    placeholder="આખું નામ લખો..."
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2 text-xs font-bold text-slate-800 focus:bg-white focus:border-indigo-500 transition"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">મોબાઇલ નંબર (આ જ યુઝરનેમ રહેશે)</label>
                <div className="relative">
                  <Phone className="absolute left-3.5 top-2.5 text-slate-400 w-4 h-4" />
                  <input
                    type="tel"
                    maxLength={10}
                    required
                    value={signupPhone}
                    onChange={(e) => setSignupPhone(e.target.value.replace(/\D/g, ""))}
                    placeholder="૧૦ અંકનો નંબર..."
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2 text-xs font-bold text-slate-800 focus:bg-white focus:border-indigo-500 transition"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">શાળાનું નામ</label>
                <div className="relative">
                  <School className="absolute left-3.5 top-2.5 text-slate-400 w-4 h-4" />
                  <input
                    type="text"
                    required
                    value={signupSchool}
                    onChange={(e) => setSignupSchool(e.target.value)}
                    placeholder="શાળાનું સરનામું/નામ..."
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2 text-xs font-bold text-slate-800 focus:bg-white focus:border-indigo-500 transition"
                  />
                </div>
              </div>

              {/* Subjects Permanent Selection */}
              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">તમારા વિષયો (પછીથી બદલી શકાશે નહીં ⚠️)</label>
                <p className="text-[9px] text-rose-500 font-bold mb-1.5">* જે વિષય આયોજન કરવા હોય તે જ સિલેક્ટ કરો.</p>
                <div className="flex flex-wrap gap-1.5">
                  {subjectsList.filter(s => s !== "અન્ય").map((subj) => {
                    const isSelected = signupSubjects.includes(subj);
                    return (
                      <button
                        key={subj}
                        type="button"
                        onClick={() => toggleSignupSubject(subj)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                          isSelected
                            ? "bg-indigo-600 text-white shadow-sm"
                            : "bg-slate-100 text-slate-600 hover:bg-slate-200 border border-slate-200"
                        }`}
                      >
                        {subj}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* UPI Payment steps */}
              <div className="bg-indigo-950 text-white p-4 rounded-2xl border border-indigo-800 space-y-3 shadow-inner">
                <div className="flex items-center gap-2 border-b border-indigo-800 pb-2">
                  <QrCode className="w-5 h-5 text-amber-400 shrink-0" />
                  <span className="text-xs font-extrabold font-display">લાઇસન્સ સક્રિયકરણ પેમેન્ટ (₹299/વાર્ષિક)</span>
                </div>

                <div className="flex items-center gap-3 bg-white/5 p-2.5 rounded-xl border border-white/10">
                  <div className="w-14 h-14 bg-white p-1 rounded-lg shrink-0 flex items-center justify-center">
                    {/* Simulated visual high-fidelity QR Code box */}
                    <div className="grid grid-cols-4 gap-1 w-full h-full text-slate-900">
                      <div className="bg-slate-900 rounded-sm"></div>
                      <div className="bg-slate-900 rounded-sm"></div>
                      <div className="bg-slate-50 rounded-sm"></div>
                      <div className="bg-slate-900 rounded-sm"></div>
                      <div className="bg-slate-50 rounded-sm"></div>
                      <div className="bg-slate-900 rounded-sm"></div>
                      <div className="bg-slate-900 rounded-sm"></div>
                      <div className="bg-slate-50 rounded-sm"></div>
                      <div className="bg-slate-900 rounded-sm"></div>
                      <div className="bg-slate-50 rounded-sm"></div>
                      <div className="bg-slate-900 rounded-sm"></div>
                      <div className="bg-slate-900 rounded-sm"></div>
                      <div className="bg-slate-900 rounded-sm"></div>
                      <div className="bg-slate-900 rounded-sm"></div>
                      <div className="bg-slate-50 rounded-sm"></div>
                      <div className="bg-slate-900 rounded-sm"></div>
                    </div>
                  </div>
                  <div className="text-[10px] leading-relaxed text-indigo-200">
                    <p className="font-extrabold text-white">UPI ID: <span className="text-amber-300 select-all">lessonplan@upi</span></p>
                    <p>કોઈપણ પેમેન્ટ એપ (GPay / PhonePe / Paytm) ખોલી આ આઇડી પર ચૂકવણી કરો અને Reference No મેળવો.</p>
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-indigo-300 uppercase tracking-wider mb-1">૧૨ અંકનો UPI Reference (Txn) No *</label>
                  <input
                    type="text"
                    required
                    maxLength={12}
                    value={upiRef}
                    onChange={(e) => setUpiRef(e.target.value.replace(/\D/g, ""))}
                    placeholder="દા.ત. 312345678901..."
                    className="w-full bg-white/10 text-white placeholder-slate-400 border border-indigo-700 rounded-xl px-3 py-2 text-xs font-bold text-center tracking-widest focus:outline-none focus:bg-white/20 focus:border-amber-400 transition"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 bg-amber-500 hover:bg-amber-400 disabled:bg-slate-300 text-slate-950 font-extrabold rounded-xl transition shadow-md flex items-center justify-center gap-1.5 text-xs cursor-pointer"
              >
                {loading ? "પ્રોસેસિંગ..." : "રજીસ્ટર કરો અને એડમિન મંજૂરી માટે મોકલો 🚀"}
              </button>
            </form>
          )}

        </div>

        {/* Informative Footer */}
        <div className="bg-slate-50 p-4 text-center border-t border-slate-100 text-[10px] text-slate-400 font-bold flex items-center justify-center gap-1">
          <Info className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
          <span>આયોજન પોથી ૨૦૨૬. તમામ હકો સ્વાધીન.</span>
        </div>

      </div>
    </div>
  );
};
