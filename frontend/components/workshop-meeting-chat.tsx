// 중앙 회의실 채팅: 팀원이 회의실에 있는 동안 본인과 관리자에게 열린다(백엔드의 is_meeting_open). 대화는 백엔드(/workspace/meeting-messages)로 주고받는다.
"use client";

import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { ChevronDown, ChevronUp, MessagesSquare, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { apiUrl } from "@/lib/api";
import { cn } from "@/lib/utils";

// 백엔드 페이로드 형식 (backend/spokes/workspace/teamroom/domain/workspace_model.py 의 MeetingMessage, MeetingMessages)
type MeetingMessage = { id: number; sender_name: string; is_mine: boolean; content: string; created_at: string };
type MeetingMessages = { messages: MeetingMessage[] };

const REFRESH_INTERVAL = 3_000;
const MESSAGE_MAX_LENGTH = 500;

async function requestMessages(accessToken: string, content?: string): Promise<MeetingMessage[]> {
  const response = await fetch(apiUrl("/workspace/meeting-messages"), {
    method: content === undefined ? "GET" : "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${accessToken}` },
    body: content === undefined ? undefined : JSON.stringify({ content }),
  }).catch(() => {
    throw new Error("백엔드 서버에 연결할 수 없습니다.");
  });
  const payload: unknown = await response.json().catch(() => null);
  if (!response.ok || !payload) {
    const detail = (payload as { detail?: unknown } | null)?.detail;
    throw new Error(typeof detail === "string" && detail ? detail : "대화를 처리하지 못했습니다.");
  }
  return (payload as MeetingMessages).messages;
}

export function WorkshopMeetingChat({ accessToken }: { accessToken: string }) {
  const [messages, setMessages] = useState<MeetingMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isFolded, setIsFolded] = useState(false);
  const listRef = useRef<HTMLUListElement>(null);
  // 보낸 횟수. 보내기 전에 요청한 목록이 늦게 와서 방금 보낸 메시지를 지우지 않게 한다.
  const sendCount = useRef(0);
  const lastId = messages.at(-1)?.id;

  useEffect(() => {
    let stopped = false;
    let timer: number | undefined;
    async function refresh() {
      const startedAt = sendCount.current;
      try {
        const latest = await requestMessages(accessToken);
        if (!stopped && startedAt === sendCount.current) {
          setMessages(latest);
          setError(null);
        }
      } catch (cause) {
        if (!stopped && startedAt === sendCount.current) setError((cause as Error).message);
      }
      if (!stopped) timer = window.setTimeout(refresh, REFRESH_INTERVAL);
    }
    refresh();
    return () => {
      stopped = true;
      window.clearTimeout(timer);
    };
  }, [accessToken]);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [lastId, isFolded]);

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const content = draft.trim();
    if (!content || sending) return;
    setSending(true);
    sendCount.current += 1;
    try {
      setMessages(await requestMessages(accessToken, content));
      setDraft("");
      setError(null);
    } catch (cause) {
      setError((cause as Error).message);
    } finally {
      sendCount.current += 1;
      setSending(false);
    }
  }

  return (
    <section
      aria-label="중앙 회의실 채팅"
      className="fixed right-4 bottom-4 z-40 flex w-[min(22rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-xl border bg-card text-card-foreground shadow-xl"
    >
      <div className="flex items-center justify-between gap-2 border-b py-2 pr-2 pl-4">
        <h2 className="flex items-center gap-2 font-semibold">
          <MessagesSquare className="size-5 text-emerald-600" aria-hidden="true" />
          중앙 회의실
          <span className="text-xs font-normal text-muted-foreground">관리자도 함께 봅니다</span>
        </h2>
        <Button
          variant="ghost"
          size="icon"
          aria-expanded={!isFolded}
          aria-label={isFolded ? "채팅 펼치기" : "채팅 접기"}
          onClick={() => setIsFolded(!isFolded)}
        >
          {isFolded ? <ChevronUp aria-hidden="true" /> : <ChevronDown aria-hidden="true" />}
        </Button>
      </div>

      {!isFolded && (
        <>
          <ul ref={listRef} aria-live="polite" className="flex h-72 flex-col gap-3 overflow-y-auto p-4 text-sm">
            {messages.length === 0 && !error && <li className="m-auto text-muted-foreground">첫 메시지를 남겨 보세요.</li>}
            {messages.map((message) => (
              <li key={message.id} className={cn("flex max-w-[85%] flex-col gap-1", message.is_mine ? "items-end self-end" : "items-start")}>
                <span className="text-xs text-muted-foreground">
                  {message.is_mine ? "나" : message.sender_name}{" "}
                  {new Date(message.created_at).toLocaleTimeString("ko-KR", { hour: "numeric", minute: "2-digit" })}
                </span>
                <p
                  className={cn(
                    "rounded-lg px-3 py-2 wrap-anywhere whitespace-pre-wrap",
                    message.is_mine ? "bg-emerald-700 text-white" : "bg-muted",
                  )}
                >
                  {message.content}
                </p>
              </li>
            ))}
          </ul>
          {error && (
            <p role="alert" className="bg-destructive/10 px-4 py-2 text-sm text-destructive">
              {error}
            </p>
          )}
          <form onSubmit={send} className="flex gap-2 border-t p-3">
            <Input
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              maxLength={MESSAGE_MAX_LENGTH}
              placeholder="메시지 입력"
              aria-label="메시지"
              autoComplete="off"
            />
            <Button type="submit" size="icon" aria-label="보내기" disabled={sending || !draft.trim()}>
              <Send aria-hidden="true" />
            </Button>
          </form>
        </>
      )}
    </section>
  );
}
