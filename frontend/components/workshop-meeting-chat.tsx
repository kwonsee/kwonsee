// 중앙 회의실 채팅: 팀원이 회의실에 있는 동안 본인과 관리자에게 열린다(백엔드의 is_meeting_open). 대화는 백엔드(/workspace/meeting-messages)로 주고받는다.
"use client";

import { useEffect, useRef, useState } from "react";
import type { FormEvent, MouseEvent, PointerEvent } from "react";
import { ALargeSmall, ChevronDown, ChevronUp, MessagesSquare, Paperclip, Send, Smile, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MeetingFileView, WorkshopFileDialog, type MeetingFile } from "@/components/workshop-file-dialog";
import { apiUrl } from "@/lib/api";
import { handleUnauthorized } from "@/lib/session-renewal";
import { cn } from "@/lib/utils";
import { useWorkshopStore, type ChatBox } from "@/stores/workshop-store";

// 백엔드 페이로드 형식 (backend/spokes/workspace/teamroom/domain/workspace_model.py 의 MeetingMessage, MeetingMessages)
type MeetingMessage = { id: number; sender_name: string; is_mine: boolean; content: string; created_at: string; read_by: string[]; file: MeetingFile | null };
type MeetingMessages = { messages: MeetingMessage[] };

const REFRESH_INTERVAL = 3_000;
const MESSAGE_MAX_LENGTH = 500;
const EMOJIS = ["😀", "😂", "😊", "😍", "😎", "🤔", "😅", "😭", "😡", "😴", "👍", "👎", "👏", "🙏", "💪", "👌", "❤️", "🔥", "🎉", "✨", "✅", "❌", "☕", "🍕"];
// 글씨 크기(px). 고른 크기는 이 브라우저에 저장한다.
const MIN_FONT_SIZE = 12;
const MAX_FONT_SIZE = 20;
const DEFAULT_FONT_SIZE = 14;
const FONT_SIZE_KEY = "meeting-chat-font-size";
const MIN_WIDTH = 260;
const MIN_HEIGHT = 240;
const DEFAULT_HEIGHT = 400;
// 크기를 바꾸는 가장자리와 모서리. x, y 는 끄는 쪽이다 (-1 은 왼쪽·위, 1 은 오른쪽·아래).
const RESIZE_HANDLES = [
  { x: 0, y: -1, className: "inset-x-3 top-0 h-1.5 cursor-ns-resize" },
  { x: 0, y: 1, className: "inset-x-3 bottom-0 h-1.5 cursor-ns-resize" },
  { x: -1, y: 0, className: "inset-y-3 left-0 w-1.5 cursor-ew-resize" },
  { x: 1, y: 0, className: "inset-y-3 right-0 w-1.5 cursor-ew-resize" },
  { x: -1, y: -1, className: "top-0 left-0 size-4 cursor-nwse-resize" },
  { x: 1, y: 1, className: "right-0 bottom-0 size-4 cursor-nwse-resize" },
  { x: 1, y: -1, className: "top-0 right-0 size-4 cursor-nesw-resize" },
  { x: -1, y: 1, className: "bottom-0 left-0 size-4 cursor-nesw-resize" },
];

// 저장소를 쓸 수 없거나 저장된 값이 이상하면 보통 크기로 본다.
function savedFontSize(): number {
  try {
    const saved = Number(localStorage.getItem(FONT_SIZE_KEY));
    return saved >= MIN_FONT_SIZE && saved <= MAX_FONT_SIZE ? saved : DEFAULT_FONT_SIZE;
  } catch {
    return DEFAULT_FONT_SIZE;
  }
}

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(value, max));

// 끄는 쪽의 변만 옮긴다. 화면 밖으로 나가거나 최소 크기보다 작아지지 않게 한다.
function resizeEdge(start: number, size: number, move: number, side: number, minSize: number, limit: number) {
  if (side === 0) return [start, size];
  if (side > 0) return [start, clamp(size + move, minSize, limit - start)];
  const next = clamp(start + move, 0, start + size - minSize);
  return [next, start + size - next];
}

