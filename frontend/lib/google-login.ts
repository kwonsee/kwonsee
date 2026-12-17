// Google 로그인 시작: 백엔드(/login/google)가 만든 주소로 이동한다.
import { apiUrl } from "@/lib/api";

// 백엔드 페이로드 형식 (backend/launcher/login/model/login_model.py 의 GoogleLoginStart)
type GoogleLoginStart = { authorize_url: string; code_verifier: string };

export const GOOGLE_VERIFIER_KEY = "google_code_verifier";

export async function startGoogleLogin(): Promise<void> {
  const response = await fetch(apiUrl("/login/google"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ redirect_to: `${window.location.origin}/auth/callback` }),
  });
  if (!response.ok) throw new Error(`Google 로그인 시작 실패: ${response.status}`);

  const data: GoogleLoginStart = await response.json();
  sessionStorage.setItem(GOOGLE_VERIFIER_KEY, data.code_verifier);
  window.location.assign(data.authorize_url);
}
