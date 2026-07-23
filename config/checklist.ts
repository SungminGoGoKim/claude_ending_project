// 관측 준비물 정적 목록 (S1-7)
export interface ChecklistItem {
  id: string;
  label: string;
}

export const OBSERVATION_CHECKLIST: ChecklistItem[] = [
  { id: "warm-clothes", label: "방한복·담요 (밤엔 기온이 크게 떨어집니다)" },
  { id: "red-light", label: "빨간 불빛 손전등 (암순응 유지)" },
  { id: "seat", label: "방석·돗자리 또는 접이식 의자" },
  { id: "star-map", label: "성도 또는 별자리 앱" },
  { id: "binoculars", label: "쌍안경 (어두운 대상 관측용)" },
  { id: "hot-drink", label: "따뜻한 음료·간식" },
  { id: "power", label: "보조배터리 (추위에 배터리가 빨리 닳습니다)" },
  { id: "bug-spray", label: "여름철 모기 기피제" },
];
