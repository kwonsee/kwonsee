// 작업장 스토어: 백엔드(/workspace/team, /workspace/presence)가 돌려준 팀원·접속 상태와 내 캐릭터의 위치를 둔다.
import { create } from "zustand";
import { apiUrl } from "@/lib/api";
import { handleUnauthorized } from "@/lib/session-renewal";
import type { WorkspaceTeam } from "@/components/workshop-scene";

export type Point = { x: number; y: number };
export type ChatBox = { left: number; top: number; width: number; height: number };

type WorkshopState = {
  team: WorkspaceTeam | null;
  error: string | null;
  // 방금 들어온 팀원. 정문에서 걸어 들어오게 그린다.
  arrivedIds: number[];
  // 내 위치. null 이면 자리에 앉아 있다.
  position: Point | null;
  // 회의실 채팅창을 옮기거나 키운 자리. null 이면 화면 오른쪽 아래의 기본 자리다.
  chatBox: ChatBox | null;
  setTeam: (team: WorkspaceTeam) => void;
  setPosition: (position: Point | null) => void;
  setChatBox: (chatBox: ChatBox) => void;
  reset: () => void;
};

const EMPTY = { team: null, error: null, arrivedIds: [], position: null };

export const useWorkshopStore = create<WorkshopState>()((set) => ({
  ...EMPTY,
  chatBox: null,
  setTeam: (team) =>
    set((state) => {
      const before = state.team?.members.filter((member) => member.is_online).map((member) => member.id);
      const arrived = team.members.filter((member) => member.is_online && (before ? !before.includes(member.id) : member.is_me));
      return { team, error: null, arrivedIds: arrived.map((member) => member.id) };
    }),
  setPosition: (position) => set({ position }),
  setChatBox: (chatBox) => set({ chatBox }),
  reset: () => set(EMPTY),
}));

let pending: Promise<unknown> = Promise.resolve();

function postPresence(accessToken: string, body: { x?: number; y?: number; is_leaving?: boolean }, keepalive = false) {
  return fetch(apiUrl("/workspace/presence"), {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${accessToken}` },
    body: JSON.stringify(body),
    keepalive,
  });
}

// 접속을 알리고(팀원) 모두의 상태를 받아 온다. 로그인이 만료되어 더 물어볼 필요가 없으면 false 를 돌려준다.
export async function syncWorkshop(accessToken: string, isMember: boolean, isCurrent: () => boolean): Promise<boolean> {
  const { position, setTeam } = useWorkshopStore.getState();
  const request = isMember
    ? postPresence(accessToken, position ?? {})
    : fetch(apiUrl("/workspace/team"), { headers: { Authorization: `Bearer ${accessToken}` } });
  pending = request.catch(() => null);
  try {
    const response = await request;
    const payload: unknown = await response.json().catch(() => null);
    if (!isCurrent()) return false;
    if (response.ok && payload) {
      setTeam(payload as WorkspaceTeam);
      return true;
    }
    if (response.status === 401) {
      // 연장되면 새 토큰으로 다시 시작한다. 연결 문제로 연장하지 못했으면 같은 토큰으로 계속 시도한다.
      await handleUnauthorized(accessToken);
      return isCurrent();
    }
    const detail = (payload as { detail?: unknown } | null)?.detail;
    useWorkshopStore.setState({ error: typeof detail === "string" && detail ? detail : "작업장을 불러오지 못했습니다." });
    return response.status !== 403;
  } catch {
    if (isCurrent()) useWorkshopStore.setState({ error: "백엔드 서버에 연결할 수 없어 작업장을 불러오지 못했습니다." });
    return true;
  }
}

// 로그아웃: 보내던 접속 알림이 끝난 뒤에 나갔다고 알려야 다시 접속한 것으로 남지 않는다.
export async function leaveWorkshop(accessToken: string) {
  await pending;
  await postPresence(accessToken, { is_leaving: true }, true).catch(() => null);
}

// 창을 닫을 때: 기다릴 시간이 없으므로 바로 보낸다. 실패해도 백엔드가 잠시 뒤 나간 것으로 본다.
export function leaveWorkshopNow(accessToken: string) {
  postPresence(accessToken, { is_leaving: true }, true).catch(() => null);
}
