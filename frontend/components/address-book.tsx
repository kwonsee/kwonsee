// 주소록: 백엔드(GET /admin/mail/address-book, 관리자 로그인 필요)가 돌려준 회원 목록만 보여 준다.
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { apiUrl } from "@/lib/api";
import { useSessionStore } from "@/stores/session-store";

// 백엔드 페이로드 형식 (backend/spokes/admin/mail/adapter/inbound/api/v1/schema/mail_schema.py 의 AddressBookMember, AddressBook)
type AddressBookMember = {
  id: number;
  name: string;
  email: string;
  team: string;
};
type AddressBook = {
  items: AddressBookMember[];
  total_count: number;
};
type BookResult = { token: string; data: AddressBook | null; error: string | null };

function errorText(detail: unknown, fallback: string): string {
  return typeof detail === "string" && detail ? detail : fallback;
}

export function AddressBookList() {
  const session = useSessionStore((state) => state.session);
  const [result, setResult] = useState<BookResult | null>(null);
  const accessToken = session?.accessToken ?? null;

  useEffect(() => {
    if (!accessToken) return;
    let ignore = false;
    async function load() {
      try {
        const response = await fetch(apiUrl("/admin/mail/address-book"), {
          headers: { Authorization: `Bearer ${accessToken}` },
        });
        const payload: unknown = await response.json().catch(() => null);
        if (ignore || !accessToken) return;
        if (!response.ok) {
          const detail = (payload as { detail?: unknown } | null)?.detail;
          setResult({ token: accessToken, data: null, error: errorText(detail, "주소록을 불러오지 못했습니다.") });
          return;
        }
        setResult({ token: accessToken, data: payload as AddressBook, error: null });
      } catch {
        if (!ignore && accessToken) {
          setResult({ token: accessToken, data: null, error: "백엔드 서버에 연결할 수 없어 주소록을 불러오지 못했습니다." });
        }
      }
    }
    load();
    return () => {
      ignore = true;
    };
  }, [accessToken]);

  if (!accessToken) {
    return (
      <div className="flex flex-col items-start gap-3 text-sm text-neutral-300">
        <p>주소록은 관리자로 로그인한 뒤 볼 수 있습니다.</p>
        <Button asChild size="sm" className="bg-amber-300 text-neutral-950 hover:bg-amber-200">
          <Link href="/login">로그인</Link>
        </Button>
      </div>
    );
  }

  const current = result?.token === accessToken ? result : null;
  if (!current) return <p className="text-sm text-neutral-400">주소록을 불러오는 중입니다.</p>;
  if (current.error || !current.data) {
    return (
      <p role="alert" className="text-sm text-red-400">
        {current.error}
      </p>
    );
  }

  const { items, total_count } = current.data;

  return (
    <div className="space-y-4">
      <p className="text-xs text-neutral-400">전체 회원 {total_count.toLocaleString()}명</p>

      {items.length === 0 ? (
        <p className="rounded-xl border border-dashed border-neutral-700 p-6 text-center text-sm text-neutral-400">
          등록된 회원이 없습니다.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-amber-200/15">
          <table className="w-full text-left text-sm">
            <thead className="bg-neutral-950/60 text-xs text-neutral-400">
              <tr>
                <th scope="col" className="px-4 py-2 font-medium">이름</th>
                <th scope="col" className="px-4 py-2 font-medium">이메일</th>
                <th scope="col" className="px-4 py-2 font-medium">팀</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-amber-200/10">
              {items.map((member) => (
                <tr key={member.id} className="hover:bg-amber-300/5">
                  <td className="px-4 py-3 font-semibold text-amber-200">{member.name || "-"}</td>
                  <td className="px-4 py-3 text-neutral-300">{member.email}</td>
                  <td className="px-4 py-3 text-neutral-300">{member.team || "-"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
