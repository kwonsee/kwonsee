---
name: kwonsee-mvc
description: 'backend 아래에 FastAPI MVC 기본 구조(controller, service, model, data)를 만드는 명령어'
---

# kwonsee-mvc

사용법: `/kwonsee-mvc <이름>` (예: `/kwonsee-mvc cctv`)

`backend/<이름>` 폴더에 아래 구조를 만든다.

```text
backend/{{snake_name}}/
├─ controller/{{snake_name}}_controller.py   ← templates/controller.py.tmpl
├─ service/__init__.py                       (빈 파일)
├─ service/{{snake_name}}_service.py         ← templates/service.py.tmpl
├─ repository/__init__.py                    (빈 파일)
├─ repository/{{snake_name}}_repository.py   ← templates/repository.py.tmpl
├─ model/__init__.py                         (빈 파일)
├─ model/{{snake_name}}_model.py             ← templates/model.py.tmpl
└─ data/.gitkeep                             (빈 파일, 데이터 파일을 두는 폴더)
```

## 이름 규칙
- 인자로 경로가 오면(예: `C:\...\backend\cctv`) 마지막 폴더 이름을 쓴다.
- `{{snake_name}}`은 스네이크 케이스(`cctv`, `seoul_crime`), `{{PascalName}}`은 파스칼 케이스(`Cctv`, `SeoulCrime`)로 바꾼다.

## 필수 규칙 (MUST)
1. 이름이 없으면 만들지 않고 이름을 요청한다.
2. `templates/*.py.tmpl`만 사용한다. `*.dart.tmpl`은 Flutter용이므로 백엔드에는 쓰지 않는다.
3. 이미 있는 파일은 덮어쓰지 않는다. 없는 파일만 만들고, 건너뛴 파일을 알린다.
4. `backend/main.py`는 수정하지 않는다. 라우터 등록은 사용자가 요청할 때만 하고, 보고에 필요한 두 줄만 알려 준다.
5. 템플릿에 없는 기능, 데이터 연결, 프런트 화면은 요청 없이 추가하지 않는다.
6. 커밋하지 않는다.
7. 폴더와 파일은 한 명령에서 이어서 만든다. 폴더만 만들고 1초가 지나면 `.vscode/py_class_watcher.ps1`이 기본 파일을 먼저 만들어 템플릿이 건너뛰어진다.
8. service와 repository 클래스에는 `__init__`(`pass`)을 둔다. model은 Pydantic 클래스라 `pass`인 `__init__`을 넣으면 오류가 나므로 넣지 않는다.

## 확인
- `backend` 폴더에서 `ruff check <이름>`을 통과해야 한다.
- conda `venv` 환경에서 `<이름>.controller.<이름>_controller`가 오류 없이 import 되어야 한다.

## 보고
만든 파일, 건너뛴 파일, 확인 결과, `main.py` 등록에 필요한 두 줄을 알린다.
