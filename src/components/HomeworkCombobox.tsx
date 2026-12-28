import React, { useState, useRef, useEffect, useMemo } from "react";
import { ChevronDown, Check, Edit3, X, Search, Sparkles } from "lucide-react";
import { ENGLISH_HOMEWORK_OPTIONS, GUJARATI_HOMEWORK_OPTIONS } from "../data";

interface HomeworkComboboxProps {
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  className?: string;
  suggestedHomework?: string; // from current selected syllabus item
  subject?: string;
}

export const HomeworkCombobox: React.FC<HomeworkComboboxProps> = ({
  value,
  onChange,
  placeholder,
  className = "",
  suggestedHomework,
  subject
}) => {
  const isEnglishSubject = useMemo(() => {
    if (!subject) return false;
    const lower = subject.toLowerCase();
    return lower.includes("english") || lower.includes("eng") || subject.includes("અંગ્રેજી");
  }, [subject]);

  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"english" | "gujarati" | "all">(
    isEnglishSubject ? "english" : "all"
  );
  const [searchTerm, setSearchTerm] = useState("");
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Sync tab if subject changes
  useEffect(() => {
    if (isEnglishSubject) {
      setActiveTab("english");
    }
  }, [isEnglishSubject]);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  // Filtered options based on tab & search
  const filteredOptions = useMemo(() => {
    let baseList: string[] = [];

    if (activeTab === "english") {
      baseList = [...ENGLISH_HOMEWORK_OPTIONS];
    } else if (activeTab === "gujarati") {
      baseList = [...GUJARATI_HOMEWORK_OPTIONS];
    } else {
      // "all" - put English first if subject is English, else Gujarati first
      baseList = isEnglishSubject
        ? [...ENGLISH_HOMEWORK_OPTIONS, ...GUJARATI_HOMEWORK_OPTIONS]
        : [...GUJARATI_HOMEWORK_OPTIONS, ...ENGLISH_HOMEWORK_OPTIONS];
    }

    // Add suggestedHomework if available and not in list
    if (suggestedHomework && suggestedHomework.trim() && !baseList.includes(suggestedHomework.trim())) {
      baseList.unshift(suggestedHomework.trim());
    }

    // Deduplicate
    const unique = Array.from(new Set(baseList));

    if (!searchTerm.trim()) {
      return unique;
    }

    const term = searchTerm.toLowerCase();
    return unique.filter((opt) => opt.toLowerCase().includes(term));
  }, [activeTab, isEnglishSubject, suggestedHomework, searchTerm]);

  const defaultPlaceholder = isEnglishSubject
    ? "Homework: Type or select..."
    : "ગૃહકાર્ય / Homework...";

  return (
    <div className={`relative flex flex-col ${className}`} ref={dropdownRef}>
      {/* Combobox container */}
      <div className="relative flex items-center">
        <textarea
          rows={2}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder || defaultPlaceholder}
          className="w-full bg-white border border-slate-200 hover:border-slate-300 rounded px-1.5 py-1 pr-6 text-xs font-bold text-amber-950 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-300 resize-none leading-normal transition-all"
        />
        {/* Dropdown toggle button */}
        <button
          type="button"
          onClick={() => {
            setIsOpen(!isOpen);
            if (!isOpen && isEnglishSubject) {
              setActiveTab("english");
            }
          }}
          title={isEnglishSubject ? "Choose English homework or type" : "ગૃહકાર્ય યાદીમાંથી પસંદ કરો અથવા ટાઈપ કરો"}
          aria-label="Toggle Homework dropdown"
          className="absolute right-1 top-1 bottom-1 px-1 flex items-center justify-center text-slate-400 hover:text-indigo-600 hover:bg-slate-100 rounded transition cursor-pointer"
        >
          <ChevronDown
            className={`w-3.5 h-3.5 transition-transform duration-200 ${
              isOpen ? "rotate-180 text-indigo-600" : ""
            }`}
          />
        </button>
      </div>

      {/* Dropdown popup */}
      {isOpen && (
        <div className="absolute right-0 left-0 top-full mt-1 min-w-[280px] sm:min-w-[320px] max-h-72 overflow-hidden bg-white border border-indigo-200 rounded-xl shadow-2xl p-2 z-50 animate-in fade-in zoom-in-95 text-left flex flex-col">
          {/* Header */}
          <div className="flex items-center justify-between pb-1.5 border-b border-slate-100">
            <span className="flex items-center gap-1.5 text-[11px] font-extrabold text-indigo-950 uppercase tracking-wide">
              <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
              <span>{isEnglishSubject ? "English Homework Options" : "ગૃહકાર્ય (Homework)"}</span>
            </span>
            {value && (
              <button
                type="button"
                onClick={() => onChange("")}
                className="text-[10px] text-red-500 hover:text-red-700 flex items-center gap-0.5 font-bold cursor-pointer"
              >
                <X className="w-3 h-3" /> Clear
              </button>
            )}
          </div>

          {/* Language filter tabs */}
          <div className="flex items-center gap-1 pt-1.5 pb-1">
            <button
              type="button"
              onClick={() => setActiveTab("english")}
              className={`px-2 py-0.5 rounded-full text-[10.5px] font-bold transition cursor-pointer ${
                activeTab === "english"
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              🇬🇧 English ({ENGLISH_HOMEWORK_OPTIONS.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("gujarati")}
              className={`px-2 py-0.5 rounded-full text-[10.5px] font-bold transition cursor-pointer ${
                activeTab === "gujarati"
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              🇮🇳 ગુજરાતી ({GUJARATI_HOMEWORK_OPTIONS.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("all")}
              className={`px-2 py-0.5 rounded-full text-[10.5px] font-bold transition cursor-pointer ${
                activeTab === "all"
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              All
            </button>
          </div>

          {/* Quick search input */}
          <div className="relative my-1">
            <Search className="w-3 h-3 text-slate-400 absolute left-2 top-2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search homework (e.g. read, words, questions)..."
              className="w-full bg-slate-50 border border-slate-200 rounded-md pl-6 pr-2 py-1 text-[11px] focus:bg-white focus:border-indigo-500 text-slate-800"
            />
          </div>

          {/* Options list */}
          <div className="overflow-y-auto max-h-48 mt-1 space-y-1 pr-0.5">
            {filteredOptions.length === 0 ? (
              <div className="p-3 text-center text-xs text-slate-400">
                No matching homework options found. You can type freely above!
              </div>
            ) : (
              filteredOptions.map((option, idx) => {
                const isSelected = value === option;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      onChange(option);
                      setIsOpen(false);
                    }}
                    className={`w-full text-left px-2 py-1.5 rounded-lg text-[11px] leading-snug transition flex items-start justify-between gap-2 cursor-pointer ${
                      isSelected
                        ? "bg-indigo-50 border border-indigo-200 text-indigo-900 font-bold"
                        : "text-slate-700 hover:bg-slate-100 font-medium border border-transparent"
                    }`}
                  >
                    <span className="flex-1 break-words">{option}</span>
                    {isSelected && (
                      <Check className="w-3.5 h-3.5 text-indigo-600 shrink-0 mt-0.5" />
                    )}
                  </button>
                );
              })
            )}
          </div>

          {/* Hint Footer */}
          <div className="pt-1.5 mt-1 border-t border-slate-100 flex items-center justify-between text-[9.5px] text-slate-400">
            <span className="flex items-center gap-1">
              <Edit3 className="w-2.5 h-2.5 text-indigo-500" />
              Click any option or type freely in the box
            </span>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="text-slate-500 hover:text-slate-800 font-bold px-1"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
