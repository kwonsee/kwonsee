// 메일 관리: [메일 목록](기본)과 [메일 쓰기]를 버튼으로 바꿔 본다.
// 목록은 백엔드(GET /mail/list, 관리자 로그인 필요)가 20개씩 돌려준 것만 보여 준다. 쓰기는 백엔드(POST /send-email)로 보낸다.
"use client";

import { useEffect, useRef, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { ChevronDown, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, Paperclip, X } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { apiUrl } from "@/lib/api";
import { useSessionStore } from "@/stores/session-store";

// 백엔드 페이로드 형식 (backend/launcher/mail/model/mail_model.py 의 MailItem, MailPage)
type MailItem = {
  id: number;
  reply_to: string;
  message: string;
  attachment_names: string[];
  created_at: string;
};
type MailPage = {
  items: MailItem[];
  page: number;
  page_size: number;
  total_count: number;
  total_pages: number;
};
type MailResponse = { ok?: boolean; detail?: unknown };

type View = "list" | "write";
type ListResult = { key: string; data: MailPage | null; error: string | null };

const PAGE_BLOCK_SIZE = 10;
const MAX_ATTACHMENTS = 3;

const tabClass = (active: boolean) =>
  `rounded-lg border px-3 py-1.5 text-sm transition-colors ${
    active
      ? "border-amber-300/60 bg-amber-300/15 text-amber-300"
      : "border-amber-200/15 text-neutral-300 hover:border-amber-300/50"
  }`;

function errorText(detail: unknown, fallback: string): string {
  return typeof detail === "string" && detail ? detail : fallback;
}

function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString("ko-KR", { dateStyle: "medium", timeStyle: "short" });
}