// body 를 주면 POST 로 보낸다. 어떤 요청이든 백엔드는 최근 대화 목록을 돌려준다.
async function requestMessages(accessToken: string, path = "", body?: object): Promise<MeetingMessage[]> {
  const response = await fetch(apiUrl(`/workspace/meeting-messages${path}`), {
    method: body ? "POST" : "GET",
    headers: {
      // 파일(FormData)은 브라우저가 형식을 직접 붙인다.
      ...(!(body instanceof FormData) && { "Content-Type": "application/json" }),
      Authorization: `Bearer ${accessToken}`,
    },
    body: body instanceof FormData ? body : body && JSON.stringify(body),
  }).catch(() => {
    throw new Error("백엔드 서버에 연결할 수 없습니다.");
  });
  const payload: unknown = await response.json().catch(() => null);
  // 로그인이 끝났으면 연장을 기다린다. 연장되면 새 토큰으로 다시 묻고, 안 되면 채팅창이 닫힌다.
  if (response.status === 401) await handleUnauthorized(accessToken);
  if (!response.ok || !payload) {
    const detail = (payload as { detail?: unknown } | null)?.detail;
    throw new Error(typeof detail === "string" && detail ? detail : "대화를 처리하지 못했습니다.");
  }
  return (payload as MeetingMessages).messages;
}

// 끄는 동안 브라우저가 글자를 선택하거나 링크를 끌기 시작하면 옮기기가 끊기므로 막는다.
const preventNativeDrag = (event: MouseEvent) => event.preventDefault();

