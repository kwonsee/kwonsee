// 홈 (/): kwonsee 소개와 프로젝트 카드

import { ArrowRight } from "lucide-react";
import Image, { type StaticImageData } from "next/image";
import Link from "next/link";
import kwonIdleImage from "@/public/brand/character/kwon-idle-night.svg";
import kwonIdleStaticImage from "@/public/brand/character/kwon-idle-static.svg";
import kwonRestImage from "@/public/brand/character/kwon-rest-night.svg";
import kwonRestStaticImage from "@/public/brand/character/kwon-rest-static.svg";
import kwonThinkImage from "@/public/brand/character/kwon-think-night.svg";
import kwonThinkStaticImage from "@/public/brand/character/kwon-think-static.svg";
import cctvImage from "@/public/cctv-hero.svg";
import sajuImage from "@/public/home/saju.svg";
import titanicImage from "@/public/titanic-hero.png";

// href 가 없는 프로젝트는 아직 내용이 없어 "준비 중"으로 표시한다.
const PROJECTS = [
  {
    title: "내가 1912년 타이타닉에 탑승했다면 살아남았을까?",
    category: "머신러닝",
    description: "승객 데이터로 학습한 모델의 정확도를 비교하고, 성별·나이·객실 등급으로 나의 생존 가능성을 예측합니다.",
    tags: ["전처리", "모델 학습", "생존 예측"],
    image: titanicImage,
    href: "/titanic",
  },
  {
    title: "내가 서울시장이라면 CCTV 1,000대를 어디에 배분할까?",
    category: "데이터 분석",
    description: "서울 25개 구의 범죄·CCTV·인구 데이터를 모아 새 CCTV를 어디에 둘지 살펴봅니다.",
    tags: ["서울 데이터", "자치구별", "CCTV"],
    image: cctvImage,
    href: "/cctv",
  },
  {
    title: "AI가 풀어 주는 나의 사주는 어떤 모습일까?",
    category: "AI 운세",
    description: "태어난 날과 시간으로 사주를 풀어 보는 프로젝트를 준비하고 있습니다.",
    tags: ["사주", "AI 해석"],
    image: sajuImage,
    href: null,
  },
];

type KwonPhotoProps = { image: StaticImageData; staticImage: StaticImageData; className: string };

// 캐릭터 권. OS에서 '동작 줄이기'를 켠 사용자에게는 멈춘 그림을 보여 준다.
function KwonPhoto({ image, staticImage, className }: KwonPhotoProps) {
  return (
    <picture className="contents">
      <source media="(prefers-reduced-motion: reduce)" srcSet={staticImage.src} />
      <Image src={image} alt="" priority className={`rounded-xl border-4 border-white bg-[#070C2B] shadow-lg ${className}`} />
    </picture>
  );
}

export default function HomePage() {
  return (
    <main className="flex-1 break-keep bg-muted/50 px-4 pb-16 sm:px-6">
      <section
        aria-label="kwonsee 소개"
        className="mx-auto flex min-h-[calc(100svh-5rem)] max-w-3xl flex-col items-center justify-center py-16 text-center"
      >
        <div className="flex items-center justify-center" aria-hidden="true">
          <KwonPhoto image={kwonThinkImage} staticImage={kwonThinkStaticImage} className="w-28 -rotate-6 sm:w-44" />
          <KwonPhoto image={kwonIdleImage} staticImage={kwonIdleStaticImage} className="z-10 -mx-4 w-36 sm:w-60" />
          <KwonPhoto image={kwonRestImage} staticImage={kwonRestStaticImage} className="w-28 rotate-6 sm:w-44" />
        </div>
        <h1 className="mt-10 text-4xl font-extrabold tracking-tight sm:text-6xl">kwonsee AI 에이전트</h1>
        <p className="mt-4 max-w-sm text-foreground/70">Ask with data, answer with AI. A hands-on collection of AI projects.</p>
        <p className="mt-6 text-lg font-bold">궁금한 질문을 데이터로 풀어 봅니다.</p>
        <p className="mt-2 text-foreground/70">
          타이타닉 생존 예측부터 서울 CCTV 분석까지,
          <br />
          직접 만든 프로젝트를 체험해 보세요.
        </p>
      </section>

      <section aria-labelledby="projects-title" className="mx-auto max-w-5xl">
        <div className="flex items-center justify-center gap-4">
          <span className="flex size-14 shrink-0 items-center justify-center rounded-full bg-[#070C2B]">
            <Image src={kwonIdleStaticImage} alt="" className="w-12" />
          </span>
          <div>
            <h2 id="projects-title" className="text-2xl font-bold sm:text-3xl">
              kwonsee가 할 수 있는 일
            </h2>
            <p className="mt-1 text-sm text-foreground/70">카드를 선택하면 프로젝트를 바로 볼 수 있습니다.</p>
          </div>
        </div>

        <ul className="mt-10 grid gap-5 md:grid-cols-3">
          {PROJECTS.map((project) => (
            <li
              key={project.title}
              className="relative flex flex-col overflow-hidden rounded-2xl border border-border bg-card text-card-foreground transition-shadow has-[a:hover]:shadow-lg"
            >
              <Image
                src={project.image}
                alt=""
                sizes="(min-width: 768px) 20rem, 100vw"
                className="h-48 w-full object-cover object-right"
              />
              <div className="flex flex-1 flex-col p-5">
                <p className="text-center text-xs text-foreground/70">
                  <span className="font-semibold text-foreground">{project.category}</span> · 실습 프로젝트
                </p>
                <h3 className="mt-3 text-center text-lg font-bold">{project.title}</h3>
                <p className="mt-3 text-sm text-foreground/75">{project.description}</p>
                <ul className="mb-8 mt-4 flex flex-wrap gap-1.5">
                  {project.tags.map((tag) => (
                    <li key={tag} className="rounded-md bg-muted px-2 py-1 text-xs text-foreground/80">
                      {tag}
                    </li>
                  ))}
                </ul>
                {project.href ? (
                  // after: 링크 영역을 카드 전체로 넓힌다
                  <Link
                    href={project.href}
                    aria-label={`${project.title} 프로젝트 상세보기`}
                    className="mt-auto inline-flex items-center gap-1.5 self-start text-sm font-semibold underline underline-offset-4 after:absolute after:inset-0"
                  >
                    프로젝트 상세보기
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </Link>
                ) : (
                  <span className="mt-auto text-sm font-semibold text-foreground/60">준비 중</span>
                )}
              </div>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
