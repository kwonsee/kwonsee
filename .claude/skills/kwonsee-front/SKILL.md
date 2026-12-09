---
name: kwonsee-front
description: '프런트엔드에 푸시하는 명령어'
disable-model-invocation: true
---


```
cd frontend
npm ci
npm run dev
```


## 필수 규칙 (MUST)

아래 규칙 중 하나라도 어기면 다음 단계로 넘어가지 말고, 멈춘 이유를 한 줄로 알린다.

### 실행 전 확인
1. 저장소 루트에서 시작한다. `frontend/` 폴더와 `frontend/package.json`이 없으면 멈춘다.
2. `frontend/package-lock.json`이 없으면 멈춘다. `npm ci`가 실패해도 `npm install`로 대신 설치하지 않는다(잠금 파일과 다른 버전이 설치되는 것을 막기 위해서다).
3. Node 버전이 `.nvmrc` 또는 `package.json`의 `engines`와 맞는지 `node -v`로 확인한다. 맞지 않으면 멈추고 필요한 버전을 알린다. 두 파일 모두 없으면 지금 버전을 `.nvmrc`에 고정하자고 안내한다.
4. `npm ci`는 `node_modules/`를 지우고 다시 설치하므로, `node_modules/`가 없거나 `package-lock.json`이 마지막 설치 이후 바뀌었을 때만 실행한다. 그 외에는 건너뛰고 건너뛰었다고 알린다.

### 환경 변수
5. `frontend/.env.local`이 없으면 `.env.example`을 기준으로 필요한 키 목록만 보여 주고 멈춘다. 값은 만들거나 추측하지 않는다.
6. 환경 변수 값은 화면이나 로그에 출력하지 않는다. 키 이름만 언급한다.
7. 비밀 값(API 키, 토큰, DB 접속 정보)이 `NEXT_PUBLIC_`로 시작하는 변수에 들어 있으면 경고하고 멈춘다. `NEXT_PUBLIC_` 변수는 브라우저에 그대로 노출된다.
8. 백엔드 주소(예: `NEXT_PUBLIC_API_BASE_URL`)가 FastAPI 개발 서버를 가리키는지 확인한다. 백엔드가 응답하지 않으면 경고만 하고 프런트는 계속 실행한다.

### 실행
9. `npm run dev`는 끝나지 않는 명령이므로 백그라운드로 실행한다. 로그에 준비 완료 메시지가 나오면 접속 주소(기본 `http://localhost:3000`)를 알린다.
10. 포트가 이미 사용 중이면 그 포트를 쓰는 프로세스를 종료하지 않는다. 어떤 프로세스가 쓰고 있는지만 알리고 멈춘다.
11. 이 스킬 안에서는 `package.json`과 `package-lock.json`을 바꾸지 않는다. 새 패키지 설치, `npm update`, `npm audit fix --force`는 하지 않는다.
12. 빌드나 실행에 실패하면 에러 첫 부분과 관련 파일 경로만 보고한다. 코드를 자동으로 고치지 않는다.

### 보고
13. 끝나면 3줄로 보고한다: `되는 것(접속 주소·Node 버전·npm ci 실행 여부) / 안 되는 것(경고·에러) / 다음 할 일`.