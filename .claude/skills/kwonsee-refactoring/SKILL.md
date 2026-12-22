---
name: kwonsee-refactoring
description: '이미 코드가 있는 backend 기능 폴더를 코드는 그대로 둔 채 헥사고날 + 클린 + DDD 구조(titanic 패턴)로 폴더·파일명만 재배치하고 import 경로를 맞춰 주는 명령어'
---

# kwonsee-refactoring (기존 기능 폴더 → 헥사고날 + 클린 + DDD)

사용법: `/kwonsee-refactoring <기능 폴더>` (예: `/kwonsee-refactoring backend/spokes/launcher/mail`)

이미 코드가 있는 기능 폴더(MVC 등)를 `/kwonsee-clean` 의 구조(`.claude/skills/kwonsee-clean/SKILL.md` "만들어지는 구조")로 **옮기기만** 한다. 코드 내용은 그대로 두고, 바뀌는 것은 폴더 위치·파일명과 그에 따라 꼭 필요한 두 가지뿐이며, 옮긴 뒤 쓸 수 없게 된 빈 폴더는 지운다(필수 규칙 1).

- 옮긴 모듈을 가리키는 import 문 (`backend/` 전체에서, `main.py` 포함)
- 옮긴 파일 안의 `Path(__file__).parents[N]` / `.parent` 개수 (같은 위치를 계속 가리키도록 보정)

```powershell
# 1) 미리보기 (아무것도 바꾸지 않음)
python .claude/skills/kwonsee-refactoring/scripts/restructure.py --target <기능 폴더> --plan <계획.json>
# 2) 사용자 승인 후 적용
python .claude/skills/kwonsee-refactoring/scripts/restructure.py --target <기능 폴더> --plan <계획.json> --apply
```

계획 파일(스크래치패드에 만든다, 경로는 기능 폴더 기준):

```json
{"moves": {
  "controller/mail_controller.py": "adapter/inbound/api/v1/router/mail_router.py",
  "service/mail_service.py": "use_cases/interactors/mail_interactor.py",
  "model/mail_model.py": "adapter/inbound/api/v1/schema/mail_schema.py"
}}
```

## 진행 순서

1. **상태 확인**: 기능 폴더가 있는지, `git status --short <기능 폴더>` 로 커밋 안 된 변경이 있는지 본다. 변경이 있으면 알리고, 먼저 커밋할지 사용자에게 묻는다(되돌릴 지점을 남기기 위해서다).
2. **기준 동작 기록**: 옮기기 전에 conda `venv` 에서 `backend/` 기준 `python -c "import main"` 이 되는지 기록한다. 원래 실패하면 그 에러를 기록해 두고, 재구조화 탓으로 보고하지 않는다.
3. **목록 작성**: 기능 폴더의 모든 파일을 읽고 아래 분류표에 따라 파일마다 새 위치를 정한다.
4. **계획 표 승인**: `기존 경로 → 새 경로 (이유)` 표를 사용자에게 보여 주고 승인받는다. 분류가 애매한 파일은 표에 `?` 로 표시하고 질문한다. 승인 전에는 `--apply` 를 실행하지 않는다.
5. **미리보기**: 계획 JSON을 만들고 dry run 을 실행해 `MOVE / INIT / EDIT / REMOVE / WARN` 을 확인한다. `REMOVE` 목록도 계획 표와 함께 사용자에게 보여 준다. `ERROR` 가 나면 멈추고 보고한다.
6. **적용**: `--apply` 로 실행한다.
7. **검증**: 아래 "검증" 을 모두 실행한다.
8. **보고**: 옮긴 파일 표, 지운 폴더 목록, `Done:` 줄, `WARN` 목록과 손으로 처리할 일, 검증 결과를 보고한다.

## 분류표 (기존 → 새 위치)

