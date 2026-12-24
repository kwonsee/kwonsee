// 로그인 세션 스토어: 백엔드(/login, /workspace/me)가 승인한 토큰·user.id·access_level만 저장한다. 새로고침하면 비워진다.
import { create } from "zustand";

export type AccessLevel = "admin" | "member";
export type Session = {
  accessToken: string;
  // 로그인을 연장할 때 쓰는 토큰
  refreshToken: string;
  // 토큰을 받은 시각과 연장할 시각(ms)
  issuedAt: number;
  renewAt: number;
  userId: string;
  accessLevel: AccessLevel;
};

type SessionState = {
  session: Session | null;
  // 로그인 시간이 끝나서 로그아웃되었으면 true
  isExpired: boolean;
  login: (session: Session) => void;
  logout: () => void;
  expire: () => void;
};

export const useSessionStore = create<SessionState>()((set) => ({
  session: null,
  isExpired: false,
  login: (session) => set({ session, isExpired: false }),
  logout: () => set({ session: null, isExpired: false }),
  expire: () => set({ session: null, isExpired: true }),
}));