function MailList() {
  const session = useSessionStore((state) => state.session);
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<ListResult | null>(null);
  const accessToken = session?.accessToken ?? null;
  const requestKey = `${accessToken ?? ""}:${page}`;

  useEffect(() => {
    if (!accessToken) return;
    let ignore = false;
    async function load() {
      try {
        const response = await fetch(apiUrl(`/mail/list?page=${page}`), {
          headers: { Authorization: `Bearer ${accessToken}` },
        });
        const payload: unknown = await response.json().catch(() => null);
        if (ignore) return;
        if (!response.ok) {
          const detail = (payload as MailResponse | null)?.detail;
          setResult({ key: requestKey, data: null, error: errorText(detail, "메일 목록을 불러오지 못했습니다.") });
          return;
        }
        setResult({ key: requestKey, data: payload as MailPage, error: null });
      } catch {
        if (!ignore) {
          setResult({ key: requestKey, data: null, error: "백엔드 서버에 연결할 수 없어 메일 목록을 불러오지 못했습니다." });
        }
      }
    }
    load();
    return () => {
      ignore = true;
    };
  }, [accessToken, page, requestKey]);

  if (!accessToken) {
    return (
      <div className="flex flex-col items-start gap-3 text-sm text-neutral-300">
        <p>메일 목록은 관리자로 로그인한 뒤 볼 수 있습니다.</p>
        <Button asChild size="sm" className="bg-amber-300 text-neutral-950 hover:bg-amber-200">
          <Link href="/login">로그인</Link>
        </Button>
      </div>
    );
  }

  const current = result?.key === requestKey ? result : null;
  if (!current) return <p className="text-sm text-neutral-400">메일 목록을 불러오는 중입니다.</p>;
  if (current.error || !current.data) {
    return (
      <p role="alert" className="text-sm text-red-400">
        {current.error}
      </p>
    );
  }

  const { items, total_count, total_pages } = current.data;
  const blockStart = Math.floor((page - 1) / PAGE_BLOCK_SIZE) * PAGE_BLOCK_SIZE + 1;
  const blockEnd = Math.min(blockStart + PAGE_BLOCK_SIZE - 1, total_pages);
  const pageNumbers = Array.from({ length: blockEnd - blockStart + 1 }, (_, index) => blockStart + index);
  const pagerButton = "flex size-8 items-center justify-center rounded-md border border-amber-200/15 text-sm disabled:opacity-30";

  return (
    <div className="space-y-4">
      <p className="text-xs text-neutral-400">
        전체 {total_count.toLocaleString()}통 · {page} / {total_pages} 페이지
      </p>

      {items.length === 0 ? (
        <p className="rounded-xl border border-dashed border-neutral-700 p-6 text-center text-sm text-neutral-400">
          받은 메일이 없습니다.
        </p>
      ) : (
        <ul className="divide-y divide-amber-200/10 overflow-hidden rounded-xl border border-amber-200/15">
          {items.map((mail) => (
            <li key={mail.id}>
              <details className="group">
                <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-3 hover:bg-amber-300/5 [&::-webkit-details-marker]:hidden">
                  <span className="w-44 shrink-0 truncate text-sm font-semibold text-amber-200">{mail.reply_to}</span>
                  <span className="min-w-0 flex-1 truncate text-sm text-neutral-300">{mail.message}</span>
                  {mail.attachment_names.length > 0 && (
                    <Paperclip className="size-3.5 shrink-0 text-neutral-400" aria-label="첨부파일 있음" />
                  )}
                  <span className="hidden shrink-0 text-xs text-neutral-500 sm:inline">{formatDate(mail.created_at)}</span>
                  <ChevronDown className="size-4 shrink-0 text-neutral-400 transition-transform group-open:rotate-180" aria-hidden="true" />
                </summary>
                <div className="space-y-3 border-t border-amber-200/10 bg-neutral-950/60 px-4 py-4 text-sm">
                  <p className="text-xs text-neutral-400">
                    회신받을 이메일 {mail.reply_to} · {formatDate(mail.created_at)}
                  </p>
                  <p className="whitespace-pre-wrap text-neutral-200">{mail.message}</p>
                  {mail.attachment_names.length > 0 && (
                    <ul className="flex flex-wrap gap-1.5">
                      {mail.attachment_names.map((name) => (
                        <li key={name} className="flex items-center gap-1 rounded-md bg-neutral-800 px-2 py-1 text-xs">
                          <Paperclip className="size-3" aria-hidden="true" />
                          {name}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </details>
            </li>
          ))}
        </ul>
      )}

      <nav aria-label="메일 목록 페이지" className="flex items-center justify-center gap-1">
        <button type="button" className={pagerButton} disabled={page === 1} onClick={() => setPage(1)} aria-label="첫 페이지">
          <ChevronsLeft className="size-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          className={pagerButton}
          disabled={blockStart === 1}
          onClick={() => setPage(blockStart - 1)}
          aria-label="이전 10페이지"
        >
          <ChevronLeft className="size-4" aria-hidden="true" />
        </button>
        {pageNumbers.map((number) => (
          <button
            key={number}
            type="button"
            aria-current={number === page ? "page" : undefined}
            onClick={() => setPage(number)}
            className={`${pagerButton} ${number === page ? "border-amber-300/60 bg-amber-300/15 font-bold text-amber-300" : "hover:border-amber-300/50"}`}
          >
            {number}
          </button>
        ))}
        <button
          type="button"
          className={pagerButton}
          disabled={blockEnd >= total_pages}
          onClick={() => setPage(blockEnd + 1)}
          aria-label="다음 10페이지"
        >
          <ChevronRight className="size-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          className={pagerButton}
          disabled={page === total_pages}
          onClick={() => setPage(total_pages)}
          aria-label="마지막 페이지"
        >
          <ChevronsRight className="size-4" aria-hidden="true" />
        </button>
      </nav>
    </div>
  );
}

function MailWrite() {
  const [replyTo, setReplyTo] = useState("");
  const [message, setMessage] = useState("");
  const [attachments, setAttachments] = useState<File[]>([]);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  function handleSelectFiles(event: ChangeEvent<HTMLInputElement>) {
    const selected = Array.from(event.target.files ?? []);
    event.target.value = "";
    const next = [...attachments, ...selected];
    setError(next.length > MAX_ATTACHMENTS ? `첨부파일은 최대 ${MAX_ATTACHMENTS}개까지 추가할 수 있습니다.` : null);
    setAttachments(next.slice(0, MAX_ATTACHMENTS));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedReplyTo = replyTo.trim();
    const trimmedMessage = message.trim();
    if (!trimmedReplyTo || !trimmedMessage || sending) return;

    setError(null);
    setSuccess(null);
    setSending(true);
    try {
      const formData = new FormData();
      formData.append("reply_to", trimmedReplyTo);
      formData.append("message", trimmedMessage);
      for (const file of attachments) formData.append("attachments", file);

      const response = await fetch(apiUrl("/send-email"), { method: "POST", body: formData });
      const data: MailResponse = await response.json().catch(() => ({}));
      if (!response.ok || data.ok !== true) {
        setError(errorText(data.detail, "메일 전송에 실패했습니다."));
        return;
      }
      setSuccess(errorText(data.detail, "메일이 성공적으로 전송되었습니다."));
      setReplyTo("");
      setMessage("");
      setAttachments([]);
    } catch {
      setError("백엔드 서버에 연결할 수 없어 메일을 전송하지 못했습니다.");
    } finally {
      setSending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="mail-reply-to">회신받을 이메일</Label>
        <Input
          id="mail-reply-to"
          type="email"
          required
          value={replyTo}
          onChange={(event) => setReplyTo(event.target.value)}
          placeholder="you@example.com"
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="mail-message">내용</Label>
        <Textarea
          id="mail-message"
          required
          rows={8}
          value={message}
          onChange={(event) => setMessage(event.target.value)}
        />
      </div>
      <div className="space-y-2">
        <p className="text-xs text-neutral-400">첨부파일 (선택, 최대 3개) — 이미지 또는 PDF/TXT/DOC/HWP</p>
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept=".png,.jpg,.jpeg,.gif,.webp,.pdf,.txt,.doc,.docx,.hwp"
          onChange={handleSelectFiles}
          className="hidden"
        />
        <Button type="button" variant="outline" size="sm" onClick={() => fileInputRef.current?.click()}>
          <Paperclip className="size-4" aria-hidden="true" />
          파일 선택
        </Button>
        {attachments.length > 0 && (
          <ul className="flex flex-wrap gap-1.5">
            {attachments.map((file, index) => (
              <li key={`${file.name}-${index}`} className="flex items-center gap-1 rounded-md bg-neutral-800 px-2 py-1 text-xs">
                {file.name}
                <button
                  type="button"
                  aria-label={`${file.name} 첨부 취소`}
                  onClick={() => setAttachments(attachments.filter((_, itemIndex) => itemIndex !== index))}
                >
                  <X className="size-3" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      {error && (
        <p role="alert" className="text-sm text-red-400">
          {error}
        </p>
      )}
      {success && <p className="text-sm text-emerald-400">{success}</p>}
      <div className="flex justify-end">
        <Button type="submit" disabled={sending} className="bg-amber-300 text-neutral-950 hover:bg-amber-200">
          {sending ? "보내는 중..." : "보내기"}
        </Button>
      </div>
    </form>
  );
}

export function MailManager() {
  const [view, setView] = useState<View>("list");

  return (
    <section aria-labelledby="mail-title" className="rounded-2xl border border-amber-200/15 bg-neutral-900/70 p-5">
      <div className="flex flex-wrap items-center gap-3">
        <h1 id="mail-title" className="text-2xl font-bold">
          메일 관리
        </h1>
        <div className="flex gap-2" role="group" aria-label="메일 관리 화면 선택">
          <button type="button" aria-pressed={view === "list"} onClick={() => setView("list")} className={tabClass(view === "list")}>
            메일 목록
          </button>
          <button type="button" aria-pressed={view === "write"} onClick={() => setView("write")} className={tabClass(view === "write")}>
            메일 쓰기
          </button>
          <Link href="/mail/address-book" className={tabClass(false)}>
            주소록
          </Link>
        </div>
      </div>
      <div className="mt-5">{view === "list" ? <MailList /> : <MailWrite />}</div>
    </section>
  );
}
