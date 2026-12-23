// 주소록 (/mail/address-book): 메일 관리의 [주소록] 버튼으로 들어온다. 회원 목록은 AddressBookList 가 백엔드(/admin/mail/address-book)를 거쳐 가져온다.

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { AdminGate } from "@/components/admin-gate";
import { AddressBookList } from "@/components/address-book";

export default function AddressBookPage() {
  return (
    <AdminGate>
      <main className="flex-1 break-keep bg-neutral-950 px-4 py-8 text-neutral-100 sm:px-6">
        <div className="mx-auto max-w-4xl space-y-6">
          <Link href="/mail" className="inline-flex items-center gap-1 text-sm text-neutral-400 hover:text-amber-300">
            <ArrowLeft className="size-4" aria-hidden="true" />
            메일 관리로 돌아가기
          </Link>

          <section aria-labelledby="address-book-title" className="rounded-2xl border border-amber-200/15 bg-neutral-900/70 p-5">
            <h1 id="address-book-title" className="text-2xl font-bold">
              주소록
            </h1>
            <div className="mt-5">
              <AddressBookList />
            </div>
          </section>
        </div>
      </main>
    </AdminGate>
  );
}
