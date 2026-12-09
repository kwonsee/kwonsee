---
name: kwonsee-back
description: '백엔드에 푸시하는 명령어'
disable-model-invocation: true
---


```
cd backend
conda init powershell
& "$(conda info --base)\shell\condabin\conda-hook.ps1"
conda activate venv
conda env list
python -m pip install -r requirements.txt
python -m uvicorn main:app --host 127.0.0.1 --port 8080 --reload
```


## 필수 규칙 (MUST)

아래 규칙 중 하나라도 어기면 다음 단계로 넘어가지 말고, 멈춘 이유를 한 줄로 알린다.

### 실행 전 확인
1. 저장소 루트에서 시작한다. `backend/` 폴더와 `backend/main.py`, `backend/requirements.txt`가 없으면 멈춘다.
2. PowerShell에서 실행한다. `conda` 명령을 찾을 수 없으면 멈추고 Anaconda/Miniconda 설치 여부를 확인하라고 안내한다.

### conda 환경
3. `conda init powershell`은 PowerShell 프로필($PROFILE)을 영구로 바꾸는 명령이므로 매번 실행하지 않는다. 프로필에 conda 초기화 블록이 이미 있으면 건너뛰고, 없을 때만 사용자에게 확인받은 뒤 한 번 실행한다. 현재 세션에서는 `conda-hook.ps1` 줄만으로 충분하다.
4. `conda activate` 전에 `conda env list`로 `venv` 환경이 있는지 확인한다. 없으면 멈춘다. 환경을 자동으로 새로 만들지 않는다.
5. 활성화 후 `python -c "import sys; print(sys.prefix)"`가 `venv` 환경 경로를 가리키는지 확인한다. base 환경이나 시스템 Python이면 pip 설치를 하지 않고 멈춘다(엉뚱한 환경에 패키지가 설치되는 것을 막기 위해서다).
6. `pip install -r requirements.txt`는 `requirements.txt`가 마지막 설치 이후 바뀌었거나 처음 설치할 때만 실행한다. 그 외에는 건너뛰고 건너뛰었다고 알린다.
7. 이 스킬 안에서는 `requirements.txt`를 바꾸지 않는다. 목록에 없는 패키지 설치, `pip freeze > requirements.txt`, `pip install --upgrade`는 하지 않는다.

### 환경 변수와 DB
8. `backend/.env`가 없으면 `.env.example`을 기준으로 필요한 키 목록만 보여 주고 멈춘다. 값은 만들거나 추측하지 않는다.
9. 환경 변수 값(DB 비밀번호, AWS 키, API 토큰)은 화면이나 로그에 출력하지 않는다. 키 이름만 언급한다.
10. PostgreSQL 연결이 실패하면 경고하고 연결 정보 중 어떤 키를 확인해야 하는지 알린다. 비밀번호는 출력하지 않는다.
11. DB 마이그레이션(`alembic upgrade` 등), 테이블 생성·삭제, 시드 데이터 입력은 자동으로 실행하지 않는다. 필요하면 명령만 알려 준다.

### 실행
12. `--host 127.0.0.1`을 유지한다. `0.0.0.0`으로 바꾸지 않는다(같은 네트워크의 다른 기기에 개발 서버가 노출된다).
13. `--reload`는 로컬 개발용으로만 쓴다. 배포나 운영 환경 명령에 이 옵션을 넣지 않는다.
14. uvicorn은 끝나지 않는 명령이므로 백그라운드로 실행한다. 로그에 `Application startup complete`가 나오면 `http://127.0.0.1:8080/docs`가 응답하는지 확인한 뒤 주소를 알린다.
15. 8080 포트가 이미 사용 중이면 그 포트를 쓰는 프로세스를 종료하지 않는다. 어떤 프로세스가 쓰고 있는지만 알리고 멈춘다.
16. 프런트 연동을 확인한다. CORS 허용 목록에 `http://localhost:3000`이 없으면 경고한다. 프런트의 `NEXT_PUBLIC_API_BASE_URL`은 `http://127.0.0.1:8080`이어야 한다고 알린다.
17. 실행에 실패하면 트레이스백의 마지막 에러와 관련 파일 경로만 보고한다. 코드를 자동으로 고치지 않는다.

### 보고
18. 끝나면 3줄로 보고한다: `되는 것(docs 주소·Python 버전·pip 설치 여부·DB 연결) / 안 되는 것(경고·에러) / 다음 할 일`.