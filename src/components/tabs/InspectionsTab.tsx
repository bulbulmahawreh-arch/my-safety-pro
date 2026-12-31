"use client";
import React, { useState } from "react";
import type { InspectionEntry } from "./extraTabsTypes";

interface Props {
  items: InspectionEntry[];
  onAdd: (entry: InspectionEntry) => void;
}

export function InspectionsTab({ items, onAdd }: Props) {
  const [assetName, setAssetName] = useState("");
  const [inspectionType, setInspectionType] = useState("دوري");
  const [zone, setZone] = useState("");
  const [extraNotes, setExtraNotes] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!assetName.trim()) return;
    onAdd({
      id: `INSP-${Date.now().toString().slice(-5)}`,
      assetName: assetName.trim(),
      inspectionType,
      zone: zone.trim() || "عام",
      status: "Pass",
      extraNotes: extraNotes.trim() || undefined,
      inspectedAt: new Date().toISOString().slice(0, 10),
    });
    setAssetName("");
    setExtraNotes("");
  };

  return (
    <div className="space-y-4">
      <form onSubmit={handleSubmit} className="grid gap-3 rounded-xl border border-indigo-200 bg-indigo-50/40 p-4 md:grid-cols-4">
        <input className="rounded-lg border px-3 py-2 text-sm" placeholder="اسم المعدة / المنطقة" value={assetName} onChange={(e) => setAssetName(e.target.value)} />
        <select className="rounded-lg border px-3 py-2 text-sm" value={inspectionType} onChange={(e) => setInspectionType(e.target.value)}>
          <option value="دوري">فحص دوري</option>
          <option value="طارئ">فحص طارئ</option>
          <option value="استلام">فحص استلام</option>
        </select>
        <input className="rounded-lg border px-3 py-2 text-sm" placeholder="الموقع / القسم" value={zone} onChange={(e) => setZone(e.target.value)} />
        <div className="flex gap-2">
          <input className="w-full rounded-lg border px-3 py-2 text-sm" placeholder="ملاحظات إضافية" value={extraNotes} onChange={(e) => setExtraNotes(e.target.value)} />
          <button type="submit" className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white">إضافة</button>
        </div>
      </form>
      <div className="overflow-x-auto rounded-xl border">
        <table className="w-full text-right text-sm">
          <thead className="bg-slate-50">
            <tr><th className="p-3">المعرف</th><th className="p-3">المعدة</th><th className="p-3">النوع</th><th className="p-3">الموقع</th><th className="p-3">ملاحظات</th><th className="p-3">التاريخ</th></tr>
          </thead>
          <tbody>
            {items.map((r) => (
              <tr key={r.id} className="border-t">
                <td className="p-3 font-mono">{r.id}</td><td className="p-3">{r.assetName}</td><td className="p-3">{r.inspectionType}</td>
                <td className="p-3">{r.zone}</td><td className="p-3">{r.extraNotes ?? "—"}</td><td className="p-3">{r.inspectedAt}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
