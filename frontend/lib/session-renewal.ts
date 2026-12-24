// 로그인 연장: 토큰이 끝나기 전에 백엔드(/login/refresh)에서 새 토큰을 받는다. 백엔드가 거절하면 로그아웃한다.
import type { LoginResponse } from "@/components/login-form";
import { apiUrl } from "@/lib/api";
import { useSessionStore, type Session } from "@/stores/session-store";

// 끝나기 5분 전에 연장한다. 유효 시간이 10분보다 짧으면 절반이 지났을 때 연장한다.
const RENEW_BEFORE = 5 * 60_000;
// 받은 지 얼마 안 된 토큰도 거절되면 연장해도 소용없으므로 다시 로그인하게 한다.
const FRESH_TOKEN_TIME = 60_000;

type SessionTokens = Pick<Session, "accessToken" | "refreshToken" | "issuedAt" | "renewAt">;

// 백엔드의 로그인·연장 응답에서 토큰을 꺼낸다. 빠진 값이 있으면 null 이다.
export function readTokens(data: LoginResponse): SessionTokens | null {
  if (data.ok !== true || !data.access_token || !data.refresh_token || !data.expires_in) return null;
  const issuedAt = Date.now();
  const lifetime = data.expires_in * 1000;
  return {
    accessToken: data.access_token,
    refreshToken: data.refresh_token,
    issuedAt,
    renewAt: issuedAt + lifetime - Math.min(RENEW_BEFORE, lifetime / 2),
  };
}

async function requestRenewal(): Promise<void> {
  const session = useSessionStore.getState().session;
  if (!session) return;
  // 연장하는 동안 로그아웃하거나 다른 계정으로 로그인했으면 결과를 버린다.
  const isCurrent = () => useSessionStore.getState().session === session;
  try {
    const response = await fetch(apiUrl("/login/refresh"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refresh_token: session.refreshToken }),
    });
    if (!isCurrent()) return;
    if (response.status === 401) {
      useSessionStore.getState().expire();
      return;
    }
    const tokens = response.ok ? readTokens(await response.json()) : null;
    if (tokens && isCurrent()) useSessionStore.getState().login({ ...session, ...tokens });
  } catch {
    // 연결이 잠깐 끊긴 것이므로 로그인은 그대로 두고 다음에 다시 시도한다.
  }
}

let renewal: Promise<void> | null = null;

// 연장용 토큰은 한 번만 쓸 수 있어, 여러 곳에서 불러도 요청은 하나만 보낸다.
export function renewSession(): Promise<void> {
  renewal ??= requestRenewal().finally(() => {
    renewal = null;
  });
  return renewal;
}

// 백엔드가 이 토큰을 401 로 거절했을 때 부른다.
export async function handleUnauthorized(accessToken: string): Promise<void> {
  const { session, expire } = useSessionStore.getState();
  if (session?.accessToken !== accessToken) return;
  if (Date.now() - session.issuedAt < FRESH_TOKEN_TIME) expire();
  else await renewSession();
}
