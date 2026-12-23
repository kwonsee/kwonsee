// 게임개발실: 프롬프트를 백엔드(/admin/game/prompts)를 거쳐 저장·수정·삭제하고 복사한다.
"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { ArrowLeft, Check, Copy, Pencil, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { PixelCharacter, SPRITE_HEIGHT, SPRITE_WIDTH } from "@/components/pixel-character";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { apiUrl } from "@/lib/api";
import { useSessionStore } from "@/stores/session-store";

// 백엔드 페이로드 형식 (backend/spokes/admin/game/domain/game_model.py 의 GamePrompt, GamePromptList)
type GamePrompt = { id: number; title: string; content: string; updated_at: string };
type GamePromptList = { prompts: GamePrompt[] };
type RequestResult = { prompts: GamePrompt[]; error: null } | { prompts: null; error: string };

const TITLE_MAX_LENGTH = 60;
const CONTENT_MAX_LENGTH = 10000;
const PROMPTS_PATH = "/admin/game/prompts";

// body 를 주면 저장(POST), 주지 않으면 조회(GET)한다. 어느 쪽이든 백엔드가 최신 목록을 돌려준다.
async function requestPrompts(accessToken: string, path = PROMPTS_PATH, body?: object): Promise<RequestResult> {
  try {
    const response = await fetch(apiUrl(path), {
      method: body ? "POST" : "GET",
      headers: { Authorization: `Bearer ${accessToken}`, ...(body && { "Content-Type": "application/json" }) },
      body: body && JSON.stringify(body),
    });
    const payload: unknown = await response.json().catch(() => null);
    if (response.ok && payload) return { prompts: (payload as GamePromptList).prompts, error: null };
    const detail = (payload as { detail?: unknown } | null)?.detail;
    return { prompts: null, error: typeof detail === "string" && detail ? detail : "프롬프트를 처리하지 못했습니다." };
  } catch {
    return { prompts: null, error: "백엔드 서버에 연결할 수 없습니다." };
  }
}

type PromptFormProps = { accessToken: string; prompt: GamePrompt | null; onSaved: (prompts: GamePrompt[]) => void };

function PromptForm({ accessToken, prompt, onSaved }: PromptFormProps) {
  const [title, setTitle] = useState(prompt?.title ?? "");
  const [content, setContent] = useState(prompt?.content ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isEmpty = !title.trim() || !content.trim();

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving || isEmpty) return;
    setSaving(true);
    setError(null);
    const path = prompt ? `${PROMPTS_PATH}/${prompt.id}` : PROMPTS_PATH;
    const result = await requestPrompts(accessToken, path, { title: title.trim(), content: content.trim() });
    setSaving(false);
    if (result.prompts) onSaved(result.prompts);
    else setError(result.error);
  }

  return (
    <form onSubmit={save} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="prompt-title">제목 (최대 {TITLE_MAX_LENGTH}자)</Label>
        <Input
          id="prompt-title"
          value={title}
          maxLength={TITLE_MAX_LENGTH}
          required
          onChange={(event) => setTitle(event.target.value)}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="prompt-content">프롬프트</Label>
        <Textarea
          id="prompt-content"
          value={content}
          maxLength={CONTENT_MAX_LENGTH}
          required
          className="field-sizing-fixed h-[45svh] resize-none"
          onChange={(event) => setContent(event.target.value)}
        />
      </div>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <Button type="submit" className="w-full" disabled={saving || isEmpty}>
        {saving ? "저장 중..." : "저장"}
      </Button>
    </form>
  );
}

type PromptCardProps = { prompt: GamePrompt; onEdit: () => void; onDelete: () => Promise<void> };

