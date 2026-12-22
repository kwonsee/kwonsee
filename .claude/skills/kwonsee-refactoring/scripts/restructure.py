"""Move existing files of a feature folder into the clean architecture layout without changing behavior.

Reads a move plan (JSON: {"moves": {"old/rel.py": "new/rel.py"}}, paths relative to the target),
moves the files, adds __init__.py to new folders, rewrites imports that point at moved modules
(across the whole import root) and shifts Path(__file__) parent depths in moved files.
Code other than import lines and __file__ depths is never changed; nothing is deleted.
Dry run by default; pass --apply to write.
"""

from __future__ import annotations

import argparse
import ast
import json
import re
import sys
from pathlib import Path

SKIPPED_DIRS = {".git", ".venv", "venv", "__pycache__", "node_modules"}
NAME_PATTERN = re.compile(r"^[a-z][a-z0-9_]*$")
FROM_PREFIX = re.compile(r"^(\s*from\s+)(\.*[\w.]*)(\s+import\b)")
PARENTS_INDEX = re.compile(r"(Path\(__file__\)(?:\.resolve\(\))?\.parents\[)(\d+)(\])")
PARENT_CHAIN = re.compile(r"(Path\(__file__\)(?:\.resolve\(\))?)((?:\.parent(?!s))+)")


def project_root() -> Path:
    for candidate in Path(__file__).resolve().parents:
        if (candidate / ".git").exists():
            return candidate
    raise ValueError("Project root (.git) not found; pass --root.")


def inside(path: Path, base: Path) -> bool:
    return path.resolve().is_relative_to(base.resolve())


def module_of(path: Path, import_root: Path) -> str:
    parts = list(path.relative_to(import_root).with_suffix("").parts)
    if parts[-1] == "__init__":
        parts.pop()
    return ".".join(parts)


def package_of(path: Path, import_root: Path) -> list[str]:
    return list(path.relative_to(import_root).parent.parts)


def load_plan(plan_path: Path, target: Path) -> dict[Path, Path]:
    raw = json.loads(plan_path.read_text(encoding="utf-8"))
    moves_raw = raw.get("moves") if isinstance(raw, dict) else None
    if not isinstance(moves_raw, dict) or not moves_raw:
        raise ValueError('Plan must be {"moves": {"old/path": "new/path", ...}}')
    moves: dict[Path, Path] = {}
    for src_rel, dst_rel in moves_raw.items():
        src, dst = target / src_rel, target / dst_rel
        if not src.is_file() or src.is_symlink():
            raise ValueError(f"Source is not a regular file: {src_rel}")
        if not inside(src, target) or not inside(dst, target):
            raise ValueError(f"Paths must stay inside the target: {src_rel} -> {dst_rel}")
        if src.name == "__init__.py" or dst.name == "__init__.py":
            raise ValueError(f"__init__.py is not moved; it is created automatically: {src_rel}")
        if src.suffix != dst.suffix:
            raise ValueError(f"File extension must not change: {src_rel} -> {dst_rel}")
        if dst.exists():
            raise ValueError(f"Destination already exists (never overwritten): {dst_rel}")
        if dst.suffix == ".py":
            for part in Path(dst_rel).with_suffix("").parts:
                if not NAME_PATTERN.match(part):
                    raise ValueError(f"Destination path parts must be snake_case: {dst_rel}")
        moves[src] = dst
    if len(set(moves.values())) != len(moves):
        raise ValueError("Two sources map to the same destination.")
    return moves


def python_files(import_root: Path) -> list[Path]:
    return [
        path
        for path in import_root.rglob("*.py")
        if not SKIPPED_DIRS.intersection(path.relative_to(import_root).parts)
    ]


def remap(module: str, module_map: dict[str, str]) -> str | None:
    for old, new in module_map.items():
        if module == old:
            return new
        if module.startswith(old + "."):
            return new + module[len(old):]
    return None


