// 리모콘 풋터: 모든 페이지 맨 아래에 표시되는 외부 링크 모음 (브랜드 · 소셜 · 강의실 · 개발 도구 · AI 도구)
// 외부 사이트로 이동하는 <a> 링크만 둔다. 데이터 입출력(fetch)은 넣지 않는다.
"use client";

import Image from "next/image";
import { useState, type ReactNode } from "react";
import { Bot, ChevronDown, Mail, Scissors } from "lucide-react";
import logoNavyImage from "@/public/brand/logo/kwonsee-logo-navy.png";
import logoWhiteImage from "@/public/brand/logo/kwonsee-logo-white.png";
import { cn } from "@/lib/utils";
import { useMailStore } from "@/stores/mail-store";

const SOCIAL_LINKS = [
  {
    label: "YouTube",
    href: "https://www.youtube.com/channel/UC_V9iqfvpr73UT3VCfAqaFQ",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="size-5" aria-hidden="true">
        <rect x="2" y="5" width="20" height="14" rx="4" />
        <polygon points="10 9 15.5 12 10 15" fill="currentColor" stroke="none" />
      </svg>
    ),
  },
  {
    label: "Instagram",
    href: "https://www.instagram.com/kwonsee.ai/",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="size-5" aria-hidden="true">
        <rect x="3" y="3" width="18" height="18" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
      </svg>
    ),
  },
  {
    label: "Threads",
    href: "https://www.threads.com/@kwonsee.ai",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="size-5" aria-hidden="true">
        <circle cx="12" cy="12" r="4" />
        <path d="M16 8v5a3 3 0 0 0 6 0v-1a10 10 0 1 0-4 8" />
      </svg>
    ),
  },
  {
    label: "X",
    href: "https://x.com/kwonsee_ai",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="size-5" aria-hidden="true">
        <path d="M4 4h3.8l12.2 16h-3.8L4 4Z" />
        <path d="M18.5 4 5.5 20" />
      </svg>
    ),
  },
];

// icon이 있으면 그 아이콘을, 없으면 domain의 파비콘을 보여준다.
type ToolLink = { label: string; href: string; domain?: string; icon?: ReactNode };

const AI_TOOLS: ToolLink[] = [
  { label: "ChatGPT", href: "https://chatgpt.com/", domain: "chatgpt.com" },
  { label: "Claude", href: "https://claude.ai/", domain: "claude.ai" },
  { label: "Gemini", href: "https://gemini.google.com/", domain: "gemini.google.com" },
  { label: "Grok", href: "https://grok.com/", domain: "grok.com" },
  { label: "Hugging Face", href: "https://huggingface.co/", domain: "huggingface.co" },
  { label: "Higgsfield", href: "https://higgsfield.ai/", domain: "higgsfield.ai" },
  { label: "Ollama", href: "https://ollama.com/", domain: "ollama.com" },
];

const DEV_TOOLS: ToolLink[] = [
  { label: "GitHub", href: "https://github.com/", domain: "github.com" },
  { label: "Cloudflare", href: "https://www.cloudflare.com/", domain: "cloudflare.com" },
  { label: "Vercel", href: "https://vercel.com/", domain: "vercel.com" },
  { label: "Next.js", href: "https://nextjs.org/", domain: "nextjs.org" },
  { label: "Neon", href: "https://neon.com/", domain: "neon.com" },
  { label: "Supabase", href: "https://supabase.com/", domain: "supabase.com" },
  { label: "Docker", href: "https://www.docker.com/", domain: "docker.com" },
  { label: "Kubernetes", href: "https://kubernetes.io/", domain: "kubernetes.io" },
  { label: "AWS", href: "https://aws.amazon.com/", domain: "aws.amazon.com" },
];

const CLASS_LINKS: ToolLink[] = [
  {
    label: "내비서",
    href: "https://www.naebiseo.com/",
    icon: <Bot className="size-5" strokeWidth={1.75} />,
  },
  {
    label: "랭테일러",
    href: "https://langtailor.com/",
    icon: <Scissors className="size-5" strokeWidth={1.75} />,
  },
];

const LINK_GROUPS: { title: string; links: ToolLink[] }[] = [
  { title: "강의실", links: CLASS_LINKS },
  { title: "개발 도구", links: DEV_TOOLS },
  { title: "AI 도구", links: AI_TOOLS },
];

