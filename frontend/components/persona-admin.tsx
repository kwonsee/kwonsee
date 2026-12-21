// 페르소나 관리: 사주 서버 상태를 백엔드(GET /persona/status)를 거쳐 확인해 보여준다.
"use client";

import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, RefreshCw } from "lucide-react";
import Link from "next/link";
import { PixelCharacter, SPRITE_HEIGHT, SPRITE_WIDTH } from "@/components/pixel-character";
import { Button } from "@/components/ui/button";
import { apiUrl } from "@/lib/api";

// 백엔드 페이로드 형식 (backend/launcher/persona/model/persona_model.py 의 PersonaModel)
type PersonaModel = { ok: boolean };

type StatusResult = { online: boolean; message: string };

async function loadStatus(): Promise<StatusResult> {
  try {
    const response = await fetch(apiUrl("/persona/status"));
    const payload: (Partial<PersonaModel> & { detail?: unknown }) | null = await response.json().catch(() => null);
    if (response.ok && payload?.ok === true) return { online: true, message: "사주 서버가 정상 응답합니다." };
    return {
      online: false,
      message: typeof payload?.detail === "string" ? payload.detail : "사주 서버 상태를 확인하지 못했습니다.",
    };
  } catch {
    return { online: false, message: "백엔드에 연결할 수 없습니다." };
  }
}

export function PersonaAdmin() {
  // null 이면 확인 중이다.
  const [result, setResult] = useState<StatusResult | null>(null);

  useEffect(() => {
    let ignore = false;
    void loadStatus().then((next) => {
      if (!ignore) setResult(next);
    });
    return () => {
      ignore = true;
    };
  }, []);

  async function refresh() {
    setResult(null);
    setResult(await loadStatus());
  }

  const dotClass = result === null ? "bg-neutral-500" : result.online ? "bg-emerald-400" : "bg-red-400";
  const statusLabel = result === null ? "확인 중" : result.online ? "연결됨" : "연결 안 됨";

  return (
    <main className="flex-1 break-keep bg-neutral-950 px-4 py-8 text-neutral-100 sm:px-6">
      <div className="mx-auto max-w-4xl space-y-6">
        <Link href="/admin" className="inline-flex items-center gap-1 text-sm text-neutral-400 hover:text-amber-300">
          <ArrowLeft className="size-4" aria-hidden="true" />
          관리자 사무실로 돌아가기
        </Link>

        <section className="flex items-center gap-5 rounded-2xl border border-amber-200/15 bg-neutral-900/70 p-5">
          <svg viewBox={`0 0 ${SPRITE_WIDTH} ${SPRITE_HEIGHT}`} className="h-[108px] w-24 shrink-0" aria-hidden="true">
            <PixelCharacter character="persona" shirt="#e0633f" />
          </svg>
          <div>
            <p className="text-xs text-amber-200/70">상담실</p>
            <h1 className="text-2xl font-bold text-amber-300">페르소나</h1>
            <p className="mt-1 text-sm text-neutral-400">사주 서비스를 관리합니다.</p>
          </div>
        </section>

        <section
          aria-labelledby="saju-status-title"
          className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-amber-200/15 bg-neutral-900/70 p-5"
        >
          <div>
            <h2 id="saju-status-title" className="font-bold text-amber-300">
              사주 서버
            </h2>
            <div aria-live="polite">
              <p className="mt-2 flex items-center gap-2 font-semibold">
                <span className={`size-2.5 rounded-full ${dotClass}`} aria-hidden="true" />
                {statusLabel}
              </p>
              {result && <p className="mt-1 text-sm text-neutral-400">{result.message}</p>}
            </div>
          </div>
          <div className="flex gap-2">
            <Button variant="secondary" onClick={refresh} disabled={result === null}>
              <RefreshCw aria-hidden="true" />
              다시 확인
            </Button>
            <Button asChild variant="secondary">
              <Link href="/saju">
                사주 페이지
                <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
          </div>
        </section>
      </div>
    </main>
  );
}