def rewrite_imports(
    path: Path, source: str, import_root: Path, module_map: dict[str, str], moved: bool
) -> tuple[str, list[str], list[str]]:
    """Return new source, change log and manual-check warnings for one file."""
    tree = ast.parse(source, filename=str(path))
    lines = source.splitlines(keepends=True)
    changes: list[str] = []
    warnings: list[str] = []
    package = package_of(path, import_root)
    rel = path.relative_to(import_root)

    for node in ast.walk(tree):
        if isinstance(node, ast.ImportFrom):
            if node.level:
                base = package[: len(package) - (node.level - 1)] if node.level > 1 else package
                absolute = ".".join(base + ([node.module] if node.module else []))
            else:
                absolute = node.module or ""
            new_module = remap(absolute, module_map)
            if new_module is None:
                # `from pkg import moved_module`: every imported name must be a moved module in one new package.
                targets = [remap(f"{absolute}.{alias.name}", module_map) for alias in node.names]
                if all(targets):
                    parents = {target.rsplit(".", 1)[0] for target in targets if target}
                    names_kept = all(
                        target and target.rsplit(".", 1)[1] == alias.name for target, alias in zip(targets, node.names)
                    )
                    if len(parents) == 1 and names_kept:
                        new_module = parents.pop()
                    else:
                        warnings.append(f"{rel}:{node.lineno} imports moved modules by name; fix by hand")
                        continue
                elif any(targets):
                    warnings.append(f"{rel}:{node.lineno} mixes moved modules with other names; fix by hand")
                    continue
            if new_module is None and not (moved and node.level):
                continue
            # Moved files lose their relative position, so their relative imports become absolute.
            new_module = new_module or absolute
            index = node.lineno - 1
            match = FROM_PREFIX.match(lines[index])
            if not match:
                warnings.append(f"{rel}:{node.lineno} import line not in `from X import` form; fix by hand")
                continue
            old_line = lines[index]
            lines[index] = match.group(1) + new_module + match.group(3) + old_line[match.end():]
            changes.append(f"{rel}:{node.lineno}  {old_line.strip()}  ->  {lines[index].strip()}")
        elif isinstance(node, ast.Import):
            for alias in node.names:
                new_name = remap(alias.name, module_map)
                if new_name is None:
                    continue
                index = node.lineno - 1
                pattern = re.compile(rf"(?<![\w.]){re.escape(alias.name)}(?![\w])")
                old_line = lines[index]
                lines[index], count = pattern.subn(new_name, old_line, count=1)
                if count:
                    changes.append(f"{rel}:{node.lineno}  {old_line.strip()}  ->  {lines[index].strip()}")
                else:
                    warnings.append(f"{rel}:{node.lineno} could not rewrite `import {alias.name}`; fix by hand")
    return "".join(lines), changes, warnings


def shift_file_depth(source: str, delta: int, rel: Path) -> tuple[str, list[str], list[str]]:
    """Keep Path(__file__)-based paths pointing at the same place after the file moves `delta` levels deeper."""
    changes: list[str] = []
    warnings: list[str] = []
    if delta == 0 or "__file__" not in source:
        return source, changes, warnings

    def fix_index(match: re.Match[str]) -> str:
        new_index = int(match.group(2)) + delta
        if new_index < 0:
            warnings.append(f"{rel}: parents[{match.group(2)}] cannot shift by {delta}; fix by hand")
            return match.group(0)
        changes.append(f"{rel}: parents[{match.group(2)}] -> parents[{new_index}]")
        return f"{match.group(1)}{new_index}{match.group(3)}"

    def fix_chain(match: re.Match[str]) -> str:
        count = match.group(2).count(".parent")
        new_count = count + delta
        if new_count < 1:
            warnings.append(f"{rel}: .parent x{count} cannot shift by {delta}; fix by hand")
            return match.group(0)
        changes.append(f"{rel}: .parent x{count} -> .parent x{new_count}")
        return match.group(1) + ".parent" * new_count

    source = PARENTS_INDEX.sub(fix_index, source)
    source = PARENT_CHAIN.sub(fix_chain, source)
    leftover = [
        line.strip()
        for line in source.splitlines()
        if "__file__" in line and not PARENTS_INDEX.search(line) and not PARENT_CHAIN.search(line)
    ]
    for line in leftover:
        warnings.append(f"{rel}: other __file__ use, check the path by hand: {line}")
    return source, changes, warnings


def new_packages(moves: dict[Path, Path], target: Path) -> list[Path]:
    """Every folder from the target down to each destination needs an __init__.py."""
    folders: list[Path] = []
    for dst in moves.values():
        if dst.suffix != ".py":
            continue
        current = target
        for part in dst.parent.relative_to(target).parts:
            current = current / part
            if current not in folders:
                folders.append(current)
    return [folder / "__init__.py" for folder in [target, *folders] if not (folder / "__init__.py").exists()]


def unusable_dirs(
    target: Path, import_root: Path, moves: dict[Path, Path], texts: dict[Path, str]
) -> tuple[list[Path], list[str]]:
    """Folders left with nothing usable after the moves: completely empty folders anywhere in the target,
    and old source folders holding only empty __init__.py files. Folders still imported are kept."""
    emptied_sources = {parent for src in moves for parent in src.parents if parent != target and inside(parent, target)}
    folders = [
        path
        for path in target.rglob("*")
        if path.is_dir() and "__pycache__" not in path.relative_to(target).parts and not is_link_dir(path)
    ]
    removable: list[Path] = []
    warnings: list[str] = []
    for folder in sorted(folders, key=lambda path: len(path.parts), reverse=True):
        files = [
            child for child in folder.iterdir() if child.is_file() and child not in moves
        ]
        sub_folders = [child for child in folder.iterdir() if child.is_dir() and child.name != "__pycache__"]
        if any(sub not in removable for sub in sub_folders):
            continue
        only_empty_inits = all(
            child.name == "__init__.py" and not child.read_text(encoding="utf-8").strip() for child in files
        )
        if not only_empty_inits or (files and folder not in emptied_sources):
            continue
        package = module_of(folder / "__init__.py", import_root)
        pattern = re.compile(rf"(?<![\w.]){re.escape(package)}(?![\w])")
        users = [path for path, text in texts.items() if path.parent != folder and pattern.search(text)]
        if users:
            warnings.append(f"{folder.relative_to(import_root)} is empty but still referenced in {users[0].relative_to(import_root)}; kept")
            continue
        removable.append(folder)
    return removable, warnings


