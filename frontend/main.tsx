// 메인 TSX

import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { Home, Search, User } from "lucide-react";
import "./index.css";
import Chat from "./Chat";
import LoginPage from "./LoginForm";
import type { LoginSession } from "./LoginForm";

type View = "home" | "login" | "chat";

function getViewFromPath(pathname: string): View {
  if (pathname === "/login") return "login";
  if (pathname === "/chat") return "chat";
  return "home";
}

function App() {
  const [session, setSession] = useState<LoginSession | null>(null);
  const [view, setView] = useState<View>(() =>
    getViewFromPath(window.location.pathname),
  );
  const [searchQuery, setSearchQuery] = useState("");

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

  if (view === "login" && !isLoggedIn) {
    return (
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
  }

  const isChatView = view === "chat" && isLoggedIn;

  return (
    <div
      className={
        isChatView
          ? "flex h-dvh flex-col bg-background text-foreground"
          : "min-h-svh bg-background text-foreground"
      }
    >
      <header className="flex items-center justify-between px-6 py-4">
        <button
          type="button"
          aria-label="홈"
          onClick={() => navigate("home")}
          className="inline-flex cursor-pointer items-center justify-center rounded-md p-1.5 hover:bg-background/80"
        >
          <Home className="size-8" strokeWidth={1.75} /> kwonsee
        </button>

        <div className="flex items-center gap-3">
          {isLoggedIn ? (
            <>
              {!isChatView && (
                <button
                  type="button"
                  onClick={() => navigate("chat")}
                  className="cursor-pointer text-sm font-medium hover:underline"
                >
                  챗봇
                </button>
              )}
              <button
                type="button"
                onClick={handleLogout}
                className="cursor-pointer text-sm font-medium hover:underline"
              >
                로그아웃
              </button>
              <User className="size-7" strokeWidth={1.75} />
            </>
          ) : (
            <button
              type="button"
              onClick={() => navigate("login")}
              className="inline-flex cursor-pointer items-center gap-3 text-sm font-medium hover:opacity-75"
            >
              <span>로그인</span>
              <User className="size-7" strokeWidth={1.75} />
            </button>
          )}
        </div>
      </header>

      {isChatView ? (
        <main className="mx-auto flex min-h-0 w-full max-w-[760px] flex-1 flex-col px-3 pb-2">
          <h1 className="my-4 text-2xl font-bold">kwonsee</h1>
          <Chat />
        </main>
      ) : (
        <main className="mx-auto flex w-full max-w-5xl flex-col gap-5 px-6 pb-10 pt-2">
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

createRoot(document.getElementById("root")!).render(<App />);
