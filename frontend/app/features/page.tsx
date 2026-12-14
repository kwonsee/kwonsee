// 피처 작업 (/features)

import { FileUpload } from "@/components/file-upload";

export default function FeaturesPage() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col pb-10 pl-4 pr-4 pt-2 sm:px-6">
      <h1 className="mb-4 text-xl font-bold">피처 작업</h1>
      <FileUpload />
    </main>
  );
}
