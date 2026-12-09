// 리모콘 내비게이션: 모든 페이지에서 왼쪽에 고정 표시되는 외부 링크 모음
// 외부 사이트로 이동하는 <a> 링크만 둔다. 데이터 입출력(fetch)은 넣지 않는다.
"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { Bot, CodeXml, GraduationCap, Home, Mail, Scissors } from "lucide-react";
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

type MenuKey = "class" | "ai" | "dev";

function RemoteMenu({
  title,
  icon,
  links,
  open,
  onOpenChange,
}: {
  title: string;
  icon: ReactNode;
  links: ToolLink[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <div
      className="relative"
      onMouseEnter={() => onOpenChange(true)}
      onMouseLeave={() => onOpenChange(false)}
    >
      <button
        type="button"
        aria-label={title}
        title={title}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => onOpenChange(!open)}
        className={`inline-flex size-8 sm:size-9 cursor-pointer items-center justify-center rounded-xl transition-colors hover:bg-muted hover:text-foreground ${
          open ? "bg-muted text-foreground ring-1 ring-foreground/40" : "text-foreground/65"
        }`}
      >
        {icon}
      </button>

      {open && (
        <div className="absolute bottom-full left-0 pb-3 sm:bottom-auto sm:left-full sm:top-0 sm:pb-0 sm:pl-4">
          <div
            role="menu"
            aria-label={title}
            className="w-52 rounded-2xl border border-border bg-popover p-3 text-popover-foreground shadow-[0_4px_24px_rgba(0,0,0,0.12)]"
          >
            <p className="px-2 pb-2 text-xs font-medium text-foreground/60">{title}</p>
            {links.map((tool) => (
              <a
                key={tool.label}
                role="menuitem"
                href={tool.href}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => onOpenChange(false)}
                className="flex items-center gap-3 rounded-lg px-2 py-2 text-sm text-foreground/85 transition-colors hover:bg-muted hover:text-foreground"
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
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function RemoteNav() {
  const isHome = usePathname() === "/";
  const openMail = useMailStore((state) => state.setOpen);
  const [openMenu, setOpenMenu] = useState<MenuKey | null>(null);

  useEffect(() => {
    if (!openMenu) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpenMenu(null);
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [openMenu]);

  function menuProps(key: MenuKey) {
    return {
      open: openMenu === key,
      onOpenChange: (next: boolean) =>
        setOpenMenu((current) => (next ? key : current === key ? null : current)),
    };
  }

  return (
    <aside
      aria-label="리모콘"
      className="fixed inset-x-3 bottom-3 z-50 flex h-14 flex-row items-center justify-between rounded-3xl border border-border bg-background px-3 shadow-[0_4px_24px_rgba(0,0,0,0.08)] sm:inset-x-auto sm:bottom-4 sm:left-4 sm:top-4 sm:h-auto sm:w-14 sm:flex-col sm:px-0 sm:py-4"
    >
      <nav aria-label="메뉴" className="flex items-center gap-1 sm:flex-col sm:gap-4">
        <Link
          href="/"
          aria-label="홈"
          title="홈"
          className={`inline-flex size-8 sm:size-9 items-center justify-center rounded-xl transition-colors hover:bg-muted hover:text-foreground ${
            isHome ? "bg-muted text-foreground" : "text-foreground/65"
          }`}
        >
          <Home className="size-5" strokeWidth={1.75} />
        </Link>

        <RemoteMenu
          title="강의실"
          icon={<GraduationCap className="size-5" strokeWidth={1.75} />}
          links={CLASS_LINKS}
          {...menuProps("class")}
        />

        <RemoteMenu
          title="AI 도구"
          icon={<Bot className="size-5" strokeWidth={1.75} />}
          links={AI_TOOLS}
          {...menuProps("ai")}
        />

        <RemoteMenu
          title="개발 도구"
          icon={<CodeXml className="size-5" strokeWidth={1.75} />}
          links={DEV_TOOLS}
          {...menuProps("dev")}
        />
      </nav>

      <nav aria-label="소셜 링크" className="flex items-center gap-1 sm:flex-col sm:gap-4">
        {SOCIAL_LINKS.map((item) => (
          <a
            key={item.label}
            href={item.href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={item.label}
            title={item.label}
            className="inline-flex size-8 sm:size-9 items-center justify-center rounded-xl text-foreground/65 transition-colors hover:bg-muted hover:text-foreground"
          >
            {item.icon}
          </a>
        ))}
        <button
          type="button"
          aria-label="메일 보내기"
          title="메일 보내기"
          onClick={() => openMail(true)}
          className="inline-flex size-8 sm:size-9 cursor-pointer items-center justify-center rounded-xl text-foreground/65 transition-colors hover:bg-muted hover:text-foreground"
        >
          <Mail className="size-5" strokeWidth={1.75} />
        </button>
      </nav>
    </aside>
  );
}