def is_link_dir(path: Path) -> bool:
    is_junction = getattr(path, "is_junction", None)
    return path.is_symlink() or bool(is_junction and is_junction())


def remove_unusable(folder: Path) -> None:
    """Delete only what unusable_dirs approved: empty __init__.py files, __pycache__ and empty folders."""
    for child in sorted(folder.rglob("*"), key=lambda path: len(path.parts), reverse=True):
        if child.is_file() and (child.name == "__init__.py" or "__pycache__" in child.parts):
            if child.name == "__init__.py" and child.read_text(encoding="utf-8").strip():
                raise ValueError(f"Refusing to delete non-empty file: {child}")
            child.unlink()
        elif child.is_dir():
            child.rmdir()
        else:
            raise ValueError(f"Refusing to delete unexpected file: {child}")
    folder.rmdir()


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--target", required=True, help="Project-relative feature folder, e.g. backend/spokes/launcher/mail")
    parser.add_argument("--plan", required=True, type=Path, help="Move plan JSON")
    parser.add_argument("--import-root", default="backend", help="Folder Python imports start from (default: backend)")
    parser.add_argument("--root", type=Path, help="Explicit project root (optional for standalone testing)")
    parser.add_argument("--apply", action="store_true", help="Write changes (default is a dry run)")
    args = parser.parse_args()
    try:
        root = (args.root if args.root is not None else project_root()).resolve(strict=True)
        target = (root / args.target).resolve(strict=True)
        import_root = (root / args.import_root).resolve(strict=True)
        if not target.is_dir() or not inside(target, import_root):
            raise ValueError("Target must be a folder inside the import root.")
        moves = load_plan(args.plan, target)

        module_map = {
            module_of(src, import_root): module_of(dst, import_root)
            for src, dst in moves.items()
            if src.suffix == ".py"
        }
        new_sources: dict[Path, str] = {}
        changes: list[str] = []
        warnings: list[str] = []
        texts: dict[Path, str] = {}
        for path in python_files(import_root):
            with path.open(encoding="utf-8", newline="") as handle:  # keep CRLF/LF as they are
                original = handle.read()
            moved = path in moves
            try:
                ast.parse(original, filename=str(path))
            except SyntaxError as error:
                # A broken file elsewhere must not block the move; a broken file being moved must.
                if moved:
                    raise
                warnings.append(f"{path.relative_to(import_root)}:{error.lineno} has a syntax error; skipped, imports not checked")
                continue
            source, file_changes, file_warnings = rewrite_imports(path, original, import_root, module_map, moved)
            changes += file_changes
            warnings += file_warnings
            if moved:
                delta = len(moves[path].parent.parts) - len(path.parent.parts)
                source, depth_changes, depth_warnings = shift_file_depth(source, delta, path.relative_to(import_root))
                changes += depth_changes
                warnings += depth_warnings
            if source != original:
                ast.parse(source, filename=str(path))
                new_sources[path] = source
            texts[moves.get(path, path)] = source
            leftover = [old for old in module_map if old in source]
            for old in leftover:
                warnings.append(f"{path.relative_to(import_root)}: old module name '{old}' still appears (string?); check by hand")
        inits = new_packages(moves, target)
        removals, removal_warnings = unusable_dirs(target, import_root, moves, texts)
        warnings += removal_warnings

        mode = "APPLY" if args.apply else "DRY RUN"
        print(f"[{mode}] Target: {target.relative_to(root)}")
        for src, dst in moves.items():
            print(f"MOVE     {src.relative_to(target)}  ->  {dst.relative_to(target)}")
        for init in inits:
            print(f"INIT     {init.relative_to(target)}")
        for change in changes:
            print(f"EDIT     {change}")
        for folder in removals:
            print(f"REMOVE   {folder.relative_to(target)}/ (nothing usable left)")
        for warning in warnings:
            print(f"WARN     {warning}")

        if args.apply:
            for init in inits:
                init.parent.mkdir(parents=True, exist_ok=True)
                with init.open("x", encoding="utf-8", newline="\n"):
                    pass
            for src, dst in moves.items():
                dst.parent.mkdir(parents=True, exist_ok=True)
                src.rename(dst)
            for path, source in new_sources.items():
                final = moves.get(path, path)
                final.write_text(source, encoding="utf-8", newline="")
            for folder in removals:
                if folder.exists():
                    remove_unusable(folder)
        print(
            f"Done: {len(moves)} moves, {len(inits)} __init__.py, {len(changes)} edits, "
            f"{len(removals)} removed, {len(warnings)} warnings."
        )
        return 0
    except (ValueError, OSError, SyntaxError, json.JSONDecodeError) as error:
        print(f"ERROR: {error}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
