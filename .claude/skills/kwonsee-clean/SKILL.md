---
name: kwonsee-clean
description: '사용자가 직접 만든 backend 기능 폴더 안에 헥사고날 + 클린 + DDD 결합 패키지 구조(titanic 패턴)의 폴더·__init__.py·기본 클래스 파일을 스캐폴딩하는 명령어'
---

# kwonsee-clean

사용법: `/kwonsee-clean <기능 폴더>` (예: `/kwonsee-clean saju`, `/kwonsee-clean backend/spokes/workspace/saju`)

이미 코드가 있는 폴더를 이 구조로 옮기려면 `/kwonsee-refactoring <기능 폴더>` 를 쓴다.

사용자가 기능 폴더를 **먼저 직접 만든 뒤** 이 스킬을 실행한다. 저장소 루트에서 아래 명령을 실행한다.

```powershell
python .claude/skills/kwonsee-clean/scripts/scaffold.py --target <기능 폴더>
```

- `<기능 폴더>`는 저장소 기준 경로(`backend/spokes/workspace/saju`) 또는 프로젝트 안에서 하나뿐인 폴더 이름(`saju`)이다.
- 인자로 절대 경로가 오면 저장소 루트 기준 상대 경로로 바꿔 넘긴다.

## 만들어지는 구조

- `data/` 는 만들지 않는다. 기능 폴더에 **빈 `data/`** 가 있으면 지운다(필수 규칙 7).

기준은 `backend/spokes/workspace/titanic` 이고, `seoul` 과 공통인 부분을 함께 반영했다.

- 기능 폴더 자신을 포함한 **모든 폴더**에 빈 `__init__.py` 를 만든다.
- 각 계층 폴더에 `<이름>_*.py` 파일을 만들고, 안에 파일명을 파스칼 표기로 바꾼 클래스와 `pass` 인 `__init__` 을 넣는다. (예: `abc_dto.py` → `class AbcDto:`)
- `*_controller.py` 는 `.claude/rules/Naming Convention.md` 에 따라 빈 파일로 둔다.
- `<이름>` 은 기능 폴더 이름이며 스네이크 케이스(`a-z`, `0-9`, `_`)여야 한다. 아니면 스크립트가 에러를 낸다.

`abc` 기준 생성 파일:

| 폴더 | 파일 → 클래스 |
| --- | --- |
| `adapter/inbound/agent` | `abc_agent_controller.py`(빈 파일), `abc_agent_presenter.py` → `AbcAgentPresenter` |
| `adapter/inbound/api/v1/presenter` | `abc_presenter.py` → `AbcPresenter` |
| `adapter/inbound/api/v1/router` | `abc_router.py` → `AbcRouter` |
| `adapter/inbound/api/v1/schema` | `abc_schema.py` → `AbcSchema` |
| `adapter/inbound/api/v1/view_model` | `abc_view_model.py` → `AbcViewModel` |
| `adapter/outbound/mappers` | `abc_mapper.py` → `AbcMapper` |
| `adapter/outbound/orm` | `abc_orm.py` → `AbcOrm` |
| `adapter/outbound/repository` | `supabase_abc_repository.py` → `SupabaseAbcRepository` |
| `domain/entities` | `abc_entity.py` → `AbcEntity` |
| `domain/strategies` | `abc_strategy.py` → `AbcStrategy` |
| `domain/vos` | `abc_vo.py` → `AbcVo` |
| `domain/constants` | (`__init__.py` 만) |
| `use_cases/dtos` | `abc_dto.py` → `AbcDto` |
| `use_cases/interactors` | `abc_interactor.py` → `AbcInteractor` |
| `use_cases/ports/input` | `abc_input_port.py` → `AbcInputPort` |
| `use_cases/ports/output` | `abc_output_port.py` → `AbcOutputPort`, `abc_repository_port.py` → `AbcRepositoryPort` |
| `tests` | `test_abc.py` → `TestAbc` |

```text
<기능 폴더>/
├─ adapter/                      ← 헥사고날: 바깥 세계와 닿는 어댑터
│  ├─ inbound/                   ← 들어오는 쪽 (driving)
│  │  ├─ agent/                  ← AI 에이전트 진입점 (*_agent_controller.py 등)
│  │  └─ api/v1/
│  │     ├─ router/              ← FastAPI 라우터: 요청 수신·검증·interactor 호출·응답만
│  │     ├─ schema/              ← Pydantic 요청/응답 모델 (snake_case 영문 키)
│  │     ├─ presenter/           ← output DTO → view_model 변환
│  │     └─ view_model/          ← 프론트로 내보낼 응답 형태
│  └─ outbound/                  ← 나가는 쪽 (driven)
│     ├─ repository/             ← output port 구현 (예: supabase_<기능>_repository.py)
│     ├─ orm/                    ← DB 행 모델
│     └─ mappers/                ← orm ↔ domain entity 변환
├─ domain/                       ← DDD: 외부 의존 없는 순수 비즈니스 규칙
│  ├─ entities/                  ← 식별자가 있는 엔티티
│  ├─ vos/                       ← 값 객체 (*_vo.py)
│  ├─ strategies/                ← 전략 패턴 구현
│  └─ constants/                 ← 도메인 상수
├─ use_cases/                    ← 클린: 애플리케이션 규칙
│  ├─ ports/
│  │  ├─ input/                  ← input port (use case 인터페이스)
│  │  └─ output/                 ← output port (repository 등 인터페이스)
│  ├─ interactors/               ← input port 구현
│  └─ dtos/                      ← input/output DTO
└─ tests/
```

의존 방향: `adapter → use_cases → domain`. domain은 아무것도 import 하지 않고, use_cases는 adapter를 import 하지 않는다(ports로만 연결).

## 필수 규칙 (MUST)

1. 기능 폴더가 없으면 만들지 않고 멈춘다. 사용자에게 폴더를 먼저 만들라고 안내한다.
2. 폴더 이름이 프로젝트 안에 여러 개면(스크립트가 `ambiguous` 에러를 내면) 저장소 기준 경로를 다시 받는다.
3. 스크립트는 없는 폴더·`__init__.py`·위 표의 파일만 만든다. 이미 있는 파일은 절대 수정하지 않고 `SKIPPED` 로 보고된다.
4. 생성 파일에는 클래스와 `pass` 인 `__init__` 외의 코드를 넣지 않는다. 그 이상의 코딩은 사용자 승인 후에만 한다(`.claude/rules/Naming Convention.md`).
5. VS Code 감시 스크립트(`.vscode/py_class_watcher.ps1`)가 켜져 있으면 `adapter/outbound/repository/` 폴더 생성 때 `outbound_repository.py` 가 자동으로 생길 수 있다. 실행 후 그런 파일이 생겼으면 보고만 하고 지우지 않는다.
6. 끝나면 스크립트 출력의 `Done: N created, M preserved.` 줄과 만들어진 최상위 폴더 목록을 보고한다.
7. `data/` 는 항상 정리한다. 파일이 하나도 없으면 스크립트가 지우고 `REMOVED` 로 알린다. 파일이 있으면 지우지 않고 `KEPT` 로 알리므로, 파일 목록·그 파일을 읽는 코드·git 에 있는지를 보여 주고 지울지 사용자에게 묻는다.