export function RemoteFooter() {
  const openMail = useMailStore((state) => state.setOpen);
  // 누르거나 키보드로 연 묶음. 마우스를 올렸을 때는 CSS(group-hover)로 보여 준다.
  const [openGroup, setOpenGroup] = useState<string | null>(null);

  return (
    <footer aria-label="리모콘" className="mt-auto border-t border-border bg-muted/40">
      <div className="mx-auto grid w-full max-w-5xl gap-x-8 gap-y-6 px-4 py-8 sm:grid-cols-2 sm:px-6 lg:grid-cols-[1.1fr_1fr_1fr_1.1fr]">
        <div className="flex flex-col gap-4">
          {/* 로고 그림 왼쪽의 빈 여백만큼 당겨 아래 아이콘과 줄을 맞춘다. */}
          <Image src={logoNavyImage} alt="KWONSEE" className="-ml-1.5 h-12 w-auto max-w-none self-start dark:hidden" />
          <Image src={logoWhiteImage} alt="KWONSEE" className="-ml-1.5 hidden h-12 w-auto max-w-none self-start dark:block" />

          <nav aria-label="소셜 링크" className="flex items-center gap-3">
            {SOCIAL_LINKS.map((item) => (
              <a
                key={item.label}
                href={item.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={item.label}
                title={item.label}
                className="text-foreground/60 transition-colors hover:text-foreground"
              >
                {item.icon}
              </a>
            ))}
            <button
              type="button"
              aria-label="메일 보내기"
              title="메일 보내기"
              onClick={() => openMail(true)}
              className="cursor-pointer text-foreground/60 transition-colors hover:text-foreground"
            >
              <Mail className="size-5" strokeWidth={1.75} />
            </button>
          </nav>

          <p className="text-xs text-foreground/60">© KWONSEE</p>
        </div>

        {/* 목록 자리를 미리 비워 두어 커서를 올려도 화면이 움직이지 않는다. 휴대폰에서는 자리를 비우지 않고 누르면 펼친다.
            빈 자리에 커서가 있을 때는 열리지 않도록 제목과 보이는 목록만 커서에 반응한다. */}
        {LINK_GROUPS.map((group) => {
          const isOpen = openGroup === group.title;
          return (
            <nav
              key={group.title}
              aria-label={group.title}
              className="group pointer-events-none"
              onPointerLeave={(event) => {
                if (event.pointerType === "mouse") setOpenGroup(null);
              }}
              onKeyDown={(event) => {
                if (event.key === "Escape") setOpenGroup(null);
              }}
            >
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={(event) => {
                  setOpenGroup(isOpen ? null : group.title);
                  // 휴대폰에서 펼친 목록이 화면 아래로 숨지 않게 한다.
                  const list = event.currentTarget.nextElementSibling;
                  if (!isOpen) requestAnimationFrame(() => list?.scrollIntoView({ block: "nearest" }));
                }}
                className="pointer-events-auto -ml-2 inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-2 text-sm font-semibold hover:bg-muted"
              >
                {group.title}
                <ChevronDown className="size-4 text-foreground/60" aria-hidden="true" />
              </button>
              <ul
                className={cn(
                  "pointer-events-auto grid w-max gap-x-4 gap-y-2.5 pt-1",
                  group.links.length > 5 && "grid-cols-[auto_auto]",
                  !isOpen &&
                    "invisible opacity-0 transition-opacity group-hover:visible group-hover:opacity-100 max-sm:hidden max-sm:group-hover:grid",
                )}
              >
              {group.links.map((tool) => (
                <li key={tool.label}>
                  <a
                    href={tool.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2.5 text-sm text-foreground/70 transition-colors hover:text-foreground"
                  >
                    {tool.icon ?? (
                      <Image
                        src={`https://www.google.com/s2/favicons?domain=${tool.domain}&sz=64`}
                        alt=""
                        width={20}
                        height={20}
                        unoptimized
                        className="size-5 rounded"
                      />
                    )}
                    <span>{tool.label}</span>
                  </a>
                </li>
              ))}
              </ul>
            </nav>
          );
        })}
      </div>
    </footer>
  );
}
