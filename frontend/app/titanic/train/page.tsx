// 타이타닉 학습 데이터 (/titanic/train)

import { TitanicTrainTable } from "@/components/titanic-train-table";

export default function TitanicTrainPage() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col pb-10 pl-4 pr-4 pt-2 sm:pl-24 sm:pr-6">
      <h1 className="mb-4 text-xl font-bold">학습 데이터</h1>
      <TitanicTrainTable />
    </main>
  );
}
