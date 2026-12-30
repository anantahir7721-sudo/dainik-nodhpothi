import { jsPDF } from "jspdf";
import html2canvas from "html2canvas";
import { SavedLessonPlan, SpecialDayEvent } from "../types";
import {
  EVENT_CATEGORY_LABELS,
  resolveSpecialEventForDisplay,
} from "./trainingShift";

// Helper to format Date for screen (e.g. 03/06/2026)
export function formatDateGujarati(dateStr: string): string {
  if (!dateStr) return "";
  const p = dateStr.split("-");
  if (p.length === 3) {
    return `${p[2]}/${p[1]}/${p[0]}`;
  }
  return dateStr;
}

function escapeHtml(raw: string): string {
  return String(raw || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getEventAccentColors(event: SpecialDayEvent): { bg: string; border: string; badgeBg: string; badgeText: string; titleColor: string } {
  switch (event.category) {
    case "Exam":
      return {
        bg: "#fef2f2",
        border: "#991b1b",
        badgeBg: "#dc2626",
        badgeText: "#ffffff",
        titleColor: "#7f1d1d",
      };
    case "Duty":
      return {
        bg: "#eff6ff",
        border: "#1d4ed8",
        badgeBg: "#2563eb",
        badgeText: "#ffffff",
        titleColor: "#1e3a8a",
      };
    case "Holiday":
      return {
        bg: "#ecfdf5",
        border: "#047857",
        badgeBg: "#059669",
        badgeText: "#ffffff",
        titleColor: "#064e3b",
      };
    case "CL":
      return {
        bg: "#f5f3ff",
        border: "#5b21b6",
        badgeBg: "#7c3aed",
        badgeText: "#ffffff",
        titleColor: "#4c1d95",
      };
    case "Event":
      return {
        bg: "#fdf4ff",
        border: "#86198f",
        badgeBg: "#a21caf",
        badgeText: "#ffffff",
        titleColor: "#701a75",
      };
    case "Training":
    default:
      return {
        bg: "#fffbeb",
        border: "#b45309",
        badgeBg: "#d97706",
        badgeText: "#ffffff",
        titleColor: "#78350f",
      };
  }
}

export function formatEventDateHeader(event: SpecialDayEvent): string {
  if (event.endDate && event.endDate !== event.startDate) {
    return `તા. ${formatDateGujarati(event.startDate)} થી ${formatDateGujarati(event.endDate)} સુધી`;
  }
  return `તા. ${formatDateGujarati(event.startDate)}`;
}

// Generates a fully self-contained offline-capable beautiful HTML report with vector tables & CSS
export function generateHtmlVectorContent(plans: SavedLessonPlan[], titleText: string): string {
  const planRowsToHtml = (plan: SavedLessonPlan, idx: number) => {
    const specialEvent = resolveSpecialEventForDisplay(plan);
    const hasNotes = !!(plan.previousSkipNotes && plan.previousSkipNotes.length > 0);
    const dateRangeDisplay =
      specialEvent && specialEvent.endDate && specialEvent.endDate !== specialEvent.startDate
        ? `${formatDateGujarati(specialEvent.startDate)} થી ${formatDateGujarati(specialEvent.endDate)}`
        : formatDateGujarati(plan.date);

    const bodyHtml = specialEvent
      ? (() => {
          const palette = getEventAccentColors(specialEvent);
          const categoryLabel = EVENT_CATEGORY_LABELS[specialEvent.category] || "ખાસ નોંધ";
          return `
            <div style="border: 3px solid ${palette.border}; border-radius: 16px; background: ${palette.bg}; min-height: 700px; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; padding: 48px 32px; margin-top: 12px; box-sizing: border-box;">
              <div style="display: inline-block; background: ${palette.badgeBg}; color: ${palette.badgeText}; font-size: 16px; font-weight: 800; padding: 8px 26px; border-radius: 999px; letter-spacing: 0.5px; margin-bottom: 24px;">
                ${escapeHtml(categoryLabel)}
              </div>
              <div style="font-size: 22px; font-weight: 800; color: #1e293b; margin-bottom: 22px; border-bottom: 2px dashed ${palette.border}; padding-bottom: 14px; max-width: 90%;">
                ${escapeHtml(formatEventDateHeader(specialEvent))}
              </div>
              <div style="font-size: 46px; font-weight: 900; color: ${palette.titleColor}; line-height: 1.25; margin: 10px 0 22px 0; word-break: break-word; max-width: 95%;">
                ${escapeHtml(specialEvent.title)}
              </div>
              <div style="font-size: 15px; font-weight: 700; color: #475569; margin-top: 12px;">
                ${
                  specialEvent.endDate && specialEvent.endDate !== specialEvent.startDate
                    ? "આ દિવસો દરમિયાન નિયમિત શિક્ષણ કાર્ય બંધ / ખાસ આયોજન"
                    : "આ દિવસે નિયમિત શિક્ષણ કાર્ય બંધ / ખાસ આયોજન"
                }
              </div>
            </div>
          `;
        })()
      : `
          <!-- 8-Period Table -->
          <div style="border: 1px solid #1e1b4b; border-radius: 8px; overflow: hidden; margin-top: 8px;">
            <table style="width: 100%; border-collapse: collapse; text-align: left;">
              <thead>
                <tr style="background-color: #1e1b4b; color: white; font-size: 11px; text-transform: uppercase;">
                  <th style="padding: 8px 4px; text-align: center; border-right: 1px solid #312e81; width: 7%">તાસ</th>
                  <th style="padding: 8px 4px; text-align: center; border-right: 1px solid #312e81; width: 13%">ધોરણ/વિષય</th>
                  <th style="padding: 8px 6px; border-right: 1px solid #312e81; width: 18%">પ્રકરણ / પાઠ</th>
                  <th style="padding: 8px 6px; border-right: 1px solid #312e81; width: 35%">શીખવવાનો મુદ્દો & અધ્યયન નિષ્પત્તિ</th>
                  <th style="padding: 8px 6px; border-right: 1px solid #312e81; width: 13%">સાધન</th>
                  <th style="padding: 8px 6px; width: 14%">ગૃહકાર્ય</th>
                </tr>
              </thead>
              <tbody>
                ${plan.rows.map((row, rIdx) => {
                  const bg = rIdx % 2 === 0 ? "#ffffff" : "#f8fafc";
                  const hasContent = !!(row.subject || row.chapter || row.topic);
                  const rowHeight = hasNotes ? "84px" : "90px";
                  return `
                    <tr style="background-color: ${bg}; border-bottom: 1px solid #e2e8f0; font-size: 11px; color: #1e293b; height: ${rowHeight};">
                      <td style="padding: 9px 4px; text-align: center; font-weight: bold; background-color: #eef2ff; border-right: 1px solid #1e1b4b; color: #1e1b4b; vertical-align: top;">${row.periodNo}</td>
                      <td style="padding: 9px 4px; text-align: center; font-weight: bold; border-right: 1px solid #1e1b4b; color: #0f172a; vertical-align: top;">
                        ${hasContent ? `
                          <div style="display: flex; flex-direction: column; align-items: center; gap: 2px; width: 100%; box-sizing: border-box;">
                            ${row.standard ? `<div style="font-size: 11px; font-weight: 800; color: #4338ca; line-height: 1.2;">ધોરણ ${escapeHtml(row.standard)}</div>` : ''}
                            <div style="font-size: 11.5px; font-weight: 800; color: #111827; line-height: 1.2;">${escapeHtml(row.subject)}</div>
                          </div>
                        ` : '<span style="color: #cbd5e1; font-weight: normal;">—</span>'}
                      </td>
                      <td style="padding: 9px 6px; border-right: 1px solid #1e1b4b; font-weight: 600; line-height: 1.2; vertical-align: top;">
                        ${row.chapter ? escapeHtml(row.chapter) : '<span style="color: #cbd5e1; font-weight: normal;">—</span>'}
                      </td>
                      <td style="padding: 9px 6px; border-right: 1px solid #1e1b4b; line-height: 1.2; vertical-align: top;">
                        ${row.topic ? `
                          <div style="font-weight: bold; color: #020617; margin-bottom: 4px;">${escapeHtml(row.topic)}</div>
                          ${row.learningOutcome ? `
                            <div style="font-size: 9.5px; color: #047857; border-top: 1px dashed #cbd5e1; padding-top: 4px; margin-top: 5px; line-height: 1.3;">
                              <strong style="font-weight: 800; color: #047857;">અધ્યયન નિષ્પત્તિ:</strong> ${escapeHtml(row.learningOutcome)}
                            </div>
                          ` : ''}
                        ` : '<span style="color: #cbd5e1; font-weight: normal;">—</span>'}
                      </td>
                      <td style="padding: 9px 4px; border-right: 1px solid #1e1b4b; font-weight: 500; vertical-align: top; text-align: center;">
                        ${row.teachingAid ? `
                          <div style="font-size: 11px; font-weight: bold; color: #b45309; line-height: 1.2;">
                            ${escapeHtml(row.teachingAid)}
                          </div>
                        ` : '<span style="color: #cbd5e1; font-weight: normal;">—</span>'}
                      </td>
                      <td style="padding: 9px 6px; background-color: #fffbeb; font-weight: 600; line-height: 1.2; vertical-align: top;">
                        ${row.homework ? `<div style="color: #78350f;">${escapeHtml(row.homework)}</div>` : '<span style="color: #cbd5e1; font-weight: normal;">—</span>'}
                      </td>
                    </tr>
                  `;
                }).join("")}
              </tbody>
            </table>
          </div>
      `;

    return `
      <div class="a4-page" style="font-family: 'Anek Gujarati', 'Inter', sans-serif; box-sizing: border-box; width: 210mm; height: 297mm; padding: 15mm; margin: 0 auto; background: white; page-break-after: always; position: relative;">
        <div>
          <!-- Header Portion with border style -->
          <div style="border: 4px solid #312e81; text-align: center; border-radius: 12px; margin-bottom: 12px; background-color: #f5f7ff; padding: 10px; position: relative;">
            <h2 style="font-size: 24px; font-weight: 800; color: #1e1b4b; margin: 0 0 4px 0;">દૈનિક આયોજન પોથી</h2>
            
            <div style="display: flex; align-items: center; justify-content: center; gap: 6px; font-size: 14px; font-weight: bold; color: #334155; margin: 0 0 4px 0; line-height: 1.2;">
              <span style="font-size: 12px; font-weight: 800; color: #4338ca;">શાળા:</span>
              <span>${escapeHtml(plan.meta.schoolName || "(શાળાનું નામ)")}</span>
            </div>
            
            <div style="display: flex; align-items: center; justify-content: center; gap: 4px; font-size: 12px; font-weight: bold; color: #64748b; margin: 0; line-height: 1.2;">
              <span>વિષય શિક્ષક:</span>
              <span style="color: #3730a3; font-weight: 800;">${escapeHtml(plan.meta.teacherName || "(નામ)")}</span>
            </div>
          </div>

          <!-- Date / Day Bar -->
          <div style="display: grid; grid-template-columns: 1.3fr 0.7fr; background-color: #1e1b4b; color: white; font-weight: 600; padding: 8px 16px; border-radius: 8px; margin-bottom: ${hasNotes ? "8px" : "10px"}; font-size: 13px;">
            <div>તારીખ: <span style="color: #f59e0b; font-weight: bold;">${escapeHtml(dateRangeDisplay)}</span></div>
            <div style="text-align: right;">વાર: <span style="color: #f59e0b; font-weight: bold;">${specialEvent && specialEvent.endDate && specialEvent.endDate !== specialEvent.startDate ? "ખાસ આયોજન" : escapeHtml(plan.meta.dayOfWeek || "—")}</span></div>
          </div>

          ${hasNotes ? `
            <!-- Compact top note for previous skipped day(s) -->
            <div style="background-color: #fffbeb; border: 1.5px solid #f59e0b; border-left: 5px solid #d97706; border-radius: 8px; padding: 6px 12px; margin-bottom: 8px; font-size: 11px; color: #78350f; font-weight: 800; line-height: 1.35;">
              <span style="color: #b45309; margin-right: 6px;">📌 અગાઉના દિવસની નોંધ:</span>
              ${plan.previousSkipNotes!.map((n) => escapeHtml(n)).join("  |  ")}
            </div>
          ` : ""}

          ${bodyHtml}
        </div>

        <!-- Footer signatures -->
        <div style="position: absolute; bottom: 15mm; left: 15mm; right: 15mm;">
          <div style="display: flex; justify-content: space-between; align-items: center; border-top: 1px solid #e2e8f0; padding-top: 8px; margin-bottom: 20px; font-size: 10px; color: #94a3b8;">
            <span>* સંયુક્ત દૈનિક પાઠ આયોજન અહેવાલ (પત્રક પેજ ${idx + 1})</span>
            <span>પત્રક આઈડી: LP-${escapeHtml(plan.date?.replace(/-/g, ""))}</span>
          </div>

          <div style="display: flex; justify-content: space-between; align-items: flex-end; padding: 0 10px;">
            <div style="text-align: center; width: 180px;">
              <div style="border-bottom: 1.5px solid #1e1b4b; width: 100%; margin-bottom: 6px;"></div>
              <p style="font-size: 11px; font-weight: bold; color: #1e293b; margin: 0 0 2px 0;">શિક્ષકની સહી</p>
              <p style="font-size: 10px; color: #4338ca; font-weight: bold; margin: 0;">${escapeHtml(plan.meta.teacherName)}</p>
            </div>
            <div style="text-align: center; width: 180px;">
              <div style="border-bottom: 1.5px solid #1e1b4b; width: 100%; margin-bottom: 6px;"></div>
              <p style="font-size: 11px; font-weight: bold; color: #1e293b; margin: 0 0 2px 0;">આચાર્યશ્રીની સહી</p>
              <p style="font-size: 10px; color: #64748b; margin: 0;">${escapeHtml(plan.meta.schoolName || "સરકારી શાળા")}</p>
            </div>
          </div>
        </div>
      </div>
    `;
  };

  const pagesHtml = plans.map((p, idx) => planRowsToHtml(p, idx)).join("");

  return `
    <!DOCTYPE html>
    <html lang="gu">
    <head>
      <meta charset="UTF-8">
      <title>${escapeHtml(titleText)}</title>
      <link rel="preconnect" href="https://fonts.googleapis.com">
      <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
      <link href="https://fonts.googleapis.com/css2?family=Anek+Gujarati:wght@400;500;600;700;800&family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
      <style>
        * {
          box-sizing: border-box;
          -webkit-print-color-adjust: exact !important;
          print-color-adjust: exact !important;
        }

        body {
          margin: 0;
          padding: 0;
          background-color: #0f172a;
          font-family: 'Anek Gujarati', 'Inter', sans-serif;
        }

        .no-print-bar {
          background: #1e1b4b;
          color: white;
          padding: 14px 24px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          border-bottom: 2px solid #4338ca;
          position: sticky;
          top: 0;
          z-index: 1000;
          box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.2);
        }

        .bar-title {
          font-size: 16px;
          font-weight: 800;
          color: #f59e0b;
        }

        .bar-desc {
          font-size: 11px;
          color: #c7d2fe;
          margin-top: 2px;
        }

        .print-btn {
          background: #f59e0b;
          color: #0f172a;
          border: none;
          padding: 10px 18px;
          border-radius: 8px;
          font-weight: 800;
          font-size: 13px;
          cursor: pointer;
          transition: background 0.15s;
          box-shadow: 0 2px 4px rgba(0,0,0,0.15);
          display: flex;
          align-items: center;
          gap: 6px;
        }

        .print-btn:hover {
          background: #fbbf24;
        }

        .document-container {
          padding: 20px 0;
          display: flex;
          flex-direction: column;
          gap: 30px;
        }

        @media print {
          body {
            background-color: white;
          }
          .no-print-bar {
            display: none !important;
          }
          .document-container {
            padding: 0;
            gap: 0;
          }
          .a4-page {
            box-shadow: none !important;
            border: none !important;
            margin: 0 !important;
            page-break-after: always;
          }
        }

        .a4-page {
          box-shadow: 0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1);
          border: 1px solid #cbd5e1;
          border-radius: 4px;
        }
      </style>
    </head>
    <body>
      <div class="no-print-bar">
        <div>
          <div class="bar-title">✨ આયોજન પત્રક વેક્ટર ફાઈલ (૧૦૦% સચોટ પ્રિન્ટ)</div>
          <div class="bar-desc">મોબાઈલ અને કોમ્પ્યુટરમાં બિલકુલ સાચું અને હાઈ-ક્વોલિટી પ્રિન્ટ મેળવવા તથા PDF બચાવવા નીચેનું બટન દબાવો.</div>
        </div>
        <button class="print-btn" onclick="window.print()">
          🖨️ PDF સેવ કરો / પ્રિન્ટ મેળવો
        </button>
      </div>

      <div class="document-container">
        ${pagesHtml}
      </div>
    </body>
    </html>
  `;
}

// Triggers direct download of jsPDF instance as a local browser download without opening any separate window or tab
export function downloadPdfDirectly(pdf: jsPDF, filename: string) {
  try {
    const rawBlob = pdf.output("blob");
    const blob = new Blob([rawBlob], { type: "application/pdf" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", filename);
    link.target = "_self";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  } catch (err) {
    console.warn("Direct download failed, using standard fallback", err);
    pdf.save(filename);
  }
}

// Converts HTML multi-page string into a PDF file and triggers instant download
export async function convertHtmlToPdfDirectly(htmlContent: string, filename: string, onProgress?: (pct: number) => void) {
  const container = document.createElement("div");
  container.style.position = "fixed";
  container.style.top = "-99999px";
  container.style.left = "-99999px";
  container.style.width = "794px";
  container.style.background = "#ffffff";
  container.style.zIndex = "-9999";
  container.innerHTML = htmlContent;

  const styleTag = document.createElement("style");
  styleTag.innerHTML = `
    * { box-sizing: border-box; font-family: 'Anek Gujarati', sans-serif !important; }
    .no-print-bar { display: none !important; }
    .a4-page { width: 794px !important; min-height: 1122px !important; margin: 0 !important; border: none !important; box-shadow: none !important; }
  `;
  container.appendChild(styleTag);
  document.body.appendChild(container);

  try {
    const pages = container.querySelectorAll<HTMLElement>(".a4-page");
    if (!pages || pages.length === 0) {
      throw new Error("No A4 pages found in content");
    }

    const pdf = new jsPDF({
      orientation: "portrait",
      unit: "mm",
      format: "a4",
      compress: true
    });

    const total = pages.length;

    for (let i = 0; i < total; i++) {
      if (onProgress) {
        onProgress(Math.floor(((i + 1) / total) * 100));
      }
      const pageEl = pages[i];
      const canvas = await html2canvas(pageEl, {
        scale: 2,
        useCORS: true,
        allowTaint: true,
        backgroundColor: "#ffffff",
        logging: false,
        imageTimeout: 15000,
        windowWidth: 794,
        windowHeight: 1123
      });

      const imgData = canvas.toDataURL("image/jpeg", 0.95);
      if (i > 0) {
        pdf.addPage("a4", "portrait");
      }
      pdf.addImage(imgData, "JPEG", 0, 0, 210, 297, undefined, "FAST");
    }

    downloadPdfDirectly(pdf, filename);
  } finally {
    if (document.body.contains(container)) {
      document.body.removeChild(container);
    }
  }
}

// Exports plans to CSV formatted file
export function exportPlansToCsv(plans: SavedLessonPlan[], filename: string) {
  const headers = [
    "તારીખ (Date)",
    "વાર (Day)",
    "તાસ નં (Period)",
    "ધોરણ (Standard)",
    "વિષય (Subject)",
    "પ્રકરણ / પાઠ (Chapter)",
    "મુદ્દો (Topic)",
    "અધ્યયન નિષ્પત્તિ (Learning Outcome)",
    "શૈક્ષણિક સાધન (Teaching Aid)",
    "ગૃહકાર્ય (Homework)",
    "સમય (Time)",
    "અગાઉના દિવસની નોંધ (Skip Notes)"
  ];

  const csvRows: string[][] = [headers];

  plans.forEach(plan => {
    const notesStr = (plan.previousSkipNotes || []).join(" | ").replace(/"/g, '""');
    const specialEvent = resolveSpecialEventForDisplay(plan);

    if (specialEvent) {
      const cat = EVENT_CATEGORY_LABELS[specialEvent.category] || "ખાસ નોંધ";
      const dateDisp = formatEventDateHeader(specialEvent).replace(/"/g, '""');
      csvRows.push([
        `"${dateDisp}"`,
        `"${plan.meta.dayOfWeek || ""}"`,
        `"-"`,
        `""`,
        `"${cat}"`,
        `"${specialEvent.title.replace(/"/g, '""')}"`,
        `"${dateDisp} — ${specialEvent.title.replace(/"/g, '""')}"`,
        `""`,
        `""`,
        `""`,
        `""`,
        `"${notesStr}"`
      ]);
      return;
    }

    plan.rows.forEach((row, rIdx) => {
      csvRows.push([
        `"${plan.date}"`,
        `"${plan.meta.dayOfWeek || ""}"`,
        `"${row.periodNo}"`,
        `"${row.standard || ""}"`,
        `"${row.subject.replace(/"/g, '""')}"`,
        `"${row.chapter.replace(/"/g, '""')}"`,
        `"${row.topic.replace(/"/g, '""')}"`,
        `"${(row.learningOutcome || "").replace(/"/g, '""')}"`,
        `"${(row.teachingAid || "").replace(/"/g, '""')}"`,
        `"${(row.homework || "").replace(/"/g, '""')}"`,
        `"${(row.teachingTime || "").replace(/"/g, '""')}"`,
        `"${rIdx === 0 ? notesStr : ""}"`
      ]);
    });
  });

  const csvString = "\uFEFF" + csvRows.map(r => r.join(",")).join("\n");
  const blob = new Blob([csvString], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
