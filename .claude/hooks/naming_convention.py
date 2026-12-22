# Claude Code PostToolUse(Write) 훅: backend/ 아래에 만든 빈 .py 파일에 네이밍 규칙을 적용한다.
# IDE 에서 만든 파일은 .vscode/py_class_watcher.ps1 이 같은 규칙으로 처리한다. 규칙이 바뀌면 둘 다 고친다.
import json
import sys
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parents[2] / "backend"
EXCLUDED_DIRS = {"venv", ".venv", "__pycache__", "node_modules", ".git"}


def apply_naming_rule(path: Path) -> None:
    if path.suffix != ".py" or path.name == "__init__.py" or not path.is_relative_to(BACKEND_DIR):
        return
    if EXCLUDED_DIRS & set(path.relative_to(BACKEND_DIR).parts):
        return
    if not path.is_file() or path.stat().st_size != 0:
        return

    # 새 폴더(다른 .py 가 없는 폴더)의 첫 파일이면 빈 __init__.py 를 추가한다.
    folder = path.parent
    if folder != BACKEND_DIR and all(other == path for other in folder.glob("*.py")):
        (folder / "__init__.py").touch()

    if path.stem.endswith("_controller"):
        return
    class_name = "".join(part[0].upper() + part[1:] for part in path.stem.split("_") if part)
    path.write_text(f"class {class_name}:\n    def __init__(self):\n        pass\n", encoding="utf-8", newline="\n")


if __name__ == "__main__":
    payload = json.loads(sys.stdin.buffer.read())
    file_path = payload.get("tool_input", {}).get("file_path")
    if file_path:
        apply_naming_rule(Path(file_path).resolve())
