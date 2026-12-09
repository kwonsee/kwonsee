// 메인 TSX

import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { Search } from "lucide-react";
import "./index.css";
import Chat from "./Chat";
import LoginPage from "./LoginForm";
import type { LoginSession } from "./LoginForm";
import { MailDialog } from "@/components/mail-dialog";
import { RemoteNav } from "@/components/remote-nav";
import { SiteHeader } from "@/components/site-header";
import { TitanicDashboard } from "@/components/titanic-dashboard";
import { SajuPage } from "@/components/saju-page";

type View = "home" | "login" | "chat" | "titanic" | "saju";

function getViewFromPath(pathname: string): View {
  if (pathname === "/login") return "login";
  if (pathname === "/chat") return "chat";
  if (pathname === "/titanic") return "titanic";
  if (pathname === "/saju") return "saju";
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

  const isChatView = view === "chat" && isLoggedIn;
  let content: React.ReactNode;

  if (view === "titanic") {
    content = (
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col pb-10 pl-4 pr-4 pt-2 sm:pl-24 sm:pr-6">
        <section aria-label="타이타닉 히어로" className="overflow-hidden rounded-2xl bg-black">
          <img
            src="/titanic-hero.png"
            alt="밤바다에서 침몰하는 타이타닉호"
            className="h-72 w-full object-cover sm:h-96 md:h-[28rem]"
          />
        </section>

        <div className="mt-6">
          <TitanicDashboard />
        </div>
      </main>
    );
  } else if (view === "saju") {
    content = <SajuPage />;
  } else if (view === "login" && !isLoggedIn) {
    content = (
      <LoginPage
        onLogin={(nextSession) => {
          if (nextSession.accessToken && nextSession.userId) {
            setSession(nextSession);
            navigate("chat");
          }
        }}
      />
    );
  } else {
    content = (
      <>
        {isChatView ? (
          <main className="mx-auto flex min-h-0 w-full max-w-[760px] flex-1 flex-col px-3 pb-2 sm:pl-24">
            <h1 className="my-4 text-2xl font-bold">kwonsee</h1>
            <Chat />
          </main>
        ) : (
          <main className="mx-auto flex w-full max-w-5xl flex-col gap-5 pb-10 pl-4 pr-4 pt-2 sm:pl-24 sm:pr-6">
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
              </fieldset>
            </div>
          </main>
        )}
      </>
    );
  }

  return (
    <>
      <RemoteNav
        onOpenMail={() => setMailOpen(true)}
        onNavigateHome={() => navigate("home")}
        isHome={view === "home"}
      />
      <div
        className={
          isChatView
            ? "flex h-dvh flex-col bg-background pb-20 text-foreground sm:pb-0"
            : "flex min-h-svh flex-col bg-background pb-20 text-foreground sm:pb-0"
        }
      >
        <SiteHeader
          isLoggedIn={isLoggedIn}
          isChatView={isChatView}
          onNavigate={navigate}
          onLogout={handleLogout}
        />
        {content}
      </div>
      <MailDialog open={mailOpen} onClose={() => setMailOpen(false)} />
    </>
  );
}

createRoot(document.getElementById("root")!).render(<App />);
