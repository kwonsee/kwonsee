# 주요 결정 기록

## 2026-12-09 프론트엔드를 Vite에서 Next.js(App Router)로 전환

- **결정**: `frontend/`를 Next.js 16(App Router)으로 옮기고, 상태 관리는 Zustand, UI 컴포넌트는 shadcn/ui만 쓴다. 검사는 ESLint(`eslint-config-next`)와 `next build`로 한다.
- **구조**: 화면마다 라우트를 둔다(`app/page.tsx`, `app/titanic`, `app/saju`, `app/login`, `app/chat`). 로그인 세션은 `stores/session-store.ts`, 메일 창 열림 상태는 `stores/mail-store.ts`에 둔다.
- **유지한 것**: 개발 포트 `127.0.0.1:5173`(백엔드 CORS 허용 목록과 맞춤), 모든 데이터는 백엔드(FastAPI)를 거친다는 Fail-Closed 계약(`frontend/AGENTS.md`).
- **바뀐 것**:
  - 백엔드 주소 변수: `VITE_API_BASE_URL` → `NEXT_PUBLIC_API_BASE_URL`. Vercel 프론트 프로젝트의 환경변수 이름과 Framework Preset(Next.js)을 바꿔야 배포가 동작한다.
  - 로그인하지 않고 `/chat`에 들어오면 로그인 안내를 보여 준다. 없는 주소는 404를 보여 준다.
  - 로그인 세션은 지금처럼 메모리에만 두어, 새로고침하면 로그아웃된다.
