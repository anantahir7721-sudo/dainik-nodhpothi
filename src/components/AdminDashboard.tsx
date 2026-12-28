import React, { useState, useEffect } from "react";
import { 
  Users, 
  FileSpreadsheet, 
  Check, 
  X, 
  ArrowLeft, 
  RefreshCw, 
  Trash2, 
  Upload, 
  Database,
  Search,
  BookOpen,
  Info,
  AlertCircle,
  Edit2,
  Save,
  CheckCircle,
  Download
} from "lucide-react";
import { DatabaseRow } from "../types";

interface AdminUser {
  phone: string;
  name: string;
  schoolName: string;
  subjects: string[];
  upiRef: string;
  status: "pending" | "approved" | "rejected";
  createdAt: string;
}

interface AdminDashboardProps {
  adminToken: string;
  onLogout: () => void;
  subjectsList: string[];
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  adminToken,
  onLogout,
  subjectsList,
}) => {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [msg, setMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // CSV Upload States
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [parsedRows, setParsedRows] = useState<any[]>([]);
  const [parsingError, setParsingError] = useState("");
  const [uploadProgress, setUploadProgress] = useState(false);

  // Edit User Profile state
  const [editingPhone, setEditingPhone] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editSchool, setEditSchool] = useState("");
  const [editSubjects, setEditSubjects] = useState<string[]>([]);

  // Fetch registered users
  const fetchUsers = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/users?token=${adminToken}`);
      const data = await res.json();
      if (res.ok) {
        setUsers(data.users || []);
      } else {
        showMsg("error", data.error || "વપરાશકર્તાઓની યાદી મેળવી શકાઈ નથી.");
      }
    } catch (e) {
      showMsg("error", "સર્વર સાથે જોડાણ નિષ્ફળ.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, [adminToken]);

  const showMsg = (type: "success" | "error", text: string) => {
    setMsg({ type, text });
    setTimeout(() => setMsg(null), 5000);
  };

  const downloadDemoCSV = () => {
    const headers = "Standard,Subject,Chapter,Topic,Learning_Outcome,Teaching_Aid,Homework,Teaching_Time\n";
    const rows = [
      '9,ગણિત,પ્રકરણ ૧ સંખ્યા પદ્ધતિ,સંખ્યાઓનો પરિચય,વિદ્યાર્થીઓ વાસ્તવિક સંખ્યાઓ વિશે સમજે છે,સ્માર્ટ બોર્ડ અને ચાર્ટ,સ્વાધ્યાય ૧.૧ ના દાખલા ગણવા,૧ તાસ',
      '9,ગણિત,પ્રકરણ ૧ સંખ્યા પદ્ધતિ,અસંમેય સંખ્યાઓ,વિદ્યાર્થીઓ અસંમેય સંખ્યાઓ દર્શાવતા શીખે છે,સંખ્યા રેખા પટ્ટી,ચલાવેલ દાખલાનું પુનરાવર્તન,૨ તાસ',
      '9,વિજ્ઞાન,પ્રકરણ ૧ આપણી આસપાસમાં દ્રવ્ય,દ્રવ્યનો ભૌતિક સ્વભાવ,વિદ્યાર્થીઓ દ્રાર સુધી લાક્ષણિકતાઓ જાણે છે,બીકર અને પ્રવાહી,પાઠ્યપુસ્તકના પ્રશ્નોત્તરી લખવી,૧ તાસ',
      '9,સામાજિક વિજ્ઞાન,પ્રકરણ ૧ ભારતમાં બ્રિટિશ સત્તાનો ઉદય,પ્લાસીનું યુદ્ધ,વિદ્યાર્થીઓ પ્લાસીના યુદ્ધના કારણો સમજે છે,ઐતિહાસિક નકશો,મુદ્દાસર ટૂંકનોંધ લખવી,૩ તાસ'
    ].join("\n");
    
    const csvContent = "\uFEFF" + headers + rows;
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", "syllabus_template_demo.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Approve / Reject actions
  const handleApproveReject = async (phone: string, action: "approve" | "reject") => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/approve-user", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: adminToken, phone, action }),
      });
      const data = await res.json();
      if (res.ok) {
        showMsg("success", `વપરાશકર્તા સફળતાપૂર્વક ${action === "approve" ? "મંજૂર" : "અસ્વીકાર"} થયો.`);
        fetchUsers();
      } else {
        showMsg("error", data.error || "ક્રિયા નિષ્ફળ.");
      }
    } catch (e) {
      showMsg("error", "સર્વર સમસ્યા.");
    } finally {
      setLoading(false);
    }
  };

  // Start Edit User mode
  const startEditUser = (user: AdminUser) => {
    setEditingPhone(user.phone);
    setEditName(user.name);
    setEditSchool(user.schoolName);
    setEditSubjects(user.subjects);
  };

  const toggleEditSubject = (subject: string) => {
    setEditSubjects(prev => 
      prev.includes(subject) ? prev.filter(s => s !== subject) : [...prev, subject]
    );
  };

  // Save modified user profile
  const saveUserProfile = async (phone: string) => {
    if (!editName || !editSchool) {
      showMsg("error", "નામ અને શાળાનું નામ ખાલી રાખી શકાય નહિ.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/admin/approve-user", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token: adminToken,
          phone,
          action: "update",
          name: editName,
          schoolName: editSchool,
          approvedSubjects: editSubjects
        }),
      });
      const data = await res.json();
      if (res.ok) {
        showMsg("success", "પ્રોફાઈલ અપડેટ સફળ!");
        setEditingPhone(null);
        fetchUsers();
      } else {
        showMsg("error", data.error || "અપડેટ નિષ્ફળ.");
      }
    } catch (e) {
      showMsg("error", "સર્વર કનેક્શન સમસ્યા.");
    } finally {
      setLoading(false);
    }
  };

  // CSV pure TypeScript parser (Robust handling of quotes, commas, escapes)
  const parseCSVText = (text: string) => {
    const lines = [];
    let row = [""];
    let inQuotes = false;

    for (let i = 0; i < text.length; i++) {
      const char = text[i];
      const nextChar = text[i + 1];

      if (char === '"') {
        if (inQuotes && nextChar === '"') {
          row[row.length - 1] += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (char === "," && !inQuotes) {
        row.push("");
      } else if ((char === "\r" || char === "\n") && !inQuotes) {
        if (char === "\r" && nextChar === "\n") {
          i++;
        }
        lines.push(row);
        row = [""];
      } else {
        row[row.length - 1] += char;
      }
    }
    if (row.length > 1 || row[0] !== "") {
      lines.push(row);
    }
    return lines;
  };

  // Handle local CSV file selection
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setCsvFile(file);
    setParsingError("");
    setParsedRows([]);

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target?.result as string;
        const rawLines = parseCSVText(text);

        if (rawLines.length < 2) {
          setParsingError("ફાઇલમાં કોઈ ડેટા નથી અથવા ખોટું ફોર્મેટ છે.");
          return;
        }

        // Parse headers and map
        const headers = rawLines[0].map(h => h.trim().toLowerCase());
        
        // Find indices
        const stdIdx = headers.findIndex(h => h.includes("standard") || h.includes("ધોરણ"));
        const subIdx = headers.findIndex(h => h.includes("subject") || h.includes("વિષય"));
        const chpIdx = headers.findIndex(h => h.includes("chapter") || h.includes("પ્રકરણ") || h.includes("પાઠ"));
        const topIdx = headers.findIndex(h => h.includes("topic") || h.includes("મુદ્દો") || h.includes("મુદ્દા"));
        const outIdx = headers.findIndex(h => h.includes("outcome") || h.includes("નિષ્પત્તિ") || h.includes("outcome"));
        const aidIdx = headers.findIndex(h => h.includes("aid") || h.includes("સાધન") || h.includes("સાધનો"));
        const hwIdx = headers.findIndex(h => h.includes("homework") || h.includes("ગૃહકાર્ય") || h.includes("ગૃહ"));
        const timeIdx = headers.findIndex(h => h.includes("time") || h.includes("તાસ") || h.includes("સમય") || h.includes("duration") || h.includes("period"));

        if (subIdx === -1 || topIdx === -1) {
          setParsingError("ન્યૂનતમ 'Subject' (વિષય) અને 'Topic' (મુદ્દો) કોલમ હોવી જ જોઈએ.");
          return;
        }

        const objects: DatabaseRow[] = [];
        for (let idx = 1; idx < rawLines.length; idx++) {
          const line = rawLines[idx];
          if (line.length <= 1) continue; // Skip empty rows

          const getVal = (colIdx: number) => colIdx !== -1 && line[colIdx] ? line[colIdx].trim() : "";

          // Auto-infer or default standard to "9" if missing
          const standardVal = stdIdx !== -1 && line[stdIdx] ? line[stdIdx].trim() : "9";

          if (getVal(subIdx) && getVal(topIdx)) {
            objects.push({
              Standard: standardVal,
              Subject: getVal(subIdx),
              Chapter: getVal(chpIdx) || "સામાન્ય પ્રકરણ",
              Topic: getVal(topIdx),
              Learning_Outcome: getVal(outIdx) || "વિષય શિક્ષણ ચર્ચા",
              Teaching_Aid: getVal(aidIdx) || "સ્માર્ટ બોર્ડ",
              Homework: getVal(hwIdx) || "ચલાવેલ મુદ્દાનું પુનરાવર્તન",
              Teaching_Time: getVal(timeIdx) || "૧ તાસ"
            });
          }
        }

        if (objects.length === 0) {
          setParsingError("કોઈપણ રજિસ્ટર્ડ પાસ થયેલ રો નથી. કૃપા કરીને કોલમ હેડર્સ ચકાસો.");
        } else {
          setParsedRows(objects);
        }
      } catch (err) {
        setParsingError("ફાઇલ રીડિંગમાં ભૂલ આવી છે.");
      }
    };
    reader.readAsText(file, "utf-8");
  };

  // Upload Syllabus to Server
  const handleSyllabusUpload = async () => {
    if (parsedRows.length === 0) return;
    setUploadProgress(true);

    try {
      const res = await fetch("/api/admin/upload-subjects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: adminToken, rows: parsedRows }),
      });
      const data = await res.json();
      setUploadProgress(false);

      if (res.ok) {
        showMsg("success", `શિક્ષણ અભ્યાસક્રમ અપલોડ પૂર્ણ! કુલ ${data.count} મુદ્દાઓ સમગ્ર વપરાશકર્તાઓને પુશ કરાયા છે. 🔥`);
        setCsvFile(null);
        setParsedRows([]);
      } else {
        showMsg("error", data.error || "અપલોડ દરમિયાન ભૂલ આવી.");
      }
    } catch (e) {
      setUploadProgress(false);
      showMsg("error", "સર્વર સાથે અપલોડ કનેક્શન કટીંગ.");
    }
  };

  // Filtered Users
  const filteredUsers = users.filter(u => 
    u.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    u.phone.includes(searchQuery) ||
    u.upiRef.includes(searchQuery) ||
    u.schoolName.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 p-4 md:p-8 select-none font-sans no-print">
      
      {/* Header Bar */}
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center md:justify-between border-b border-slate-800 pb-6 mb-8 gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="bg-indigo-500/10 text-indigo-400 text-xs px-2.5 py-1 rounded-full border border-indigo-500/20 font-bold uppercase tracking-widest">એડમિન કંટ્રોલ પેનલ</span>
            <span className="bg-emerald-500/10 text-emerald-400 text-xs px-2.5 py-1 rounded-full border border-emerald-500/20 font-bold uppercase">સક્રિય</span>
          </div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-white flex items-center gap-2 font-display">
            <Database className="w-8 h-8 text-indigo-400 shrink-0" />
            આયોજન પોથી એડમિન ડેશબોર્ડ
          </h1>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={fetchUsers}
            className="p-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-xl transition cursor-pointer"
            title="રિફ્રેશ કરો"
          >
            <RefreshCw className={`w-5 h-5 ${loading ? "animate-spin" : ""}`} />
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="px-5 py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-extrabold text-sm rounded-xl transition shadow-md flex items-center gap-2 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" />
            એડમિનિસ્ટ્રેટ લોગઆઉટ
          </button>
        </div>
      </div>

      {/* Message Notifications */}
      {msg && (
        <div className={`max-w-7xl mx-auto mb-6 p-4 rounded-xl border flex items-start gap-3 text-sm font-bold ${
          msg.type === "success" 
            ? "bg-emerald-950/40 text-emerald-400 border-emerald-800" 
            : "bg-rose-950/40 text-rose-400 border-rose-800"
        }`}>
          {msg.type === "success" ? <CheckCircle className="w-5 h-5 shrink-0 mt-0.5" /> : <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />}
          <span>{msg.text}</span>
        </div>
      )}

      {/* Main Grid: Left Panel (User Approvals), Right Panel (Syllabus CSV Upload) */}
      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Users Management Section (Left 8 Columns) */}
        <div className="lg:col-span-8 bg-slate-950 p-6 rounded-3xl border border-slate-800/80 flex flex-col">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-slate-800 pb-4 mb-6 gap-3">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Users className="w-5 h-5 text-indigo-400 shrink-0" />
              શિક્ષક લાઇસન્સ અને મંજૂરી વ્યવસ્થાપન ({filteredUsers.length} નોંધણીઓ)
            </h2>
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-3 top-2.5 text-slate-500 w-4 h-4" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="નામ, ફોન, UPI Ref..."
                className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-9 pr-4 py-2 text-xs font-bold text-slate-200 focus:outline-none focus:border-indigo-500 transition placeholder-slate-600"
              />
            </div>
          </div>

          {/* Users List Container */}
          {loading && users.length === 0 ? (
            <div className="py-20 text-center text-slate-500 font-bold">વિગતો લોડ થઈ રહી છે...</div>
          ) : filteredUsers.length === 0 ? (
            <div className="py-20 text-center text-slate-600 font-bold">કોઈ રજીસ્ટ્રેશન રેકોર્ડ મળ્યો નથી.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 text-[10px] text-slate-500 uppercase tracking-wider font-bold">
                    <th className="py-3 px-2">શિક્ષક / શાળા</th>
                    <th className="py-3 px-2">મોબાઇલ નંબર</th>
                    <th className="py-3 px-2">પસંદ કરેલ વિષયો</th>
                    <th className="py-3 px-2">UPI Transaction ID</th>
                    <th className="py-3 px-2 text-center">સ્ટેટસ</th>
                    <th className="py-3 px-2 text-right">ક્રિયા</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 text-xs">
                  {filteredUsers.map((user) => (
                    <tr key={user.phone} className="hover:bg-slate-900/40 transition">
                      <td className="py-3.5 px-2">
                        {editingPhone === user.phone ? (
                          <div className="space-y-1.5 w-44">
                            <input 
                              type="text" 
                              value={editName} 
                              onChange={e => setEditName(e.target.value)}
                              className="bg-slate-800 text-white px-2 py-1 rounded text-xs font-bold w-full border border-slate-700" 
                            />
                            <input 
                              type="text" 
                              value={editSchool} 
                              onChange={e => setEditSchool(e.target.value)}
                              className="bg-slate-800 text-white px-2 py-1 rounded text-[11px] w-full border border-slate-700" 
                            />
                          </div>
                        ) : (
                          <div>
                            <div className="font-extrabold text-slate-100">{user.name}</div>
                            <div className="text-[10px] text-slate-500 mt-0.5">{user.schoolName}</div>
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-2 font-mono font-bold text-slate-400">{user.phone}</td>
                      <td className="py-3.5 px-2">
                        {editingPhone === user.phone ? (
                          <div className="flex flex-wrap gap-1 max-w-xs">
                            {subjectsList.filter(s => s !== "અન્ય").map(subj => {
                              const sel = editSubjects.includes(subj);
                              return (
                                <button
                                  key={subj}
                                  type="button"
                                  onClick={() => toggleEditSubject(subj)}
                                  className={`px-2 py-0.5 rounded text-[9.5px] font-bold ${
                                    sel ? "bg-indigo-600 text-white" : "bg-slate-800 text-slate-400"
                                  }`}
                                >
                                  {subj}
                                </button>
                              )
                            })}
                          </div>
                        ) : (
                          <div className="flex flex-wrap gap-1">
                            {user.subjects.map(s => (
                              <span key={s} className="bg-slate-800 text-indigo-300 text-[10px] font-bold px-2 py-0.5 rounded-md">
                                {s}
                              </span>
                            ))}
                            {user.subjects.length === 0 && <span className="text-slate-600">—</span>}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-2 font-mono font-extrabold text-amber-400">{user.upiRef}</td>
                      <td className="py-3.5 px-2 text-center">
                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                          user.status === "approved" 
                            ? "bg-emerald-950 text-emerald-400 border border-emerald-800/50" 
                            : user.status === "rejected"
                            ? "bg-rose-950 text-rose-400 border border-rose-800/50"
                            : "bg-amber-950 text-amber-400 border border-amber-800/50 animate-pulse"
                        }`}>
                          {user.status === "approved" ? "મંજૂર (Approved)" : user.status === "rejected" ? "અસ્વીકાર (Rejected)" : "બાકી (Pending)"}
                        </span>
                      </td>
                      <td className="py-3.5 px-2 text-right">
                        {editingPhone === user.phone ? (
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => saveUserProfile(user.phone)}
                              className="p-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded transition cursor-pointer"
                              title="સાચવો"
                            >
                              <Save className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingPhone(null)}
                              className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded transition cursor-pointer"
                              title="રદ કરો"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center justify-end gap-1.5">
                            {user.status === "pending" && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleApproveReject(user.phone, "approve")}
                                  className="p-1.5 bg-emerald-600/20 hover:bg-emerald-600 text-emerald-400 hover:text-white rounded border border-emerald-600/30 transition cursor-pointer"
                                  title="મંજૂર કરો"
                                >
                                  <Check className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleApproveReject(user.phone, "reject")}
                                  className="p-1.5 bg-rose-600/20 hover:bg-rose-600 text-rose-400 hover:text-white rounded border border-rose-600/30 transition cursor-pointer"
                                  title="અસ્વીકાર કરો"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              </>
                            )}
                            {user.status === "approved" && (
                              <button
                                type="button"
                                onClick={() => handleApproveReject(user.phone, "reject")}
                                className="p-1.5 bg-rose-950/40 text-rose-400 hover:bg-rose-600 hover:text-white rounded border border-rose-800/40 transition cursor-pointer text-[10px] font-bold"
                              >
                                સસ્પેન્ડ
                              </button>
                            )}
                            {user.status === "rejected" && (
                              <button
                                type="button"
                                onClick={() => handleApproveReject(user.phone, "approve")}
                                className="p-1.5 bg-emerald-950/40 text-emerald-400 hover:bg-emerald-600 hover:text-white rounded border border-emerald-800/40 transition cursor-pointer text-[10px] font-bold"
                              >
                                રી-મંજૂર
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => startEditUser(user)}
                              className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded transition cursor-pointer"
                              title="પ્રોફાઇલ એડિટ કરો"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Excel / Syllabus Database Upload (Right 4 Columns) */}
        <div className="lg:col-span-4 space-y-6">
          
          <div className="bg-slate-950 p-6 rounded-3xl border border-slate-800/80">
            <h2 className="text-lg font-bold text-white flex items-center gap-2 border-b border-slate-800 pb-3 mb-4">
              <FileSpreadsheet className="w-5 h-5 text-amber-500 shrink-0" />
              વિષય અભ્યાસક્રમ ડેટાબેઝ અપડેટ (Excel/CSV)
            </h2>

            <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl text-[11px] leading-relaxed text-slate-400 space-y-2 mb-4 font-bold">
              <div className="flex items-center gap-1 text-amber-400 text-xs">
                <Info className="w-4 h-4 shrink-0" />
                <span>જરૂરી CSV ફાઇલ ફોર્મેટ સૂચના:</span>
              </div>
              <p>ફાઇલના પ્રથમ રો માં નીચે પ્રમાણે હેડર્સ હોવા જરૂરી છે (નવી કોલમ 'Teaching_Time' ઉમેરેલી છે):</p>
              <code className="block bg-slate-950 text-indigo-300 p-2 rounded text-center tracking-wider text-[10px] overflow-x-auto select-all">
                Standard, Subject, Chapter, Topic, Learning_Outcome, Teaching_Aid, Homework, Teaching_Time
              </code>
              <button
                type="button"
                onClick={downloadDemoCSV}
                className="mt-3 w-full py-2 bg-indigo-600/20 hover:bg-indigo-600/40 text-indigo-300 hover:text-indigo-200 border border-indigo-800 rounded-xl text-[11px] font-bold transition flex items-center justify-center gap-1.5 cursor-pointer active:scale-95"
              >
                <Download className="w-4 h-4 shrink-0" />
                ડેમો CSV ફાઇલ ટેમ્પલેટ ડાઉનલોડ કરો (.CSV)
              </button>
              <p className="text-slate-500 mt-2">નોંધ: CSV અપલોડ કરતાની સાથે તમામ યુઝર્સને નવા વિષયોની અપડેટ્સ મળી જશે.</p>
            </div>

            {/* Upload Selector */}
            <div className="border-2 border-dashed border-slate-800 hover:border-indigo-500 rounded-2xl p-6 text-center transition bg-slate-900/40 cursor-pointer relative">
              <input
                type="file"
                accept=".csv"
                onChange={handleFileChange}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              />
              <Upload className="w-8 h-8 text-slate-500 mx-auto mb-2" />
              <p className="text-xs font-bold text-slate-300">CSV ફાઇલ પસંદ કરવા અહીં ક્લિક કરો અથવા ડ્રેગ કરો</p>
              <p className="text-[10px] text-slate-500 mt-1">ફક્ત .CSV ફોર્મેટ સ્વીકાર્ય છે</p>
            </div>

            {/* Parsing error */}
            {parsingError && (
              <div className="bg-rose-950/50 border border-rose-900 p-3 rounded-xl text-xs text-rose-400 mt-4 font-bold flex gap-1.5">
                <AlertCircle className="w-4.5 h-4.5 shrink-0" />
                <span>{parsingError}</span>
              </div>
            )}

            {/* Parsed summary & Upload button */}
            {parsedRows.length > 0 && (
              <div className="mt-5 space-y-4">
                <div className="bg-indigo-950/50 border border-indigo-900 p-3 rounded-xl flex items-center justify-between text-xs font-bold">
                  <span className="text-slate-300">યાદીમાં મળેલ એન્ટ્રીઝ:</span>
                  <span className="bg-indigo-600 text-white px-2.5 py-0.5 rounded-lg font-mono text-sm">{parsedRows.length} રોઝ</span>
                </div>

                {/* Previews */}
                <div className="bg-slate-900 rounded-xl p-3 border border-slate-800 text-[10px] space-y-1.5 max-h-40 overflow-y-auto font-mono">
                  <p className="font-bold text-slate-500 border-b border-slate-800 pb-1">પ્રથમ પાંચ રો નું પ્રિવ્યુ:</p>
                  {parsedRows.slice(0, 5).map((row, rIdx) => (
                    <div key={rIdx} className="text-slate-400 truncate">
                      <b>{row.Standard} | {row.Subject}</b> - {row.Chapter} : {row.Topic} {row.Teaching_Time ? `(${row.Teaching_Time})` : ""}
                    </div>
                  ))}
                  {parsedRows.length > 5 && <div className="text-slate-600 text-right italic font-semibold">...અને બીજી {parsedRows.length - 5} એન્ટ્રીઓ</div>}
                </div>

                <button
                  type="button"
                  onClick={handleSyllabusUpload}
                  disabled={uploadProgress}
                  className="w-full py-3 bg-amber-500 hover:bg-amber-400 disabled:bg-slate-800 text-slate-950 font-extrabold rounded-xl text-xs transition shadow-md flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Database className="w-4 h-4" />
                  {uploadProgress ? "પુશ અપડેટ્સ ચાલુ છે..." : "સિલેબસ ડેટાબેઝ પુશ અપડેટ્સ કરો 🚀"}
                </button>
              </div>
            )}
          </div>

          <div className="bg-slate-950 p-6 rounded-3xl border border-slate-800/80 text-xs font-medium text-slate-500 space-y-2">
            <h3 className="font-bold text-slate-300 border-b border-slate-850 pb-1">મહત્વની સૂચનાઓ</h3>
            <ul className="list-disc list-inside space-y-1">
              <li>નવા યુઝર રજીસ્ટ્રેશન માટે યુપીઆઈ ચૂકવણીનો ટ્રાન્ઝેકશન નંબર ચકાસીને જ મંજૂરી આપો.</li>
              <li>અપ્રૂવલ થતા જ યુઝર એ જ નંબર અને OTP થી લોગિન કરી શકશે.</li>
              <li>મંજૂર શિક્ષકના ડેટામાં ફેરફાર માટે 'Edit' પેન્સિલ આઇકોન વાપરો.</li>
            </ul>
          </div>

        </div>

      </div>

    </div>
  );
};
