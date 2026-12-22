// 로그인 세션 스토어: 백엔드(/login, /workspace/me)가 승인한 access_token·user.id·access_level만 저장한다. 새로고침하면 비워진다.
import { create } from "zustand";

export type AccessLevel = "admin" | "member";
export type Session = { accessToken: string; userId: string; accessLevel: AccessLevel };

type SessionState = {
  session: Session | null;
  login: (session: Session) => void;
  logout: () => void;
};

export const useSessionStore = create<SessionState>()((set) => ({
  session: null,
  login: (session) => set({ session }),
  logout: () => set({ session: null }),
}));
