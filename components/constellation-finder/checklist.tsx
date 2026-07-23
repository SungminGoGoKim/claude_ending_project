"use client";

import { Checkbox } from "@/components/ui/checkbox";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { OBSERVATION_CHECKLIST } from "@/config/checklist";

/** 관측 준비물 체크리스트 (S1-7) */
export function Checklist() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>관측 준비물</CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="flex flex-col gap-3">
          {OBSERVATION_CHECKLIST.map((item) => (
            <li key={item.id} className="flex items-center gap-3">
              <Checkbox id={`chk-${item.id}`} />
              <label htmlFor={`chk-${item.id}`} className="text-sm">
                {item.label}
              </label>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
