// 타이타닉 (/titanic)

import Image from "next/image";
import { TitanicDashboard } from "@/components/titanic-dashboard";
import heroImage from "@/public/titanic-hero.png";

export default function TitanicPage() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col pb-10 pl-4 pr-4 pt-2 sm:pl-24 sm:pr-6">
      <section aria-label="타이타닉 히어로" className="overflow-hidden rounded-2xl bg-black">
        <Image
          src={heroImage}
          alt="밤바다에서 침몰하는 타이타닉호"
          priority
          sizes="(min-width: 1024px) 64rem, 100vw"
          className="h-72 w-full object-cover sm:h-96 md:h-[28rem]"
        />
      </section>

      <div className="mt-6">
        <TitanicDashboard />
      </div>
    </main>
  );
}
