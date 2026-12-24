// 회의실 채팅의 파일·이미지 올리기 창과, 대화에 올라온 파일을 보여 주는 부분. 파일은 백엔드(/workspace/meeting-messages)로만 주고받는다.
"use client";

import { useEffect, useRef, useState } from "react";
import type { DragEvent } from "react";
import { Download, FileText, ImageIcon, Upload, X } from "lucide-react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { apiUrl } from "@/lib/api";
import { cn } from "@/lib/utils";

// 백엔드 페이로드 형식 (backend/spokes/workspace/teamroom/domain/workspace_model.py 의 MeetingFile)
export type MeetingFile = { name: string; size: number; is_image: boolean };

// 백엔드의 MEETING_FILE_MAX_BYTES 와 같다.
const FILE_MAX_BYTES = 4 * 1024 * 1024;

function sizeLabel(bytes: number): string {
  return bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))}KB` : `${(bytes / 1024 / 1024).toFixed(1)}MB`;
}

async function downloadFile(accessToken: string, messageId: number): Promise<Blob> {
  const response = await fetch(apiUrl(`/workspace/meeting-messages/${messageId}/file`), {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!response.ok) throw new Error("파일을 받지 못했습니다.");
  return response.blob();
}

type MeetingFileViewProps = { accessToken: string; messageId: number; file: MeetingFile };

export function MeetingFileView({ accessToken, messageId, file }: MeetingFileViewProps) {
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!file.is_image) return;
    let stopped = false;
    let url: string | undefined;
    downloadFile(accessToken, messageId)
      .then((blob) => {
        if (stopped) return;
        url = URL.createObjectURL(blob);
        setImageUrl(url);
      })
      .catch(() => {
        if (!stopped) setFailed(true);
      });
    return () => {
      stopped = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [accessToken, messageId, file.is_image]);

  async function save() {
    try {
      const url = URL.createObjectURL(await downloadFile(accessToken, messageId));
      const link = document.createElement("a");
      link.href = url;
      link.download = file.name;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1_000);
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }

  return (
    <div className="flex max-w-full flex-col gap-1">
      {file.is_image && !failed && (
        // 이미지가 늦게 떠도 대화가 밀리지 않도록 높이를 미리 잡아 둔다.
        <div className="flex h-40 min-w-24 items-center justify-center overflow-hidden rounded-lg bg-muted">
          {imageUrl ? (
            <a href={imageUrl} target="_blank" rel="noreferrer" title="크게 보기">
              <Image src={imageUrl} alt={file.name} width={320} height={160} unoptimized className="h-40 w-auto max-w-full object-contain" />
            </a>
          ) : (
            <ImageIcon className="size-6 text-muted-foreground" aria-label="이미지를 불러오는 중" />
          )}
        </div>
      )}
      <button
        type="button"
        onClick={save}
        title="내려받기"
        className="flex items-center gap-2 rounded-lg border px-3 py-2 text-left text-[0.85em] hover:bg-muted"
      >
        <Download className="size-4 shrink-0" aria-hidden="true" />
        <span className="wrap-anywhere">{file.name}</span>
        <span className="shrink-0 text-muted-foreground">{sizeLabel(file.size)}</span>
      </button>
      {failed && (
        <p role="alert" className="text-[0.85em] text-destructive">
          파일을 받지 못했습니다.
        </p>
      )}
    </div>
  );
}

type WorkshopFileDialogProps = { onClose: () => void; onUpload: (file: File, content: string) => Promise<void> };

export function WorkshopFileDialog({ onClose, onUpload }: WorkshopFileDialogProps) {
  const [files, setFiles] = useState<File[]>([]);
  const [content, setContent] = useState("");
  const [isOver, setIsOver] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  function addFiles(added: File[]) {
    const tooBig = added.filter((file) => file.size > FILE_MAX_BYTES);
    const empty = added.filter((file) => file.size === 0);
    setFiles((current) => [...current, ...added.filter((file) => file.size > 0 && file.size <= FILE_MAX_BYTES)]);
    setError(
      tooBig.length > 0
        ? `4MB가 넘는 파일은 올릴 수 없습니다: ${tooBig.map((file) => file.name).join(", ")}`
        : empty.length > 0
          ? `빈 파일은 올릴 수 없습니다: ${empty.map((file) => file.name).join(", ")}`
          : null,
    );
  }

  function drop(event: DragEvent) {
    event.preventDefault();
    setIsOver(false);
    if (!uploading) addFiles([...event.dataTransfer.files]);
  }

  // 한 개씩 차례로 올린다. 도중에 실패하면 아직 못 올린 파일만 남긴다. 설명은 첫 파일에 붙인다.
  async function upload() {
    setUploading(true);
    setError(null);
    let text = content.trim();
    try {
      for (const [index, file] of files.entries()) {
        await onUpload(file, text);
        text = "";
        setContent("");
        setFiles(files.slice(index + 1));
      }
      onClose();
    } catch (cause) {
      setError((cause as Error).message);
      setUploading(false);
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && !uploading && onClose()}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>파일·이미지 올리기</DialogTitle>
          <DialogDescription>한 개에 4MB까지 올릴 수 있습니다. 관리자도 함께 봅니다.</DialogDescription>
        </DialogHeader>
        <button
          type="button"
          disabled={uploading}
          onClick={() => inputRef.current?.click()}
          onDragOver={(event) => {
            event.preventDefault();
            setIsOver(true);
          }}
          onDragLeave={() => setIsOver(false)}
          onDrop={drop}
          className={cn(
            "flex flex-col items-center gap-2 rounded-lg border-2 border-dashed p-6 text-muted-foreground hover:bg-muted disabled:opacity-50",
            isOver && "border-emerald-600 bg-muted",
          )}
        >
          <Upload className="size-6" aria-hidden="true" />
          파일을 끌어다 놓거나 눌러서 고르세요
        </button>
        <input
          ref={inputRef}
          type="file"
          multiple
          hidden
          aria-label="올릴 파일"
          onChange={(event) => {
            addFiles([...(event.target.files ?? [])]);
            event.target.value = "";
          }}
        />
        {files.length > 0 && (
          <ul className="flex flex-col gap-1">
            {files.map((file, index) => (
              <li key={`${index}-${file.name}`} className="flex items-center gap-2 rounded-md bg-muted px-3 py-1">
                {file.type.startsWith("image/") ? (
                  <ImageIcon className="size-4 shrink-0" aria-hidden="true" />
                ) : (
                  <FileText className="size-4 shrink-0" aria-hidden="true" />
                )}
                <span className="min-w-0 flex-1 truncate">{file.name}</span>
                <span className="shrink-0 text-xs text-muted-foreground">{sizeLabel(file.size)}</span>
                <Button
                  variant="ghost"
                  size="icon-xs"
                  aria-label={`${file.name} 빼기`}
                  disabled={uploading}
                  onClick={() => setFiles(files.filter((_, other) => other !== index))}
                >
                  <X aria-hidden="true" />
                </Button>
              </li>
            ))}
          </ul>
        )}
        <Input
          value={content}
          onChange={(event) => setContent(event.target.value)}
          maxLength={500}
          disabled={uploading}
          placeholder="함께 보낼 글 (없어도 됩니다)"
          aria-label="함께 보낼 글"
          autoComplete="off"
        />
        {error && (
          <p role="alert" className="text-sm wrap-anywhere text-destructive">
            {error}
          </p>
        )}
        <Button disabled={uploading || files.length === 0} onClick={upload}>
          {uploading ? "올리는 중…" : files.length > 1 ? `${files.length}개 올리기` : "올리기"}
        </Button>
      </DialogContent>
    </Dialog>
  );
}
