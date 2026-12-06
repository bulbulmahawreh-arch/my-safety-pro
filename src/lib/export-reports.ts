import { SafetyRecord, ClinicEmergencyEntry } from '../types/safety';

function escapeCsvField(value: string | number | undefined): string {
  const str = String(value ?? '').replace(/"/g, '""');
  return `"${str}"`;
}

export function exportSafetyRecordsToCsv(records: SafetyRecord[], filename = 'safety-records.csv'): void {
  const headers = [
    'Reference Code',
    'Created At',
    'Zone Name',
    'Hazard Title',
    'Severity',
    'Status',
    'Corrective Action',
  ];

  const rows = records.map((r) =>
    [
      escapeCsvField(r.referenceCode),
      escapeCsvField(r.createdAt),
      escapeCsvField(r.zoneName),
      escapeCsvField(r.hazardTitle),
      escapeCsvField(r.severity),
      escapeCsvField(r.status),
      escapeCsvField(r.correctiveAction),
    ].join(',')
  );

  const csvContent = '\uFEFF' + [headers.map(escapeCsvField).join(','), ...rows].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  triggerDownload(blob, filename);
}

export function exportClinicLogsToCsv(logs: ClinicEmergencyEntry[], filename = 'clinic-emergency-logs.csv'): void {
  const headers = [
    'Case Code',
    'Created At',
    'Incident Type',
    'Location Zone',
    'Summary',
    'First Aid Given',
    'Status',
  ];

  const rows = logs.map((item) =>
    [
      escapeCsvField(item.caseCode),
      escapeCsvField(item.createdAt),
      escapeCsvField(item.incidentType),
      escapeCsvField(item.locationZone),
      escapeCsvField(item.summary),
      escapeCsvField(item.firstAidGiven),
      escapeCsvField(item.status),
    ].join(',')
  );

  const csvContent = '\uFEFF' + [headers.map(escapeCsvField).join(','), ...rows].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  triggerDownload(blob, filename);
}

export function exportPrintablePdfReport(
  title: string,
  subtitle: string,
  headers: string[],
  rows: string[][]
): void {
  const printWindow = window.open('', '_blank', 'width=960,height=700');
  if (!printWindow) {
    alert('يرجى السماح بالنوافذ المنبثقة (Pop-ups) لتصدير التقرير بصيغة PDF.');
    return;
  }

  const tableHeaderHtml = headers.map((h) => `<th>${escapeHtml(h)}</th>`).join('');
  const tableRowsHtml = rows
    .map((row) => `<tr>${row.map((cell) => `<td>${escapeHtml(cell)}</td>`).join('')}</tr>`)
    .join('');

  const html = `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(title)}</title>
  <style>
    body { font-family: 'Segoe UI', Tahoma, Arial, sans-serif; margin: 28px; color: #1e293b; direction: rtl; }
    .header { border-bottom: 2px solid #0f172a; padding-bottom: 12px; margin-bottom: 20px; }
    h1 { margin: 0 0 6px 0; font-size: 22px; color: #0f172a; }
    .meta { font-size: 13px; color: #475569; }
    table { width: 100%; border-collapse: collapse; margin-top: 12px; font-size: 13px; }
    th, td { border: 1px solid #cbd5e1; padding: 8px 10px; text-align: right; vertical-align: top; }
    th { background-color: #f1f5f9; font-weight: 700; color: #0f172a; }
    tr:nth-child(even) { background-color: #f8fafc; }
    .footer { margin-top: 24px; font-size: 12px; color: #64748b; text-align: left; }
    @media print { .no-print { display: none; } }
  </style>
</head>
<body>
  <div class="header">
    <h1>${escapeHtml(title)}</h1>
    <div class="meta">${escapeHtml(subtitle)} — تاريخ التصدير: ${new Date().toLocaleString('ar-JO')}</div>
  </div>
  <table>
    <thead><tr>${tableHeaderHtml}</tr></thead>
    <tbody>${tableRowsHtml}</tbody>
  </table>
  <div class="footer">My Safety Pro — تقرير نظام السلامة والعيادة والطوارئ</div>
  <script>
    window.onload = function () {
      setTimeout(function () { window.print(); }, 250);
    };
  </script>
</body>
</html>`;

  printWindow.document.open();
  printWindow.document.write(html);
  printWindow.document.close();
}

function escapeHtml(text: string): string {
  return String(text ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
