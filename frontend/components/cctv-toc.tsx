// 서울 CCTV 목차: 버튼으로 열고 닫는다. 내용이 있는 섹션만 링크로 열고, 아직 없는 섹션은 흐리게 잠근다.
"use client";

import { MenuIcon, XIcon } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";

const SECTION_GROUPS = [
  {
    title: "데이터 준비",
    sections: [
      { id: 1, label: "데이터 수집" },
      { id: 2, label: "데이터 탐색" },
      { id: 3, label: "Geocoding API 실습 (선택)" },
    ],
  },
  {
    title: "데이터 분석 및 설계",
    sections: [
      { id: 4, label: "데이터 진단 및 전처리" },
      { id: 5, label: "자치구별 지표 비교" },
      { id: 6, label: "프로젝트 아키텍처" },
    ],
  },
  {
    title: "최적화 및 시각화",
    sections: [
      { id: 7, label: "추천 디자인 패턴" },
      { id: 8, label: "Strategy 패턴에 추가할 최적화 알고리즘" },
      { id: 9, label: "지도 시각화" },
    ],
  },
];

// 내용이 있는 섹션 번호. 페이지의 id="section-번호" 로 이동한다.
const READY_SECTIONS = [1, 2, 3, 4, 5, 6, 7, 8, 9];

export function CctvToc() {
  const [open, setOpen] = useState(true);

  return (
    <div className="mb-5 mt-3">
      <div className="flex justify-end">
        <Button type="button" onClick={() => setOpen((prev) => !prev)} aria-expanded={open}>
          {open ? <XIcon /> : <MenuIcon />}
          {open ? "목차 닫기" : "목차 보기"}
        </Button>
      </div>
      {open && (
        <nav
          aria-label="목차"
          className="mt-3 grid gap-4 rounded-2xl border border-border bg-card p-4 text-card-foreground md:grid-cols-3"
        >
          {SECTION_GROUPS.map((group) => (
            <div key={group.title}>
              <p className="px-2 text-sm font-semibold">{group.title}</p>
              <ul className="mt-2">
                {group.sections.map((section) => (
                  <li key={section.id}>
                    {READY_SECTIONS.includes(section.id) ? (
                      <a
                        href={`#section-${section.id}`}
                        className="flex gap-3 rounded-lg bg-foreground/10 px-2 py-2 text-sm font-semibold hover:bg-foreground/15"
                      >
                        <span>0{section.id}</span>
                        {section.label}
                      </a>
                    ) : (
                      <span title="준비 중" className="flex cursor-not-allowed gap-3 rounded-lg px-2 py-2 text-sm text-foreground/50">
                        <span>0{section.id}</span>
                        {section.label}
                        <span className="sr-only">(준비 중)</span>
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      )}
    </div>
  );
}
