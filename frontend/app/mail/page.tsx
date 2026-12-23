// 메일 관리 (/mail): 사무실의 메일 관리자 캐릭터 카드에서 들어온다. [메일 목록](기본)·[메일 쓰기]는 MailManager 가 백엔드(/mail/list, /send-email)를 거쳐 처리한다.

import { ArrowLeft, Inbox, Paperclip, Send } from "lucide-react";
import Link from "next/link";
import { AdminGate } from "@/components/admin-gate";
import { MailManager } from "@/components/mail-manager";
import { PixelCharacter, SPRITE_HEIGHT, SPRITE_WIDTH } from "@/components/pixel-character";

const MAIL_INFO = [
  { icon: Inbox, label: "받는 주소", value: "sky@kwonsee.com" },
  { icon: Send, label: "발송 방식", value: "백엔드 → Resend" },
  { icon: Paperclip, label: "첨부파일", value: "최대 3개 · 파일당 10MB" },
];

export default function MailPage() {
  return (
    <AdminGate>
      <main className="flex-1 break-keep bg-neutral-950 px-4 py-8 text-neutral-100 sm:px-6">
        <div className="mx-auto max-w-4xl space-y-6">
          <Link href="/admin" className="inline-flex items-center gap-1 text-sm text-neutral-400 hover:text-amber-300">
            <ArrowLeft className="size-4" aria-hidden="true" />
            라운지로 돌아가기
          </Link>

          <section
            aria-label="메일 관리자"
            className="grid gap-6 rounded-2xl border border-amber-200/15 bg-neutral-900/70 p-5 sm:grid-cols-[10rem_1fr]"
          >
            {/* 라운지 운영실의 메일 관리자와 같은 픽셀 캐릭터 (옷 색 = 운영실 색) */}
            <div className="overflow-hidden rounded-xl border border-amber-300/40 bg-neutral-900">
              <div className="flex aspect-[4/5] items-center justify-center bg-gradient-to-b from-amber-500/20 to-neutral-900">
                <svg viewBox={`0 0 ${SPRITE_WIDTH} ${SPRITE_HEIGHT}`} className="h-[108px] w-24" aria-hidden="true">
                  <PixelCharacter character="mail" shirt="#5d9446" />
                </svg>
              </div>
              <div className="border-t border-amber-200/15 px-3 py-2">
                <p className="text-sm font-bold text-amber-300">메일 관리자</p>
                <p className="text-xs text-neutral-400">운영실 · 메일 관리</p>
              </div>
            </div>

            <div className="flex flex-col">
              <p className="text-[11px] font-bold tracking-widest text-amber-300">OPERATIONS · MAIL</p>
              <p className="mt-1 text-2xl font-bold">메일 관리자</p>
              <p className="mt-3 rounded-xl border border-amber-200/20 bg-neutral-950/60 px-4 py-2 text-sm text-neutral-300">
                “문의 메일은 제가 kwonsee에게 바로 전해 드릴게요.”
              </p>

              <dl className="mt-5 grid gap-3 sm:grid-cols-3">
                {MAIL_INFO.map((item) => (
                  <div key={item.label} className="rounded-xl border border-amber-200/15 bg-neutral-950/60 p-3">
                    <dt className="flex items-center gap-1.5 text-xs text-neutral-400">
                      <item.icon className="size-3.5" aria-hidden="true" />
                      {item.label}
                    </dt>
                    <dd className="mt-1 text-sm font-semibold">{item.value}</dd>
                  </div>
                ))}
              </dl>

            </div>
          </section>

          <MailManager />
        </div>
      </main>
    </AdminGate>
  );
}
