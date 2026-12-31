"use client";
import React from "react";
import type { PpeUniformEntry } from "./extraTabsPhaseTwoTypes";

export function PpeUniformsTab({ entries, onAdd }: { entries: PpeUniformEntry[]; onAdd?: () => void }) {
  return (
    <div className="overflow-x-auto rounded-xl border">
      <table className="w-full text-right text-sm">
        <thead className="bg-slate-50">
          <tr>
            <th className="p-3">القسم / الموظف</th>
            <th className="p-3">الصنف</th>
            <th className="p-3">المقاس / المواصفة</th>
            <th className="p-3">تاريخ الصرف</th>
            <th className="p-3">الاستبدال القادم</th>
          </tr>
        </thead>
        <tbody>
          {entries.map((e) => (
            <tr key={e.id} className="border-t">
              <td className="p-3 font-medium">{e.employeeOrDept}</td>
              <td className="p-3">{e.itemName}</td>
              <td className="p-3">{e.sizeOrSpec}</td>
              <td className="p-3">{e.issuedAt}</td>
              <td className="p-3">{e.nextReplacementAt}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
