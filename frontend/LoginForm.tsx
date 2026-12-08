// 로그인 페이지

import { LoginForm } from "@/components/login-form";

export type LoginSession = {
  accessToken: string;
  userId: string;
};

type LoginPageProps = {
  onLogin: (session: LoginSession) => void;
};

export default function LoginPage({ onLogin }: LoginPageProps) {
  return (
    <div className="flex flex-1 flex-col bg-muted text-foreground">
      <main className="flex flex-1 flex-col items-center justify-center p-6 md:p-10">
        <div className="w-full max-w-sm md:max-w-4xl">
          <LoginForm onLogin={onLogin} />
        </div>
      </main>
    </div>
  );
}
