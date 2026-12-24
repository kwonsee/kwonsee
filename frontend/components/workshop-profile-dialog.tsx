// 내 캐릭터 설정: 작업장에 보일 내 이름·직책·캐릭터를 골라 백엔드(POST /workspace/profile)에 저장하고, 비밀번호도 변경한다.
"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { UserPen } from "lucide-react";
import { PixelCharacter, SPRITE_HEIGHT, SPRITE_WIDTH } from "@/components/pixel-character";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ROOMS, type WorkshopCharacter, type WorkspaceMember, type WorkspaceTeam } from "@/components/workshop-scene";
import { apiUrl } from "@/lib/api";
import { cn } from "@/lib/utils";

const NAME_MAX_LENGTH = 8;
const JOB_TITLE_MAX_LENGTH = 10;
const CHARACTERS: { id: WorkshopCharacter; label: string }[] = [
  { id: "feature", label: "올림머리 안경" },
  { id: "cctv", label: "짧은 머리 안경" },
  { id: "map", label: "갈색 긴 머리" },
  { id: "guide", label: "금발 긴 머리" },
  { id: "titanic", label: "선장 모자" },
  { id: "mail", label: "초록 모자" },
  { id: "persona", label: "보라 후드" },
  { id: "chatbot", label: "로봇" },
];

type ProfileProps = { me: WorkspaceMember; accessToken: string; onSaved: (team: WorkspaceTeam) => void };

