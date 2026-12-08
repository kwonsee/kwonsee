// 메인 TSX

import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { Home, Mail, Search, User } from "lucide-react";
import "./index.css";
import Chat from "./Chat";
import LoginPage from "./LoginForm";
import type { LoginSession } from "./LoginForm";
import { MailDialog } from "@/components/mail-dialog";

type View = "home" | "login" | "chat" | "titanic";

function TitanicIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      stroke="currentColor"
      strokeWidth="4.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M29 13V6h6v7" />
      <path d="M19 19v-6h26v6" />
      <path d="M14 27v-8h36v8" />
      <path d="M14 48 8 29l24-8 24 8-6 19" />
      <line x1="32" y1="21" x2="32" y2="47" />
      <circle cx="16" cy="32.5" r="1.6" fill="currentColor" stroke="none" />
      <circle cx="20.5" cy="31" r="1.6" fill="currentColor" stroke="none" />
      <circle cx="25" cy="29.5" r="1.6" fill="currentColor" stroke="none" />
      <circle cx="39" cy="29.5" r="1.6" fill="currentColor" stroke="none" />
      <circle cx="43.5" cy="31" r="1.6" fill="currentColor" stroke="none" />
      <circle cx="48" cy="32.5" r="1.6" fill="currentColor" stroke="none" />
      <path d="M4 47q7 5 14 0t14 0 14 0 14 0" />
      <path d="M4 56q7 5 14 0t14 0 14 0 14 0" />
    </svg>
  );
}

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

