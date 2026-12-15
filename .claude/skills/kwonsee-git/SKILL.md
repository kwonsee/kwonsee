---
name: kwonsee-git
description: '깃허브에 푸시하는 명령어'
disable-model-invocation:  true
---


```
git add .
git commit -m "$message"
git push
```


## 필수 규칙 (MUST)

아래 규칙 중 하나라도 어기면 커밋하거나 push하지 말고, 멈춘 이유를 한 줄로 알린다.

### 커밋 전 확인
1. `$message`가 비어 있거나 `$message`라는 글자 그대로 남아 있으면 실행하지 않고 커밋 메시지를 요청한다.
2. `git add .` 전에 `git status`와 `git diff --stat`을 실행해 바뀐 파일 목록을 사용자에게 보여 준다.
3. 다음 파일이 목록에 있으면 커밋하지 않고 .gitignore에 추가하자고 안내한다.
   - 비밀 정보: `.env`, `*.pem`, `*.key`, `credentials*`, AWS 액세스 키, DB 접속 문자열, API 토큰
   - 빌드·의존성 산출물: `node_modules/`, `.next/`, `.venv/`, `build/`, `.dart_tool/`
   - 단일 파일 50MB 초과
4. 변경된 영역의 검사를 통과한 뒤에만 커밋한다.
   - FastAPI: `ruff check .` + `pytest`
   - Next.js: `npm run lint` + `npm run build`
   - Flutter: `flutter analyze` + `flutter test`
5. 라이선스를 확인하지 않은 외부 코드나 데이터가 들어 있으면 커밋하지 않는다.

### 커밋 메시지
6. 형식은 `타입(범위): 한글 요약`이다. 타입은 feat, fix, refactor, docs, test, chore 중 하나만 쓴다.
   - 예: `feat(booking-application): 여행 일정 생성 유스케이스 추가`, `fix(booking-domain): 일정 중복 검증 수정`
7. 범위에는 kwonsee의 바운디드 컨텍스트·계층 이름을 쓴다.
8. 커밋 하나에는 논리적 변경 하나만 담는다. 서로 무관한 변경이 섞여 있으면 나눠서 커밋하자고 안내한다.
9. 이 커밋에 주요 결정이 들어 있으면 같은 커밋에서 docs/decisions.md도 업데이트한다.

### push
10. main/master 브랜치에는 직접 push하지 않는다. 지금 main에 있으면 `타입-요약` 형식(예: `feat-booking-validation`)의 브랜치를 만든 뒤 push한다.
11. `--force`와 `--force-with-lease`는 사용자가 채팅에서 명시적으로 요청할 때만 쓴다.
12. push가 거절되면 `git pull --rebase`를 한 번 시도한다. 충돌이 나면 멈추고 충돌난 파일 목록을 보고한다. 충돌을 자동으로 해결하지 않는다.

### 보고
13. 끝나면 3줄로 보고한다: `되는 것(커밋 해시·브랜치) / 안 되는 것(건너뛴 파일·실패한 검사) / 다음 할 일`.

### PR
14. push가 끝나면 `gh pr create`로 main에 합치는 PR을 만들고 주소를 보고에 넣는다. 같은 브랜치에 열린 PR이 이미 있으면 새로 만들지 않는다. 병합은 사용자가 직접 한다.
