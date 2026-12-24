"""Scaffold the titanic-style clean architecture package layout into a target folder.

Hexagonal (adapter inbound/outbound, ports) + Clean (use_cases) + DDD (domain entities/vos).
Creates missing folders, an empty __init__.py in every folder, and one module per layer
holding a default class; existing files are never modified. An empty data/ folder is removed.
"""

from __future__ import annotations

import argparse
import ast
import re
import sys
from pathlib import Path

# Package folders created under the target, relative to it (titanic layout, seoul common parts).
LAYOUT: tuple[str, ...] = (
    "adapter/inbound/agent",
    "adapter/inbound/api/v1/presenter",
    "adapter/inbound/api/v1/router",
    "adapter/inbound/api/v1/schema",
    "adapter/inbound/api/v1/view_model",
    "adapter/outbound/mappers",
    "adapter/outbound/orm",
    "adapter/outbound/repository",
    "domain/constants",
    "domain/entities",
    "domain/strategies",
    "domain/vos",
    "use_cases/dtos",
    "use_cases/interactors",
    "use_cases/ports/input",
    "use_cases/ports/output",
    "tests",
)

# Module files per folder; {name} is the target folder name in snake_case.
# Each gets a PascalCase class with a pass __init__, except *_controller.py (left empty, Naming Convention).
FILES: dict[str, tuple[str, ...]] = {
    "adapter/inbound/agent": ("{name}_agent_controller.py", "{name}_agent_presenter.py"),
    "adapter/inbound/api/v1/presenter": ("{name}_presenter.py",),
    "adapter/inbound/api/v1/router": ("{name}_router.py",),
    "adapter/inbound/api/v1/schema": ("{name}_schema.py",),
    "adapter/inbound/api/v1/view_model": ("{name}_view_model.py",),
    "adapter/outbound/mappers": ("{name}_mapper.py",),
    "adapter/outbound/orm": ("{name}_orm.py",),
    "adapter/outbound/repository": ("supabase_{name}_repository.py",),
    "domain/entities": ("{name}_entity.py",),
    "domain/strategies": ("{name}_strategy.py",),
    "domain/vos": ("{name}_vo.py",),
    "use_cases/dtos": ("{name}_dto.py",),
    "use_cases/interactors": ("{name}_interactor.py",),
    "use_cases/ports/input": ("{name}_input_port.py",),
    "use_cases/ports/output": ("{name}_output_port.py", "{name}_repository_port.py"),
    "tests": ("test_{name}.py",),
}

NAME_PATTERN = re.compile(r"^[a-z][a-z0-9_]*$")

SKIPPED_DIRS = {".git", ".venv", "venv", "__pycache__", "node_modules"}


def class_source(file_name: str) -> str:
    """abc_dto.py -> class AbcDto with a pass __init__; controllers stay empty."""
    stem = Path(file_name).stem
    if stem.endswith("_controller"):
        return ""
    class_name = "".join(part.capitalize() for part in stem.split("_") if part)
    return f"class {class_name}:\n    def __init__(self):\n        pass\n"


def is_link(path: Path) -> bool:
    """Symlinks and Windows junctions are refused so writes never escape the project."""
    is_junction = getattr(path, "is_junction", None)
    return path.is_symlink() or bool(is_junction and is_junction())


def project_root() -> Path:
    """Walk up from this script to the folder that contains .git."""
    for candidate in Path(__file__).resolve().parents:
        if (candidate / ".git").exists():
            return candidate
    raise ValueError("Project root (.git) not found; pass --root.")


def resolve_target(root: Path, target: str) -> Path:
    """Accept an existing project-relative folder path, or a folder name that is unique in the project."""
    direct = root / target
    if direct.is_dir():
        candidates = [direct]
    else:
        candidates = [
            path
            for path in root.rglob(target)
            if path.is_dir() and not SKIPPED_DIRS.intersection(path.relative_to(root).parts)
        ]
    if not candidates:
        raise ValueError(f"Target folder not found: {target}")
    if len(candidates) > 1:
        listed = ", ".join(str(path.relative_to(root)) for path in candidates)
        raise ValueError(f"Target name is ambiguous ({listed}); pass a project-relative path.")
    resolved = candidates[0].resolve(strict=True)
    if is_link(candidates[0]) or not resolved.is_relative_to(root):
        raise ValueError(f"Target must be a real folder inside the project: {target}")
    return resolved


def scaffold(target: Path) -> tuple[list[Path], list[Path]]:
    created: list[Path] = []
    skipped: list[Path] = []

    # Every folder from the target down to each leaf becomes a package, parents first.
    directories: list[Path] = [target]
    for relative in LAYOUT:
        current = target
        for part in Path(relative).parts:
            current = current / part
            if current not in directories:
                directories.append(current)
    plan: dict[Path, str] = {directory / "__init__.py": "" for directory in directories}

    name = target.name
    if not NAME_PATTERN.match(name):
        raise ValueError(f"Target folder name must be snake_case (a-z, 0-9, _): {name}")
    for relative, templates in FILES.items():
        for template in templates:
            file_name = template.format(name=name)
            plan[target / relative / file_name] = class_source(file_name)

    # Validate everything before touching the filesystem.
    for directory in directories:
        if is_link(directory) or (directory.exists() and not directory.is_dir()):
            raise ValueError(f"Directory conflict: {directory}")
    for path, source in plan.items():
        if is_link(path) or (path.exists() and not path.is_file()):
            raise ValueError(f"File conflict: {path}")
        ast.parse(source, filename=str(path))

    for directory in directories:
        directory.mkdir(exist_ok=True)
    for path, source in plan.items():
        if path.exists():
            skipped.append(path)
            continue
        # Exclusive creation: never truncate an existing file.
        try:
            with path.open("x", encoding="utf-8", newline="\n") as handle:
                handle.write(source)
            created.append(path)
        except FileExistsError:
            if is_link(path) or not path.is_file():
                raise ValueError(f"File conflict: {path}")
            skipped.append(path)
    return created, skipped


def clean_data(target: Path) -> str | None:
    """Remove target/data when it holds no files; a data folder with files is kept and reported."""
    data = target / "data"
    if is_link(data) or not data.is_dir():
        return None
    files = sum(1 for path in data.rglob("*") if is_link(path) or not path.is_dir())
    if files:
        return f"KEPT     {{}} ({files} files; delete only after user approval)"
    # rmdir (not rmtree) so a file that appears meanwhile is never deleted.
    for directory in sorted(data.rglob("*"), key=lambda path: len(path.parts), reverse=True):
        directory.rmdir()
    data.rmdir()
    return "REMOVED  {} (empty)"


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--target", required=True, help="Existing project-relative path or unique folder name")
    parser.add_argument("--root", type=Path, help="Explicit project root (optional for standalone testing)")
    args = parser.parse_args()
    try:
        root = (args.root if args.root is not None else project_root()).resolve(strict=True)
        if not root.is_dir():
            raise ValueError("Project root must be a directory.")
        target = resolve_target(root, args.target)
        created, skipped = scaffold(target)
        print(f"Target: {target.relative_to(root)}")
        for path in created:
            print(f"CREATED  {path.relative_to(root)}")
        for path in skipped:
            print(f"SKIPPED  {path.relative_to(root)} (existing file preserved)")
        data_result = clean_data(target)
        if data_result:
            print(data_result.format((target / "data").relative_to(root)))
        print(f"Done: {len(created)} created, {len(skipped)} preserved.")
        return 0
    except (ValueError, OSError) as error:
        print(f"ERROR: {error}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
