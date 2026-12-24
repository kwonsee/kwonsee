// 루트 레이아웃: 모든 페이지 공통 <html>/<body>, 폰트, 테마, 리모콘·헤더·메일 창

import type { Metadata } from "next";
import { Geist } from "next/font/google";
import { AppShell } from "@/components/app-shell";
import "../index.css";

const geist = Geist({ subsets: ["latin"], variable: "--font-geist-sans" });

// 파비콘: public/brand/icon/ 폴더의 이미지를 사용한다.
export const metadata: Metadata = {
  title: "kwonsee",
  icons: {
    icon: [
      { url: "/brand/icon/favicon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/brand/icon/favicon-48.png", sizes: "48x48", type: "image/png" },
      { url: "/brand/icon/favicon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: { url: "/brand/icon/app-icon-1024.png", sizes: "1024x1024" },
  },
};

// 저장된 테마 적용 (기본: 다크). 화면이 그려지기 전에 실행해 깜빡임을 막는다.
const themeScript = `try{if(localStorage.getItem("theme")==="light")document.documentElement.classList.remove("dark")}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko" className={`dark ${geist.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