| 기존 파일의 역할 | 새 위치 / 파일명 |
| --- | --- |
| FastAPI `APIRouter` 를 정의하는 controller | `adapter/inbound/api/v1/router/<이름>_router.py` |
| 에이전트 진입점 controller, intent 키워드 | `adapter/inbound/agent/<이름>_agent_controller.py`, `<이름>_intent_keywords.py` |
| Pydantic 요청/응답 모델 (`BaseModel`) | `adapter/inbound/api/v1/schema/<이름>_schema.py` |
| 응답을 화면용으로 가공하는 코드 | `adapter/inbound/api/v1/presenter/<이름>_presenter.py` |
| service (업무 흐름 조합) | `use_cases/interactors/<이름>_interactor.py` |
| Supabase·DB·외부 API 호출 repository | `adapter/outbound/repository/supabase_<이름>_repository.py` |
| DB 행 모델 / 행 ↔ 엔티티 변환 | `adapter/outbound/orm/<이름>_orm.py`, `adapter/outbound/mappers/<이름>_mapper.py` |
| 외부 의존 없는 도메인 모델(식별자 있음) | `domain/entities/<이름>_entity.py` |
| 값 객체 | `domain/vos/<이름>_vo.py` |
| 전략 패턴 구현 | `domain/strategies/<이름>_strategy.py` |
| 도메인 상수 | `domain/constants/<이름>_constants.py` |
| 테스트 | `tests/test_<이름>.py` |
| `data/` 안의 데이터 파일 | **옮기지 않는다** (코드의 경로가 그대로 유지되도록) |

- 한 파일에 여러 역할이 섞여 있어도 **파일을 쪼개지 않는다**(코드 변경이 되기 때문이다). 가장 큰 역할 기준으로 한 곳에 두고, 쪼개기는 보고에 "추천"으로만 적는다.
- 오타 폴더(`domian` 등)도 이번 기회에 올바른 위치로 옮긴다.
- 새 파일명은 스네이크 케이스여야 한다.

## 필수 규칙 (MUST)

1. 코드가 든 파일은 **삭제하지 않는다**. 대신 재구조화 후 **쓸 수 없게 된 것은 지운다**(스크립트가 `REMOVE` 로 미리 보여 주고 `--apply` 때 지운다).
   - 지우는 것: 옮긴 뒤 빈 `__init__.py` 만 남은 옛 폴더(`controller/`, `model/`, `service/` 등), 파일이 하나도 없는 빈 폴더(빈 `data/` 등), 그 안의 `__pycache__`
   - 지우지 않는 것: 내용이 있는 파일, 원래부터 있던 빈 계층 폴더(`domain/constants/` 처럼 `__init__.py` 만 있는 구조 폴더), 다른 코드가 아직 import 하는 패키지(`WARN` 으로 보고)
2. import 줄과 `__file__` 깊이 외의 코드는 바꾸지 않는다. **클래스명·함수명·변수명도 바꾸지 않는다.** 새 파일명과 클래스명이 네이밍 규칙에 안 맞으면 보고에 "이름 불일치"로만 적는다.
3. 이미 있는 파일 위로는 옮기지 않는다(스크립트가 거부한다). `__init__.py` 는 옮기지 않고 새 폴더에 자동으로 만든다.
4. 재구조화 중에는 `/kwonsee-clean`(`scaffold.py`) 을 실행하지 않는다(기본 클래스 파일이 옮긴 파일과 겹친다). 빈 계층 폴더가 필요하면 끝난 뒤 사용자에게 물어본다.
5. 옮긴 파일의 상대 import(`from ..model import`)는 새 위치에서 맞지 않으므로 절대 import(`from spokes....`)로 바뀐다. 이것은 동작 유지를 위한 변경이며 보고에 포함한다.
6. 스크립트가 `WARN` 을 낸 곳(문자열로 된 모듈 경로, `with_name` 같은 다른 `__file__` 사용, `from 패키지 import 모듈` 이 섞인 경우)은 자동으로 고치지 않는다. 위치와 고칠 내용을 보고하고, 고칠지 사용자에게 묻는다.

## 검증

conda `venv` 를 활성화하고 `backend/` 에서 실행한다.

1. `python -m compileall -q .` → 문법 오류 0
2. `python -c "import main"` → 2단계에서 기록한 기준과 같거나 더 나은 결과
3. 옛 모듈 경로 검색: 옮긴 각 파일의 옛 점 경로(예: `spokes.launcher.mail.service.mail_service`)와 옛 폴더명 import(`from ..service`)가 `backend/` 에 남아 있지 않은지 Grep 으로 확인
4. 서버가 떠 있으면(`--reload`) 로그에 에러가 없는지, `http://127.0.0.1:8080/docs` 가 응답하는지 확인

하나라도 실패하면 완료로 보고하지 않는다. 되돌리기가 필요하면 `git restore` / `git clean` 명령을 **알려만 주고** 실행하지 않는다.
