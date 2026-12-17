// Google 로그인 콜백 (/auth/callback): 구글 로그인 후 돌아오는 주소

import { GoogleCallback } from "@/components/google-callback";

export default function AuthCallbackPage() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 p-6">
      <GoogleCallback />
    </main>
  );
}
