interface PrintReportFooterProps {
  preparedBy?: string;
  safetyReviewer?: string;
  approvedBy?: string;
  referenceCode?: string;
}

export function PrintReportFooter({
  preparedBy = '\u0645\u064f\u0639\u062f \u0627\u0644\u062a\u0642\u0631\u064a\u0631',
  safetyReviewer = '\u0645\u0633\u0624\u0648\u0644 \u0627\u0644\u0633\u0644\u0627\u0645\u0629 \u0648\u0627\u0644\u0635\u062d\u0629 \u0627\u0644\u0645\u0647\u0646\u064a\u0629',
  approvedBy = '\u0627\u0644\u0627\u0639\u062a\u0645\u0627\u062f \u0627\u0644\u0625\u062f\u0627\u0631\u064a',
  referenceCode = 'v1.0-audit-ready',
}: PrintReportFooterProps) {
  return (
    <div
      dir="rtl"
      className="mt-6 hidden border-t-2 border-slate-800 pt-3 text-xs text-slate-800 print:block"
    >
      <div className="grid grid-cols-3 gap-4">
        <div className="border border-slate-400 p-2">
          <div className="font-bold">{preparedBy}</div>
          <div className="mt-6 text-[11px] text-slate-500">{'\u0627\u0644\u062a\u0648\u0642\u064a\u0639 / \u0627\u0644\u062a\u0627\u0631\u064a\u062e'}</div>
        </div>
        <div className="border border-slate-400 p-2">
          <div className="font-bold">{safetyReviewer}</div>
          <div className="mt-6 text-[11px] text-slate-500">{'\u0627\u0644\u062a\u0648\u0642\u064a\u0639 / \u0627\u0644\u062a\u0627\u0631\u064a\u062e'}</div>
        </div>
        <div className="border border-slate-400 p-2">
          <div className="font-bold">{approvedBy}</div>
          <div className="mt-6 text-[11px] text-slate-500">{'\u0627\u0644\u062a\u0648\u0642\u064a\u0639 / \u0627\u0644\u062a\u0627\u0631\u064a\u062e'}</div>
        </div>
      </div>
      <div className="mt-2 text-left text-[10px] text-slate-500">
        {'\u0627\u0644\u0645\u0631\u062c\u0639'}: {referenceCode}
      </div>
    </div>
  );
}