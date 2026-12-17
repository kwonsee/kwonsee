// 피처 작업 파일 업로드: CSV·엑셀(.xlsx, .xls) 파일을 끌어다 놓거나 고르면 목록에 담고, 업로드 버튼을 누르면 백엔드(POST /feature/upload)로 보낸다.
// 백엔드가 저장을 확인해 준 파일 내용(앞 20행)만 아래 '업로드 결과' 표에 보여 준다.
"use client";

import { FileSpreadsheet, Upload, X } from "lucide-react";
import { useRef, useState } from "react";
import type { DragEvent } from "react";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { apiUrl } from "@/lib/api";

const ACCEPT_EXTENSIONS = [".csv", ".xlsx", ".xls"];

// 백엔드 페이로드 형식 (backend/launcher/feature/model/feature_model.py 의 FeatureUploadResult)
type UploadedFile = {
  file_name: string;
  size_bytes: number;
  row_count: number;
  columns: string[];
  preview_rows: string[][];
  csv_file_name: string | null;
};
type FeatureUploadResult = { files: UploadedFile[] };

type UploadItem = {
  id: number;
  file: File;
  status: "pending" | "uploading" | "saved" | "error";
  saved?: UploadedFile;
  message?: string;
};

const STATUS_LABELS: Record<UploadItem["status"], string> = {
  pending: "대기 중",
  uploading: "업로드 중...",
  saved: "저장됨",
  error: "실패",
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

  // 업로드 버튼을 누르면 보낼 파일: 아직 안 보낸 파일과 실패한 파일(다시 시도)
  const waiting = items.filter((item) => item.status === "pending" || item.status === "error");
  const results = items.flatMap((item) => (item.saved ? [{ id: item.id, name: item.file.name, ...item.saved }] : []));
  const uploading = items.some((item) => item.status === "uploading");

  function addFiles(list: FileList | null) {
    if (!list || list.length === 0) return;
    const picked = Array.from(list);
    const accepted = picked.filter((file) =>
      ACCEPT_EXTENSIONS.some((extension) => file.name.toLowerCase().endsWith(extension)),
    );
    setRejected(picked.filter((file) => !accepted.includes(file)).map((file) => file.name));
    if (accepted.length === 0) return;

    const added: UploadItem[] = accepted.map((file) => ({ id: nextId++, file, status: "pending" }));
    setItems((prev) => [...added, ...prev]);
  }

  async function uploadFiles() {
    const batch = waiting;
    const ids = new Set(batch.map((item) => item.id));
    setItems((prev) =>
      prev.map((item) => (ids.has(item.id) ? { ...item, status: "uploading", message: undefined } : item)),
    );

    const formData = new FormData();
    batch.forEach((item) => formData.append("files", item.file));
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
          // 미리보기가 없는 응답(이전 버전 서버)은 성공으로 처리하지 않는다.
          return Array.isArray(saved?.preview_rows)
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
    addFiles(event.dataTransfer.files);
  }

  return (
    <>
    <div className="rounded-2xl border border-border bg-card p-5 text-card-foreground sm:p-6">
      <h2 className="text-lg font-semibold">파일 업로드</h2>
      <p className="mt-1 text-sm text-foreground/80">
        피처 작업에 사용할 CSV·엑셀 파일을 고른 뒤 업로드 버튼을 누르면 서버에 저장됩니다.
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
            addFiles(event.target.files);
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
                <p className="truncate">{item.file.name}</p>
                {item.status === "error" && <p className="text-xs text-red-500">{item.message}</p>}
              </div>
              <span className="shrink-0 text-foreground/60">{formatSize(item.file.size)}</span>
              <span
                className={`shrink-0 text-xs font-medium ${
                  item.status === "saved"
                    ? "text-green-600"
                    : item.status === "error"
                      ? "text-red-500"
                      : "text-foreground/60"
                }`}
              >
                {STATUS_LABELS[item.status]}
              </span>
              <button
                type="button"
                aria-label={`${item.file.name} 목록에서 빼기`}
                onClick={() => setItems((prev) => prev.filter((other) => other.id !== item.id))}
                className="cursor-pointer rounded p-1 text-foreground/60 hover:bg-foreground/10 hover:text-foreground"
              >
                <X className="size-4" />
              </button>
            </li>
          ))}
        </ul>
      )}

      {items.length > 0 && (
        <div className="mt-4 flex justify-end">
          <Button type="button" onClick={uploadFiles} disabled={uploading || waiting.length === 0}>
            {uploading ? "업로드 중..." : "업로드"}
          </Button>
        </div>
      )}
    </div>

    {results.length > 0 && (
      <section
        aria-label="업로드 결과"
        className="mt-5 rounded-2xl border border-border bg-card p-5 text-card-foreground sm:p-6"
      >
        <h2 className="text-lg font-semibold">업로드 결과</h2>
        {results.map((result) => (
          <div key={result.id} className="mt-4">
            <p className="text-sm text-foreground/60">
              <span className="font-medium text-foreground">{result.name}</span> · {result.row_count}행 ·{" "}
              {result.columns.length}열
            </p>
            <div className="mt-2 overflow-hidden rounded-xl border border-foreground/15 [&>[data-slot=table-container]]:max-h-[28rem] [&>[data-slot=table-container]]:overflow-auto">
              <Table>
                <TableHeader className="sticky top-0 bg-muted">
                  <TableRow>
                    {result.columns.map((column, index) => (
                      <TableHead key={index}>{column}</TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {result.preview_rows.map((row, rowIndex) => (
                    <TableRow key={rowIndex}>
                      {row.map((cell, index) => (
                        <TableCell key={index}>{cell}</TableCell>
                      ))}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>
        ))}
        <p className="mt-3 text-xs text-foreground/60">앞 20행만 보여줍니다. 엑셀은 첫 번째 시트를 읽습니다.</p>
      </section>
    )}
    </>
  );
}
