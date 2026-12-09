// 홈 (/)

import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";

export default function HomePage() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-5 pb-10 pl-4 pr-4 pt-2 sm:pl-24 sm:pr-6">
      <div className="mx-auto flex w-full max-w-md items-center gap-2 rounded-full border border-foreground/80 px-4 py-1.5">
        <Search className="size-4 shrink-0 text-foreground/70" strokeWidth={2} />
        <Input
          type="search"
          aria-label="search"
          placeholder="search"
          className="h-auto border-0 bg-transparent p-0 shadow-none focus-visible:ring-0 dark:bg-transparent"
        />
      </div>

      <section
        aria-label="메인 영역"
        className="h-72 w-full border border-foreground/80 bg-background sm:h-80 md:h-96"
      >
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="h-full w-full text-foreground/80"
          aria-hidden="true"
        >
          <line x1="0" y1="0" x2="100" y2="100" stroke="currentColor" strokeWidth="1" vectorEffect="non-scaling-stroke" />
          <line x1="100" y1="0" x2="0" y2="100" stroke="currentColor" strokeWidth="1" vectorEffect="non-scaling-stroke" />
        </svg>
      </section>

      <div className="flex justify-end">
        <fieldset className="h-44 w-full border border-foreground/80 p-3 sm:w-64">
          <legend className="px-1.5 text-sm text-foreground">Group Name</legend>
        </fieldset>
      </div>
    </main>
  );
}