export function WorkshopMeetingChat({ accessToken }: { accessToken: string }) {
  const [messages, setMessages] = useState<MeetingMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isFolded, setIsFolded] = useState(false);
  // 채팅창은 로그인하고 회의실에 들어간 뒤에만 그려지므로 처음부터 저장된 값을 읽어도 된다.
  const [fontSize, setFontSize] = useState(savedFontSize);
  const [isFontOpen, setIsFontOpen] = useState(false);
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [isEmojiOpen, setIsEmojiOpen] = useState(false);
  // 지울지 묻고 있는 메시지
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  // 읽었다고 백엔드에 알린 마지막 메시지
  const readId = useRef(0);
  const chatBox = useWorkshopStore((state) => state.chatBox);
  const setChatBox = useWorkshopStore((state) => state.setChatBox);
  const sectionRef = useRef<HTMLElement>(null);
  const dragStart = useRef<(ChatBox & { pointerX: number; pointerY: number }) | null>(null);
  const listRef = useRef<HTMLUListElement>(null);
  // 보내거나 지운 횟수. 그 전에 요청한 목록이 늦게 와서 방금 바꾼 내용을 되돌리지 않게 한다.
  const sendCount = useRef(0);
  const lastId = messages.at(-1)?.id;

  useEffect(() => {
    let stopped = false;
    let timer: number | undefined;
    async function refresh() {
      const startedAt = sendCount.current;
      try {
        let latest = await requestMessages(accessToken);
        // 채팅창을 펼쳐 두고 이 탭을 보고 있을 때만 읽은 것으로 남긴다.
        const latestId = latest.at(-1)?.id ?? 0;
        if (!stopped && !isFolded && document.visibilityState === "visible" && latestId > readId.current) {
          latest = await requestMessages(accessToken, "/read", { last_read_message_id: latestId });
          readId.current = latestId;
        }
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
  }, [accessToken, isFolded]);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [lastId, isFolded, chatBox?.width, chatBox?.height, fontSize]);

  function startDrag(event: PointerEvent<HTMLElement>) {
    const section = sectionRef.current;
    if (!section || event.button !== 0 || (event.target as Element).closest("button")) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const { left, top, width, height } = section.getBoundingClientRect();
    // 접혀 있을 때는 제목 줄 높이만 보이므로, 펼쳤을 때의 높이를 그대로 둔다.
    dragStart.current = {
      left,
      top,
      width,
      height: isFolded ? (chatBox?.height ?? DEFAULT_HEIGHT) : height,
      pointerX: event.clientX,
      pointerY: event.clientY,
    };
  }

  function move(event: PointerEvent<HTMLElement>) {
    const start = dragStart.current;
    const section = sectionRef.current;
    if (!start || !section) return;
    const { clientWidth, clientHeight } = document.documentElement;
    setChatBox({
      width: start.width,
      height: start.height,
      left: clamp(start.left + event.clientX - start.pointerX, 0, clientWidth - section.offsetWidth),
      top: clamp(start.top + event.clientY - start.pointerY, 0, clientHeight - section.offsetHeight),
    });
  }

  function resize(event: PointerEvent<HTMLElement>, x: number, y: number) {
    const start = dragStart.current;
    if (!start) return;
    const { clientWidth, clientHeight } = document.documentElement;
    const [left, width] = resizeEdge(start.left, start.width, event.clientX - start.pointerX, x, MIN_WIDTH, clientWidth);
    const [top, height] = resizeEdge(start.top, start.height, event.clientY - start.pointerY, y, MIN_HEIGHT, clientHeight);
    setChatBox({ left, top, width, height });
  }

  function endDrag() {
    dragStart.current = null;
  }

  async function change(path: string, body: object, onDone: () => void) {
    if (sending) return;
    setSending(true);
    sendCount.current += 1;
    try {
      setMessages(await requestMessages(accessToken, path, body));
      onDone();
      setError(null);
    } catch (cause) {
      setError((cause as Error).message);
    } finally {
      sendCount.current += 1;
      setSending(false);
    }
  }

  function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const content = draft.trim();
    if (!content) return;
    change("", { content }, () => {
      setDraft("");
      setIsEmojiOpen(false);
    });
  }

  // 실패하면 올리기 창이 이유를 보여 준다.
  async function upload(file: File, content: string) {
    const body = new FormData();
    body.append("file", file);
    body.append("content", content);
    sendCount.current += 1;
    try {
      setMessages(await requestMessages(accessToken, "/files", body));
      setError(null);
    } finally {
      sendCount.current += 1;
    }
  }

  function changeFontSize(size: number) {
    setFontSize(size);
    try {
      localStorage.setItem(FONT_SIZE_KEY, String(size));
    } catch {
      // 저장하지 못해도 지금 화면에는 적용된다.
    }
  }

  // 글자 커서가 있는 자리에 이모티콘을 넣는다.
  function addEmoji(emoji: string) {
    const input = inputRef.current;
    const start = input?.selectionStart ?? draft.length;
    const end = input?.selectionEnd ?? draft.length;
    const next = draft.slice(0, start) + emoji + draft.slice(end);
    if (next.length > MESSAGE_MAX_LENGTH) return;
    setDraft(next);
    window.requestAnimationFrame(() => {
      input?.focus();
      input?.setSelectionRange(start + emoji.length, start + emoji.length);
    });
  }

  return (
    <section
      ref={sectionRef}
      aria-label="중앙 회의실 채팅"
      className={cn(
        "fixed z-40 flex max-h-full max-w-full flex-col overflow-hidden rounded-xl border bg-card text-card-foreground shadow-xl",
        !chatBox && "right-4 bottom-4 w-[min(22rem,calc(100vw-2rem))]",
      )}
      style={{
        height: isFolded ? undefined : (chatBox?.height ?? DEFAULT_HEIGHT),
        // 브라우저 창이 작아져도 채팅창이 화면 안에 남게 한다.
        ...(chatBox && {
          width: chatBox.width,
          left: `max(0px, min(${chatBox.left}px, 100% - ${chatBox.width}px))`,
          top: `max(0px, min(${chatBox.top}px, 100% - ${isFolded ? "3.5rem" : `${chatBox.height}px`}))`,
        }),
      }}
    >
      <div
        className="flex shrink-0 cursor-move touch-none items-center justify-between gap-2 border-b py-2 pr-2 pl-4 select-none"
        title="끌어서 옮기기"
        onMouseDown={preventNativeDrag}
        onPointerDown={startDrag}
        onPointerMove={move}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
      >
        <h2 className="flex min-w-0 flex-wrap items-center gap-x-2 font-semibold whitespace-nowrap">
          <MessagesSquare className="size-5 shrink-0 text-emerald-600" aria-hidden="true" />
          중앙 회의실
          <span className="text-xs font-normal text-muted-foreground">관리자도 함께 봅니다</span>
        </h2>
        <div className="flex shrink-0">
          {!isFolded && (
            <Button
              variant="ghost"
              size="icon"
              aria-expanded={isFontOpen}
              aria-label="글씨 크기 설정"
              title="글씨 크기"
              onClick={() => setIsFontOpen(!isFontOpen)}
            >
              <ALargeSmall aria-hidden="true" />
            </Button>
          )}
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
      </div>

      {!isFolded && (
        <>
          {isFontOpen && (
            <div className="flex shrink-0 items-center gap-3 border-b px-4 py-2 text-muted-foreground">
              <span className="text-xs" aria-hidden="true">
                가
              </span>
              <input
                type="range"
                aria-label="글씨 크기"
                aria-valuetext={`${fontSize}px`}
                min={MIN_FONT_SIZE}
                max={MAX_FONT_SIZE}
                step={1}
                value={fontSize}
                onChange={(event) => changeFontSize(Number(event.target.value))}
                className="h-6 min-w-0 flex-1 cursor-pointer accent-emerald-600"
              />
              <span className="text-xl leading-none" aria-hidden="true">
                가
              </span>
            </div>
          )}
          <ul
            ref={listRef}
            aria-live="polite"
            className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-4 leading-normal"
            style={{ fontSize }}
          >
            {messages.length === 0 && !error && <li className="m-auto text-muted-foreground">첫 메시지를 남겨 보세요.</li>}
            {messages.map((message) => (
              <li key={message.id} className={cn("flex max-w-[85%] flex-col gap-1", message.is_mine ? "items-end self-end" : "items-start")}>
                <span className="text-[0.85em] text-muted-foreground">
                  {message.is_mine ? "나" : message.sender_name}{" "}
                  {new Date(message.created_at).toLocaleTimeString("ko-KR", { hour: "numeric", minute: "2-digit" })}
                </span>
                {message.file && <MeetingFileView accessToken={accessToken} messageId={message.id} file={message.file} />}
                {message.content && (
                  <p
                    className={cn(
                      "rounded-lg px-3 py-2 wrap-anywhere whitespace-pre-wrap",
                      message.is_mine ? "bg-emerald-700 text-white" : "bg-muted",
                    )}
                  >
                    {message.content}
                  </p>
                )}
                {message.is_mine && (
                  <div className="flex flex-wrap items-center justify-end gap-1 text-[0.85em] text-muted-foreground">
                    <span className="wrap-anywhere">{message.read_by.length > 0 ? `읽음 ${message.read_by.join(", ")}` : "안 읽음"}</span>
                    {deletingId === message.id ? (
                      <>
                        <Button
                          variant="destructive"
                          size="xs"
                          disabled={sending}
                          onClick={() => change(`/${message.id}/delete`, {}, () => setDeletingId(null))}
                        >
                          삭제
                        </Button>
                        <Button variant="outline" size="xs" onClick={() => setDeletingId(null)}>
                          취소
                        </Button>
                      </>
                    ) : (
                      <Button variant="ghost" size="icon-xs" aria-label="메시지 삭제" onClick={() => setDeletingId(message.id)}>
                        <Trash2 aria-hidden="true" />
                      </Button>
                    )}
                  </div>
                )}
              </li>
            ))}
          </ul>
          {error && (
            <p role="alert" className="bg-destructive/10 px-4 py-2 text-sm text-destructive">
              {error}
            </p>
          )}
          {isEmojiOpen && (
            <div role="group" aria-label="이모티콘 고르기" className="grid shrink-0 grid-cols-8 border-t px-3 pt-2">
              {EMOJIS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  aria-label={`${emoji} 넣기`}
                  onClick={() => addEmoji(emoji)}
                  className="rounded-md py-1 text-lg hover:bg-muted"
                >
                  {emoji}
                </button>
              ))}
            </div>
          )}
          <form onSubmit={send} className="flex gap-2 border-t p-3">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="이모티콘"
              aria-expanded={isEmojiOpen}
              onClick={() => setIsEmojiOpen(!isEmojiOpen)}
            >
              <Smile aria-hidden="true" />
            </Button>
            <Button type="button" variant="ghost" size="icon" aria-label="파일·이미지 올리기" onClick={() => setIsUploadOpen(true)}>
              <Paperclip aria-hidden="true" />
            </Button>
            <Input
              ref={inputRef}
              style={{ fontSize }}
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
          {isUploadOpen && <WorkshopFileDialog onClose={() => setIsUploadOpen(false)} onUpload={upload} />}
          {RESIZE_HANDLES.map(({ x, y, className }) => (
            <div
              key={`${x},${y}`}
              aria-hidden="true"
              data-resize={`${x},${y}`}
              className={cn("absolute touch-none", className)}
              onMouseDown={preventNativeDrag}
              onPointerDown={startDrag}
              onPointerMove={(event) => resize(event, x, y)}
              onPointerUp={endDrag}
              onPointerCancel={endDrag}
            />
          ))}
        </>
      )}
    </section>
  );
}
