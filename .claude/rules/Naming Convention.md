# 네이밍 규칙 
 *-controller 는 제외한 나머지 파일은 스네이크 바 파일명을 파스칼 표기법으로 클레스명을 주고 
 디폴트로 __init__을 pass로 만든다
 추가 코딩은 내가 승인 할때만 진행한다. 
 이 작업은 파일를 만들고 엔터를 누르면 파일생성과 동시에 일어난다

## 적용 기준

- 대상: `backend/` 아래에 새로 만든 빈 `.py` 파일
- 제외: `*_controller.py`, `__init__.py`, `venv/`, `.venv/`, `__pycache__/`, `node_modules/`, `.git/`
- 예: `data_download_service.py` →

```python
class DataDownloadService:
    def __init__(self):
        pass
```

## 자동 생성

- `.vscode/py_class_watcher.ps1` 가 `backend/` 를 감시하다가 빈 `.py` 파일이 생기면 위 내용을 채운다.
- 같은 스크립트가 `controller`, `service`, `model`, `repository` 폴더가 새로 생기면 `<상위폴더>_<폴더>.py` 파일까지 만든다. (예: `admin/repository/` → `admin_repository.py`) 폴더에 이미 파일이 있으면 만들지 않는다.
- 새 폴더(다른 `.py` 가 없는 폴더)에 빈 `.py` 파일을 만들면 빈 `__init__.py` 도 함께 추가한다. `*_controller.py` 도 이 항목은 적용한다.
- Claude가 Write 도구로 만든 파일은 `.claude/settings.json` 의 PostToolUse 훅(`.claude/hooks/naming_convention.py`)이 같은 규칙으로 처리한다.
- `.vscode/tasks.json` 의 작업이 폴더를 열 때 감시 스크립트를 자동 실행한다.
- Claude가 파일을 만들 때도 같은 규칙을 따른다. 클래스와 `__init__` 외의 코드는 사용자 승인 후에만 추가한다.

## 확정된 답변 (다시 묻지 않음)

이 규칙을 적용할 때 아래 질문은 사용자에게 다시 묻지 않고 권장안(yes)으로 바로 진행한다.

- 자동 생성 방식: 감시 스크립트(`.vscode/py_class_watcher.ps1` + `.vscode/tasks.json`)를 쓴다.
- 제외 대상: `*_controller.py`, `__init__.py` 를 제외한다.
- 감시 스크립트가 켜지기 전에 만들어져 비어 있는 `.py` 파일: 발견하면 바로 클래스와 `pass` 인 `__init__` 으로 채운다. 비어 있지 않은 파일은 건드리지 않는다.
- 위 항목 외의 추가 코딩은 이 확정 답변에 포함되지 않으며, 여전히 사용자 승인 후에만 진행한다.