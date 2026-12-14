// 피처 작업 파일 업로드: CSV·엑셀(.xlsx, .xls) 파일을 끌어다 놓거나 고르면 바로 백엔드(POST /feature/upload)로 보내고,
// 백엔드가 저장을 확인해 준 결과(행 수·열 수)만 '저장됨'으로 표시한다.
"use client";

import { FileSpreadsheet, Upload, X } from "lucide-react";
import { useRef, useState } from "react";
import type { DragEvent } from "react";
import { apiUrl } from "@/lib/api";

const ACCEPT_EXTENSIONS = [".csv", ".xlsx", ".xls"];

// 백엔드 페이로드 형식 (backend/launcher/feature/model/feature_model.py 의 FeatureUploadResult)
type UploadedFile = {
  file_name: string;
  size_bytes: number;
  row_count: number;
  columns: string[];
  csv_file_name: string | null;
};
type FeatureUploadResult = { files: UploadedFile[] };

type UploadItem = {
  id: number;
  name: string;
  size: number;
  status: "uploading" | "saved" | "error";
  saved?: UploadedFile;
  message?: string;
};

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

let nextId = 0;

export function FileUpload() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [items, setItems] = useState<UploadItem[]>([]);
  const [dragging, setDragging] = useState(false);
  const [rejected, setRejected] = useState<string[]>([]);

  async function uploadFiles(list: FileList | null) {
    if (!list || list.length === 0) return;
    const picked = Array.from(list);
    const accepted = picked.filter((file) =>
      ACCEPT_EXTENSIONS.some((extension) => file.name.toLowerCase().endsWith(extension)),
    );
    setRejected(picked.filter((file) => !accepted.includes(file)).map((file) => file.name));
    if (accepted.length === 0) return;

    const batch: UploadItem[] = accepted.map((file) => ({
      id: nextId++,
      name: file.name,
      size: file.size,
      status: "uploading",
    }));
    const ids = new Set(batch.map((item) => item.id));
    setItems((prev) => [...batch, ...prev]);

    const formData = new FormData();
    accepted.forEach((file) => formData.append("files", file));
    try {
      const response = await fetch(apiUrl("/feature/upload"), { method: "POST", body: formData });
      if (!response.ok) {
        const payload: { detail?: unknown } = await response.json().catch(() => ({}));
        throw new Error(typeof payload.detail === "string" ? payload.detail : "업로드에 실패했습니다.");
      }
      const payload: FeatureUploadResult = await response.json();
      // 백엔드는 보낸 순서대로 결과를 돌려준다.
      setItems((prev) =>
        prev.map((item) => {
          if (!ids.has(item.id)) return item;
          const saved = payload.files[batch.findIndex((b) => b.id === item.id)];
          return saved
            ? { ...item, status: "saved", saved }
            : { ...item, status: "error", message: "저장 결과를 받지 못했습니다." };
        }),
      );
    } catch (error) {
      const message =
        error instanceof TypeError
          ? "백엔드에 연결할 수 없습니다."
          : error instanceof Error
            ? error.message
            : "업로드에 실패했습니다.";
      setItems((prev) => prev.map((item) => (ids.has(item.id) ? { ...item, status: "error", message } : item)));
    }
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    uploadFiles(event.dataTransfer.files);
  }

  return (
    <div className="rounded-2xl border border-border bg-card p-5 text-card-foreground sm:p-6">
      <h2 className="text-lg font-semibold">파일 업로드</h2>
      <p className="mt-1 text-sm text-foreground/80">
        피처 작업에 사용할 CSV·엑셀 파일을 올리면 바로 서버에 저장됩니다.
      </p>

      <div
        role="button"
        tabIndex={0}
        aria-label="파일 선택"
        onClick={() => inputRef.current?.click()}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        className={`mt-4 flex cursor-pointer flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed px-4 py-12 text-center transition-colors ${
          dragging ? "border-foreground/60 bg-foreground/5" : "border-foreground/20 hover:bg-foreground/5"
        }`}
      >
        <Upload className="size-8 text-foreground/60" strokeWidth={1.75} />
        <p className="font-medium">파일을 끌어다 놓거나 클릭해 선택하세요</p>
        <p className="text-sm text-foreground/60">CSV(UTF-8)·엑셀(.xlsx, .xls, 첫 시트) 파일 · 파일당 최대 10MB</p>
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPT_EXTENSIONS.join(",")}
          multiple
          className="hidden"
          onChange={(event) => {
            uploadFiles(event.target.files);
            event.target.value = "";
          }}
        />
      </div>

      {rejected.length > 0 && (
        <p role="alert" className="mt-3 text-sm text-red-500">
          CSV·엑셀(.xlsx, .xls) 파일이 아니어서 제외했습니다: {rejected.join(", ")}
        </p>
      )}

      {items.length > 0 && (
        <ul className="mt-4 flex flex-col gap-2">
          {items.map((item) => (
            <li
              key={item.id}
              className="flex items-center gap-3 rounded-lg border border-foreground/15 px-3 py-2 text-sm"
            >
              <FileSpreadsheet className="size-5 shrink-0 text-foreground/60" strokeWidth={1.75} />
              <div className="min-w-0 flex-1">
                <p className="truncate">{item.saved?.file_name ?? item.name}</p>
                {item.status === "saved" && item.saved && (
                  <p className="text-xs text-foreground/60">
                    {item.saved.row_count}행 · 열 {item.saved.columns.length}개 ({item.saved.columns.join(", ")})
                  </p>
                )}
                {item.status === "saved" && item.saved?.csv_file_name && (
                  <p className="text-xs text-foreground/60">CSV 사본: {item.saved.csv_file_name}</p>
                )}
                {item.status === "error" && <p className="text-xs text-red-500">{item.message}</p>}
              </div>
              <span className="shrink-0 text-foreground/60">{formatSize(item.saved?.size_bytes ?? item.size)}</span>
              <span
                className={`shrink-0 text-xs font-medium ${
                  item.status === "saved"
                    ? "text-green-600"
                    : item.status === "error"
                      ? "text-red-500"
                      : "text-foreground/60"
                }`}
              >
                {item.status === "saved" ? "저장됨" : item.status === "error" ? "실패" : "업로드 중..."}
              </span>
              <button
                type="button"
                aria-label={`${item.name} 목록에서 빼기`}
                onClick={() => setItems((prev) => prev.filter((other) => other.id !== item.id))}
                className="cursor-pointer rounded p-1 text-foreground/60 hover:bg-foreground/10 hover:text-foreground"
              >
                <X className="size-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