function ProfileForm({ me, accessToken, onSaved }: ProfileProps) {
  const room = ROOMS.find((item) => item.id === me.workshop_room);
  const [name, setName] = useState(me.name);
  const [jobTitle, setJobTitle] = useState(me.job_title ?? "");
  const [character, setCharacter] = useState<WorkshopCharacter>(me.workshop_character ?? room?.character ?? "feature");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving || !name.trim()) return;
    setSaving(true);
    setError(null);
    try {
      const response = await fetch(apiUrl("/workspace/profile"), {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${accessToken}` },
        body: JSON.stringify({ name: name.trim(), workshop_character: character, job_title: jobTitle.trim() }),
      });
      const payload: unknown = await response.json().catch(() => null);
      if (!response.ok || !payload) {
        const detail = (payload as { detail?: unknown } | null)?.detail;
        setError(typeof detail === "string" && detail ? detail : "이름과 캐릭터를 저장하지 못했습니다.");
        return;
      }
      onSaved(payload as WorkspaceTeam);
    } catch {
      setError("백엔드 서버에 연결할 수 없어 저장하지 못했습니다.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={save} className="space-y-5">
      <div className="space-y-2">
        <Label htmlFor="workshop-name">이름 (최대 {NAME_MAX_LENGTH}자)</Label>
        <Input
          id="workshop-name"
          value={name}
          maxLength={NAME_MAX_LENGTH}
          required
          onChange={(event) => setName(event.target.value)}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="workshop-job-title">직책 (최대 {JOB_TITLE_MAX_LENGTH}자)</Label>
        <Input
          id="workshop-job-title"
          value={jobTitle}
          maxLength={JOB_TITLE_MAX_LENGTH}
          placeholder="비워 두면 기본 직책으로 돌아갑니다"
          onChange={(event) => setJobTitle(event.target.value)}
        />
      </div>

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">캐릭터</legend>
        <div className="grid grid-cols-4 gap-2">
          {CHARACTERS.map((item) => (
            <label
              key={item.id}
              className={cn(
                "flex cursor-pointer flex-col items-center gap-1 rounded-xl border-2 p-2 text-center text-xs has-focus-visible:ring-3 has-focus-visible:ring-ring/50",
                character === item.id ? "border-emerald-600 bg-emerald-600/10" : "border-border hover:bg-muted",
              )}
            >
              <input
                type="radio"
                name="workshop-character"
                value={item.id}
                checked={character === item.id}
                onChange={() => setCharacter(item.id)}
                className="sr-only"
              />
              <svg viewBox={`0 0 ${SPRITE_WIDTH} ${SPRITE_HEIGHT}`} className="h-[72px] w-16" aria-hidden="true">
                <PixelCharacter character={item.id} shirt={room?.shirt ?? "#5d9446"} />
              </svg>
              {item.label}
            </label>
          ))}
        </div>
      </fieldset>

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <Button type="submit" className="w-full" disabled={saving || !name.trim()}>
        {saving ? "저장 중..." : "저장"}
      </Button>
    </form>
  );
}

type PasswordFormProps = { accessToken: string };

type PasswordResponse = {
  ok?: boolean;
  detail?: string;
};

function PasswordForm({ accessToken }: PasswordFormProps) {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving || !currentPassword || !newPassword || !confirmPassword) return;

    setError(null);
    setSuccess(null);

    if (newPassword.length < 6) {
      setError("새 비밀번호는 6자 이상이어야 합니다.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("새 비밀번호가 일치하지 않습니다.");
      return;
    }
    if (currentPassword === newPassword) {
      setError("새 비밀번호는 현재 비밀번호와 달라야 합니다.");
      return;
    }

    setSaving(true);
    try {
      const response = await fetch(apiUrl("/workspace/password"), {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${accessToken}` },
        body: JSON.stringify({ current_password: currentPassword, new_password: newPassword }),
      });
      const payload = (await response.json().catch(() => null)) as PasswordResponse | null;
      if (!response.ok || payload?.ok !== true) {
        const detail = payload?.detail;
        setError(typeof detail === "string" && detail ? detail : "비밀번호를 변경하지 못했습니다.");
        return;
      }
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setSuccess(payload.detail ?? "비밀번호가 변경되었습니다.");
    } catch {
      setError("백엔드 서버에 연결할 수 없어 비밀번호를 변경하지 못했습니다.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={save} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="workshop-current-password">현재 비밀번호</Label>
        <Input
          id="workshop-current-password"
          type="password"
          autoComplete="current-password"
          value={currentPassword}
          required
          onChange={(event) => setCurrentPassword(event.target.value)}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="workshop-new-password">새 비밀번호 (6자 이상)</Label>
        <Input
          id="workshop-new-password"
          type="password"
          autoComplete="new-password"
          minLength={6}
          value={newPassword}
          required
          onChange={(event) => setNewPassword(event.target.value)}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="workshop-confirm-password">새 비밀번호 확인</Label>
        <Input
          id="workshop-confirm-password"
          type="password"
          autoComplete="new-password"
          minLength={6}
          value={confirmPassword}
          required
          onChange={(event) => setConfirmPassword(event.target.value)}
        />
      </div>

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      {success && (
        <p role="status" className="text-sm text-emerald-600 dark:text-emerald-400">
          {success}
        </p>
      )}
      <Button
        type="submit"
        className="w-full"
        disabled={saving || !currentPassword || !newPassword || !confirmPassword}
      >
        {saving ? "변경 중..." : "비밀번호 변경"}
      </Button>
    </form>
  );
}

export function WorkshopProfileDialog({ onSaved, ...props }: ProfileProps) {
  const [open, setOpen] = useState(false);

  function handleSaved(team: WorkspaceTeam) {
    onSaved(team);
    setOpen(false);
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="bg-emerald-700 text-white hover:bg-emerald-600">
          <UserPen aria-hidden="true" />내 캐릭터 설정
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>내 캐릭터 설정</DialogTitle>
          <DialogDescription>작업장에 보이는 이름·직책·캐릭터와 로그인 비밀번호를 변경할 수 있습니다.</DialogDescription>
        </DialogHeader>
        <Tabs defaultValue="profile" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="profile">캐릭터</TabsTrigger>
            <TabsTrigger value="password">비밀번호</TabsTrigger>
          </TabsList>
          <TabsContent value="profile" className="pt-3">
            <ProfileForm {...props} onSaved={handleSaved} />
          </TabsContent>
          <TabsContent value="password" className="pt-3">
            <PasswordForm accessToken={props.accessToken} />
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
