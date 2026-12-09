import { useEffect, useRef, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { Check, Copy, FileText, Mail, Paperclip, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { apiUrl } from "@/lib/api";

const RECIPIENT_EMAIL = "kwonsee.ai@gmail.com";
const MAX_ATTACHMENTS = 3;

type MailDialogProps = {
  open: boolean;
  onClose: () => void;
};

type MailResponse = {
  ok?: boolean;
  detail?: string;
};

export function MailDialog({ open, onClose }: MailDialogProps) {
  const [replyTo, setReplyTo] = useState("");
  const [message, setMessage] = useState("");
  const [attachments, setAttachments] = useState<File[]>([]);
  const [copied, setCopied] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const imageInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  async function handleCopyEmail() {
    try {
      await navigator.clipboard.writeText(RECIPIENT_EMAIL);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("클립보드 복사에 실패했습니다. 주소를 직접 복사해 주세요.");
    }
  }

  function handleSelectFiles(event: ChangeEvent<HTMLInputElement>) {
    const selected = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (!selected.length) return;

    setError(null);
    setAttachments((prev) => {
      const next = [...prev, ...selected];
      if (next.length > MAX_ATTACHMENTS) {
        setError(`첨부파일은 최대 ${MAX_ATTACHMENTS}개까지 추가할 수 있습니다.`);
        return next.slice(0, MAX_ATTACHMENTS);
      }
      return next;
    });
  }

  function handleRemoveAttachment(index: number) {
    setAttachments((prev) => prev.filter((_, itemIndex) => itemIndex !== index));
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
      for (const file of attachments) {
        formData.append("attachments", file);
      }

      const response = await fetch(apiUrl("/mail"), {
        method: "POST",
        body: formData,
      });

      let data: MailResponse = {};
      try {
        data = await response.json();
      } catch {
        data = {};
      }

      if (!response.ok || data.ok !== true) {
        setError(data.detail ?? "메일 전송에 실패했습니다.");
        return;
      }

      setSuccess(data.detail ?? "메일이 성공적으로 전송되었습니다.");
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
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="mail-dialog-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-2xl border bg-background p-6 text-foreground shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl bg-muted">
              <Mail className="size-5" strokeWidth={1.75} />
            </div>
            <div>
              <h2 id="mail-dialog-title" className="text-lg font-bold">
                메일 보내기
              </h2>
              <p className="text-sm text-muted-foreground">
                아래에서 바로 보내거나, 본인 메일함에서 직접 발송하셔도 됩니다.
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="닫기"
            onClick={onClose}
            className="cursor-pointer rounded-lg p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <X className="size-5" />
          </button>
        </div>

        <div className="mt-5 rounded-xl border bg-muted/30 p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-muted-foreground">
              받는 사람 · 클릭하면 메일 주소가 복사됩니다
            </span>
            <a
              href={`mailto:${RECIPIENT_EMAIL}`}
              className="text-xs font-medium text-muted-foreground underline underline-offset-2 hover:text-foreground"
            >
              메일 앱 열기
            </a>
          </div>
          <div className="mt-2 flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopyEmail}
              className="inline-flex cursor-pointer items-center gap-2 rounded-lg border-2 border-foreground/80 bg-background px-3 py-1.5 text-sm font-semibold hover:bg-muted"
            >
              <span>{RECIPIENT_EMAIL}</span>
              {copied ? (
                <Check className="size-4 text-emerald-600" />
              ) : (
                <Copy className="size-4 text-muted-foreground" />
              )}
            </button>
            {copied && (
              <span className="text-xs font-medium text-emerald-600">
                복사되었습니다
              </span>
            )}
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            메일 주소를 복사해 본인 메일함에서 발송하셔도 됩니다. 아래 양식을
            이용하면 kwonsee에게 바로 전송됩니다.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="mail-reply-to" className="text-sm font-medium">
              회신받을 이메일
            </label>
            <Input
              id="mail-reply-to"
              type="email"
              placeholder="you@example.com"
              value={replyTo}
              onChange={(event) => setReplyTo(event.target.value)}
              required
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="mail-message" className="text-sm font-medium">
              내용
            </label>
            <textarea
              id="mail-message"
              rows={5}
              placeholder="전달할 내용을 입력하세요"
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              required
              className="w-full resize-y rounded-lg border border-input bg-transparent px-3 py-2 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
            />
          </div>

          <div className="flex flex-col gap-2">
            <span className="text-xs text-muted-foreground">
              첨부파일 (선택, 최대 3개) — 이미지 또는 PDF/TXT/DOC/HWP 첨부 가능
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={imageInputRef}
                type="file"
                accept="image/*"
                multiple
                hidden
                onChange={handleSelectFiles}
              />
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.txt,.doc,.docx,.hwp,image/*"
                multiple
                hidden
                onChange={handleSelectFiles}
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => imageInputRef.current?.click()}
                disabled={attachments.length >= MAX_ATTACHMENTS}
              >
                <Paperclip className="size-3.5" />
                이미지 선택
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => fileInputRef.current?.click()}
                disabled={attachments.length >= MAX_ATTACHMENTS}
              >
                <FileText className="size-3.5" />
                파일 선택
              </Button>
            </div>

            {attachments.length > 0 && (
              <ul className="flex flex-wrap gap-2 pt-1">
                {attachments.map((file, index) => (
                  <li
                    key={`${file.name}-${index}`}
                    className="inline-flex items-center gap-1.5 rounded-md border bg-muted/50 px-2.5 py-1 text-xs"
                  >
                    <span className="max-w-44 truncate">{file.name}</span>
                    <button
                      type="button"
                      aria-label={`${file.name} 제거`}
                      onClick={() => handleRemoveAttachment(index)}
                      className="cursor-pointer text-muted-foreground hover:text-foreground"
                    >
                      <X className="size-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {error && (
            <p className="text-sm text-destructive" role="alert">
              {error}
            </p>
          )}
          {success && (
            <p className="text-sm text-emerald-600" role="status">
              {success}
            </p>
          )}

          <div className="flex justify-end pt-1">
            <Button type="submit" disabled={sending || !replyTo.trim() || !message.trim()}>
              {sending ? "보내는 중..." : "보내기"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
