'use client';

import React, { useEffect, useState } from 'react';
import type { DispenseResult } from '@/types/clinic';

const normalizeDigits = (val: string) => val.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660));

interface ClinicDispensePanelProps {
  defaultVisitId?: string;
  onDispensed?: (result: DispenseResult) => void;
}

export function ClinicDispensePanel({
  defaultVisitId = '',
  onDispensed,
}: ClinicDispensePanelProps) {
  const [visitId, setVisitId] = useState(defaultVisitId);
  const [itemName, setItemName] = useState('');
  const [qty, setQty] = useState<number>(1);
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  useEffect(() => {
    setVisitId(defaultVisitId);
  }, [defaultVisitId]);

  async function handleDispense(e: React.FormEvent) {
    e.preventDefault();
    const cleanVisitId = visitId.trim();
    const cleanItemName = itemName.trim();
    const cleanQty = Number(normalizeDigits(String(qty)).trim());

    if (!cleanVisitId || !cleanItemName || !Number.isFinite(cleanQty) || cleanQty <= 0) {
      setFeedback({
        type: 'error',
        text: 'أدخل رقم الزيارة واسم الصنف وكمية صحيحة أكبر من صفر.',
      });
      return;
    }

    setLoading(true);
    setFeedback(null);

    try {
      const res = await fetch('/api/clinic/visits/dispense', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          visitId: cleanVisitId,
          items: [{ itemName: cleanItemName, qty: cleanQty }],
        }),
      });

      const rawText = await res.text();
      let data: DispenseResult = { ok: false };
      try {
        data = rawText ? (JSON.parse(rawText) as DispenseResult) : { ok: false };
      } catch {
        data = {
          ok: false,
          error: rawText.slice(0, 180) || `استجابة غير متوقعة (${res.status}).`,
        };
      }

      if (res.ok && data.ok) {
        setFeedback({
          type: 'success',
          text: `تم صرف ${cleanQty} من ${cleanItemName} وفق FEFO بنجاح.`,
        });
        onDispensed?.(data);
      } else if (res.status === 409 && data.details?.code === 'P0001') {
        setFeedback({
          type: 'error',
          text: `نقص في المخزون الصالح لـ ${data.itemName ?? cleanItemName}: ${data.error ?? 'لا يوجد رصيد كافٍ'}.`,
        });
      } else {
        setFeedback({
          type: 'error',
          text: data.error ?? `تعذّر إتمام الصرف (رمز ${res.status}).`,
        });
      }
    } catch {
      setFeedback({
        type: 'error',
        text: 'تعذّر الاتصال بخدمة الصرف.',
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleDispense} className="space-y-4 rounded-xl border p-4" dir="rtl">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold">{'صرف مستلزمات وفق FEFO'}</h3>
        <span className="text-sm text-muted-foreground">{'الأقرب انتهاءً أولاً'}</span>
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        <input
          type="text"
          aria-label="معرّف الزيارة"
          placeholder="UUID"
          value={visitId}
          onChange={(e) => setVisitId(e.target.value)}
          className="rounded-lg border px-3 py-2 text-sm"
        />
        <input
          type="text"
          aria-label="اسم الصنف"
          placeholder="Test-Gauze"
          value={itemName}
          onChange={(e) => setItemName(e.target.value)}
          className="rounded-lg border px-3 py-2 text-sm"
        />
        <input
          type="number"
          aria-label="الكمية"
          min={1}
          step={1}
          value={qty}
          onChange={(e) => { const n = Number(normalizeDigits(e.target.value).trim()); setQty(Number.isFinite(n) ? n : 0); }}
          className="rounded-lg border px-3 py-2 text-sm"
        />
      </div>

      <button
        type="submit"
        disabled={loading}
        className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
      >
        {loading ? 'جاري الصرف...' : 'تأكيد الصرف (FEFO)'}
      </button>

      {feedback && (
        <div
          role="status"
          className={`rounded-lg border px-3 py-2 text-sm ${
            feedback.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-amber-200 bg-amber-50 text-amber-900'
          }`}
        >
          {feedback.text}
        </div>
      )}
    </form>
  );
}