function FloatingRemote({ onOpenMail }: { onOpenMail: () => void }) {
  return (
    <aside
      aria-label="리모콘"
      className="fixed bottom-4 left-4 top-4 z-50 flex w-14 flex-col items-center justify-end rounded-3xl border border-black/10 bg-white py-4 shadow-[0_4px_24px_rgba(0,0,0,0.08)]"
    >
      <nav aria-label="소셜 링크" className="flex flex-col items-center gap-4">
        {SOCIAL_LINKS.map((item) => (
          <a
            key={item.label}
            href={item.href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={item.label}
            title={item.label}
            className="inline-flex size-9 items-center justify-center rounded-xl text-foreground/65 transition-colors hover:bg-muted hover:text-foreground"
          >
            {item.icon}
          </a>
        ))}
        <button
          type="button"
          aria-label="메일 보내기"
          title="메일 보내기"
          onClick={onOpenMail}
          className="inline-flex size-9 cursor-pointer items-center justify-center rounded-xl text-foreground/65 transition-colors hover:bg-muted hover:text-foreground"
        >
          <Mail className="size-5" strokeWidth={1.75} />
        </button>
      </nav>
    </aside>
  );
}

function getViewFromPath(pathname: string): View {
  if (pathname === "/login") return "login";
  if (pathname === "/chat") return "chat";
  if (pathname === "/titanic") return "titanic";
  return "home";
}

function App() {
  const [session, setSession] = useState<LoginSession | null>(null);
  const [view, setView] = useState<View>(() =>
    getViewFromPath(window.location.pathname),
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [mailOpen, setMailOpen] = useState(false);

  const isLoggedIn = Boolean(session?.accessToken && session?.userId);

  useEffect(() => {
    function handlePopState() {
      setView(getViewFromPath(window.location.pathname));
    }

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  function navigate(nextView: View) {
    const nextPath = nextView === "home" ? "/" : `/${nextView}`;
    if (window.location.pathname !== nextPath) {
      window.history.pushState(null, "", nextPath);
    }
    setView(nextView);
  }

  function handleLogout() {
    setSession(null);
    navigate("home");
  }

  let content: React.ReactNode;

  if (view === "titanic") {
    content = <div className="min-h-svh bg-white" />;
  } else if (view === "login" && !isLoggedIn) {
    content = (
      <LoginPage
        onNavigateHome={() => navigate("home")}
        onLogin={(nextSession) => {
          if (nextSession.accessToken && nextSession.userId) {
            setSession(nextSession);
            navigate("chat");
          }
        }}
      />
    );
  } else {
    const isChatView = view === "chat" && isLoggedIn;

    content = (
      <div
        className={
          isChatView
            ? "flex h-dvh flex-col bg-background text-foreground"
            : "min-h-svh bg-background text-foreground"
        }
      >
        <header className="flex items-center justify-between py-4 pl-24 pr-6 text-[15pt]">
          <div className="flex items-center gap-4">
            <button
              type="button"
              aria-label="홈"
              onClick={() => navigate("home")}
              className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-md p-2.5 hover:bg-background/80"
            >
              <Home className="size-[17pt]" strokeWidth={2.75} />
              <span>kwonsee</span>
            </button>

            <button
              type="button"
              onClick={() => navigate("titanic")}
              className="inline-flex cursor-pointer items-center gap-2.5 rounded-md p-2.5 font-medium hover:bg-background/80"
            >
              <TitanicIcon className="size-[17pt]" />
              <span>타이타닉</span>
            </button>
          </div>

          <div className="flex items-center gap-3">
            {isLoggedIn ? (
              <>
                {!isChatView && (
                  <button
                    type="button"
                    onClick={() => navigate("chat")}
                    className="cursor-pointer font-medium hover:underline"
                  >
                    챗봇
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleLogout}
                  className="cursor-pointer font-medium hover:underline"
                >
                  로그아웃
                </button>
                <User className="size-[13pt]" strokeWidth={1.75} />
              </>
            ) : (
              <button
                type="button"
                onClick={() => navigate("login")}
                className="inline-flex cursor-pointer items-center gap-2 font-medium hover:opacity-75"
              >
                <span>로그인</span>
                <User className="size-[13pt]" strokeWidth={1.75} />
              </button>
            )}
          </div>
        </header>

        {isChatView ? (
          <main className="mx-auto flex min-h-0 w-full max-w-[760px] flex-1 flex-col px-3 pb-2 pl-24">
            <h1 className="my-4 text-2xl font-bold">kwonsee</h1>
            <Chat />
          </main>
        ) : (
          <main className="mx-auto flex w-full max-w-5xl flex-col gap-5 pb-10 pl-24 pr-6 pt-2">
            <div className="mx-auto flex w-full max-w-md items-center gap-2 rounded-full border border-foreground/80 px-4 py-1.5">
              <Search className="size-4 shrink-0 text-foreground/70" strokeWidth={2} />
              <input
                type="search"
                aria-label="search"
                placeholder="search"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
              />
            </div>

            <section
              aria-label="메인 영역"
              className="h-72 w-full border border-foreground/80 bg-background sm:h-80 md:h-96"
            >
              <svg
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                className="h-full w-full text-foreground/80"
                aria-hidden="true"
              >
                <line
                  x1="0"
                  y1="0"
                  x2="100"
                  y2="100"
                  stroke="currentColor"
                  strokeWidth="1"
                  vectorEffect="non-scaling-stroke"
                />
                <line
                  x1="100"
                  y1="0"
                  x2="0"
                  y2="100"
                  stroke="currentColor"
                  strokeWidth="1"
                  vectorEffect="non-scaling-stroke"
                />
              </svg>
            </section>

            <div className="flex justify-end">
              <fieldset className="h-44 w-full border border-foreground/80 p-3 sm:w-64">
                <legend className="px-1.5 text-sm text-foreground">Group Name</legend>

                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <h4 style={{ margin: 0 }}>Quiz 01. 타이타닉호에 탄 승객은 총 몇 명인가요?</h4>

                  <button
                    type="button"
                    style={{
                      background: "transparent",
                      border: "1px solid currentColor",
                      color: "inherit",
                      padding: "4px 8px",
                      whiteSpace: "nowrap",
                      cursor: "pointer",
                    }}
                  >
                    정답 확인
                  </button>
                </div>
              </fieldset>
            </div>
          </main>
        )}
      </div>
    );
  }

  return (
    <>
      <FloatingRemote onOpenMail={() => setMailOpen(true)} />
      {content}
      <MailDialog open={mailOpen} onClose={() => setMailOpen(false)} />
    </>
  );
}

createRoot(document.getElementById("root")!).render(<App />);
