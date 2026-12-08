// 로그인 페이지

import { Home } from "lucide-react";
import { LoginForm } from "@/components/login-form";

export type LoginSession = {
  accessToken: string;
  userId: string;
};

type LoginPageProps = {
  onLogin: (session: LoginSession) => void;
  onNavigateHome: () => void;
};

export default function LoginPage({ onLogin, onNavigateHome }: LoginPageProps) {
  return (
    <div className="flex min-h-svh flex-col bg-muted text-foreground">
      <header className="flex items-center justify-between py-4 pl-24 pr-6">
        <button
          type="button"
          aria-label="홈으로 이동"
          onClick={onNavigateHome}
          className="inline-flex cursor-pointer items-center justify-center rounded-md p-1.5 hover:bg-background/80"
        >
          <Home className="size-8" strokeWidth={1.75} />
        </button>
      </header>
      <main className="flex flex-1 flex-col items-center justify-center p-6 md:p-10">
        <div className="w-full max-w-sm md:max-w-4xl">
          <LoginForm onLogin={onLogin} />
        </div>
      </main>
    </div>
  );
}