function PromptCard({ prompt, onEdit, onDelete }: PromptCardProps) {
  const [copyStatus, setCopyStatus] = useState<"idle" | "copied" | "failed">("idle");
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(prompt.content);
      setCopyStatus("copied");
    } catch {
      setCopyStatus("failed");
    }
    window.setTimeout(() => setCopyStatus("idle"), 2000);
  }

  async function remove() {
    setDeleting(true);
    await onDelete();
    setDeleting(false);
    setConfirming(false);
  }

  return (
    <li className="space-y-4 rounded-2xl border border-sky-200/15 bg-neutral-900/70 p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-bold text-sky-300">{prompt.title}</h2>
          <p className="mt-1 text-xs text-neutral-400">
            {new Date(prompt.updated_at).toLocaleString("ko-KR", { dateStyle: "medium", timeStyle: "short" })} 저장
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {confirming ? (
            <>
              <Button variant="destructive" size="sm" onClick={remove} disabled={deleting}>
                {deleting ? "삭제 중..." : "정말 삭제"}
              </Button>
              <Button variant="secondary" size="sm" onClick={() => setConfirming(false)} disabled={deleting}>
                취소
              </Button>
            </>
          ) : (
            <>
              <Button variant="secondary" size="sm" onClick={copy}>
                {copyStatus === "copied" ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
                <span aria-live="polite">{{ idle: "복사", copied: "복사됨", failed: "복사 실패" }[copyStatus]}</span>
              </Button>
              <Button variant="secondary" size="sm" onClick={onEdit}>
                <Pencil aria-hidden="true" />
                수정
              </Button>
              <Button variant="secondary" size="sm" onClick={() => setConfirming(true)}>
                <Trash2 aria-hidden="true" />
                삭제
              </Button>
            </>
          )}
        </div>
      </div>
      <p className="max-h-96 overflow-y-auto whitespace-pre-wrap rounded-xl bg-neutral-950 p-4 text-sm leading-relaxed text-neutral-200">
        {prompt.content}
      </p>
    </li>
  );
}

export function GameStudio() {
  const accessToken = useSessionStore((state) => state.session?.accessToken ?? "");
  // null 이면 불러오는 중이다.
  const [prompts, setPrompts] = useState<GamePrompt[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  // "new" 는 새 프롬프트, null 은 창이 닫힌 상태다.
  const [editing, setEditing] = useState<GamePrompt | "new" | null>(null);

  useEffect(() => {
    let ignore = false;
    void requestPrompts(accessToken).then((result) => {
      if (ignore) return;
      setPrompts(result.prompts);
      setError(result.error);
    });
    return () => {
      ignore = true;
    };
  }, [accessToken]);

  async function remove(id: number) {
    const result = await requestPrompts(accessToken, `${PROMPTS_PATH}/${id}/delete`, {});
    if (result.prompts) setPrompts(result.prompts);
    setError(result.error);
  }

  function handleSaved(next: GamePrompt[]) {
    setPrompts(next);
    setError(null);
    setEditing(null);
  }

  return (
    <main className="flex-1 break-keep bg-neutral-950 px-4 py-8 text-neutral-100 sm:px-6">
      <div className="mx-auto max-w-4xl space-y-6">
        <Link href="/admin" className="inline-flex items-center gap-1 text-sm text-neutral-400 hover:text-sky-300">
          <ArrowLeft className="size-4" aria-hidden="true" />
          라운지로 돌아가기
        </Link>

        <section className="flex flex-wrap items-center gap-5 rounded-2xl border border-sky-200/15 bg-neutral-900/70 p-5">
          <svg viewBox={`0 0 ${SPRITE_WIDTH} ${SPRITE_HEIGHT}`} className="h-[108px] w-24 shrink-0" aria-hidden="true">
            <PixelCharacter character="cctv" shirt="#3b7dd8" />
          </svg>
          <div className="flex-1">
            <p className="text-xs text-sky-200/70">게이머</p>
            <h1 className="text-2xl font-bold text-sky-300">게임개발실</h1>
            <p className="mt-1 text-sm text-neutral-400">에이전트에게 줄 프롬프트를 저장해 두고 꺼내 씁니다.</p>
          </div>
          <Button variant="secondary" onClick={() => setEditing("new")}>
            <Plus aria-hidden="true" />새 프롬프트
          </Button>
        </section>

        {error && (
          <p role="alert" className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300">
            {error}
          </p>
        )}
        {prompts === null && !error && <p className="text-sm text-neutral-400">프롬프트를 불러오는 중입니다.</p>}
        {prompts?.length === 0 && <p className="text-sm text-neutral-400">저장한 프롬프트가 없습니다.</p>}
        {prompts && (
          <ul className="space-y-4">
            {prompts.map((prompt) => (
              <PromptCard key={prompt.id} prompt={prompt} onEdit={() => setEditing(prompt)} onDelete={() => remove(prompt.id)} />
            ))}
          </ul>
        )}
      </div>

      <Dialog open={editing !== null} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editing === "new" ? "새 프롬프트" : "프롬프트 수정"}</DialogTitle>
            <DialogDescription>저장만 하고 실행하지는 않습니다. 비밀번호나 API 키는 적지 마세요.</DialogDescription>
          </DialogHeader>
          {editing && (
            <PromptForm accessToken={accessToken} prompt={editing === "new" ? null : editing} onSaved={handleSaved} />
          )}
        </DialogContent>
      </Dialog>
    </main>
  );
}
