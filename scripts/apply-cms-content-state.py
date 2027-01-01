#!/usr/bin/env python3
"""Aplica agendamentos e exclusões do CMS antes/depois do build estático."""
from __future__ import annotations

import argparse
import datetime as dt
import json
import os
import re
import shutil
import sys
import xml.etree.ElementTree as ET
from pathlib import Path
from zoneinfo import ZoneInfo

import yaml

DOMAIN = "https://wendellsoares.jor.br"
TZ = ZoneInfo("America/Sao_Paulo")
SLUG_RE = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")
RESERVED_PAGES = {
    "admin", "blog", "wshub", "assets", "shared", "content", "scripts",
    "_site", "wsvip", "api", "vendor",
}
ROOT = Path(os.environ.get("CMS_CONTENT_ROOT", Path(__file__).resolve().parents[1])).resolve()
OUT = Path(os.environ.get("CMS_CONTENT_OUT", ROOT / "_site")).resolve()
STATE_PATH = ROOT / "CMS-CONTENT-STATE.json"
POSTS_DIR = ROOT / "content" / "posts"
SITEMAP_NS = "http://www.sitemaps.org/schemas/sitemap/0.9"


def now_sao_paulo() -> dt.datetime:
    return dt.datetime.now(TZ)


def parse_schedule(value: object, source: Path) -> dt.datetime | None:
    if value in (None, ""):
        return None
    try:
        if isinstance(value, dt.datetime):
            parsed = value
        elif isinstance(value, dt.date):
            parsed = dt.datetime.combine(value, dt.time.min)
        else:
            raw = str(value).strip()
            if raw.endswith("Z"):
                raw = raw[:-1] + "+00:00"
            parsed = dt.datetime.fromisoformat(raw)
        if parsed.tzinfo is None:
            parsed = parsed.replace(tzinfo=TZ)
        return parsed.astimezone(TZ)
    except Exception as exc:
        raise ValueError(
            f"{source.name}: scheduled_at inválido ({value!r}); use ISO 8601 com fuso."
        ) from exc


def read_frontmatter(path: Path) -> tuple[str, re.Match[str], dict, str]:
    text = path.read_text(encoding="utf-8-sig")
    match = re.match(
        r"\A(---[ \t]*\r?\n)(.*?)(^---[ \t]*\r?\n)(.*)\Z",
        text,
        flags=re.S | re.M,
    )
    if not match:
        raise ValueError(f"{path.name}: frontmatter YAML ausente ou inválido.")
    data = yaml.safe_load(match.group(2)) or {}
    if not isinstance(data, dict):
        raise ValueError(f"{path.name}: frontmatter precisa ser um objeto YAML.")
    slug = str(data.get("slug") or path.stem).strip()
    if not SLUG_RE.fullmatch(slug):
        raise ValueError(f"{path.name}: slug inválido no frontmatter: {slug!r}.")
    return text, match, data, slug


def write_published(path: Path, text: str, match: re.Match[str], published: bool) -> bool:
    front = match.group(2)
    value = "true" if published else "false"
    if re.search(r"(?m)^published\s*:", front):
        updated_front = re.sub(
            r"(?m)^published\s*:\s*.*$",
            f"published: {value}",
            front,
            count=1,
        )
    else:
        updated_front = front.rstrip() + f"\npublished: {value}\n"
    updated = match.group(1) + updated_front + match.group(3) + match.group(4)
    if updated == text:
        return False
    path.write_text(updated, encoding="utf-8")
    return True


def post_files() -> list[Path]:
    if not POSTS_DIR.is_dir():
        return []
    files = sorted([*POSTS_DIR.glob("*.md"), *POSTS_DIR.glob("*.html")])
    return [path for path in files if not path.name.startswith("_")]


def load_state() -> dict:
    if not STATE_PATH.is_file():
        return {"schema": "central-ws-content-state/1", "deleted": []}
    try:
        state = json.loads(STATE_PATH.read_text(encoding="utf-8"))
    except Exception as exc:
        raise ValueError("CMS-CONTENT-STATE.json não contém JSON válido.") from exc
    if not isinstance(state, dict) or state.get("schema") != "central-ws-content-state/1":
        raise ValueError("CMS-CONTENT-STATE.json tem schema desconhecido.")
    deleted = state.get("deleted", [])
    if not isinstance(deleted, list):
        raise ValueError("CMS-CONTENT-STATE.json: deleted precisa ser uma lista.")
    normalized = []
    seen = set()
    for item in deleted:
        if not isinstance(item, dict):
            raise ValueError("CMS-CONTENT-STATE.json: item de exclusão inválido.")
        kind = item.get("kind")
        slug = item.get("slug")
        if kind not in ("page", "post") or not isinstance(slug, str) or not SLUG_RE.fullmatch(slug):
            raise ValueError("CMS-CONTENT-STATE.json: tipo ou slug de exclusão inválido.")
        key = (kind, slug)
        if key not in seen:
            normalized.append({"kind": kind, "slug": slug})
            seen.add(key)
    return {"schema": "central-ws-content-state/1", "deleted": normalized}


def records() -> list[tuple[Path, str, re.Match[str], dict, str]]:
    result = []
    for path in post_files():
        text, match, data, slug = read_frontmatter(path)
        result.append((path, text, match, data, slug))
    return result


def prepare() -> None:
    state = load_state()
    deleted_posts = {
        item["slug"] for item in state["deleted"] if item["kind"] == "post"
    }
    now = now_sao_paulo()
    changed = 0
    for path, text, match, data, slug in records():
        scheduled = parse_schedule(data.get("scheduled_at"), path)
        if slug in deleted_posts:
            desired = False
            reason = "excluído no CMS"
        elif scheduled is not None:
            desired = now >= scheduled
            reason = "horário atingido" if desired else "aguardando horário"
        else:
            continue
        if write_published(path, text, match, desired):
            changed += 1
        print(f"[CMS] {slug}: published={str(desired).lower()} ({reason}).")
    print(f"[CMS] Preparação concluída. {changed} arquivo(s) atualizado(s).")


def remove_path(target: Path) -> bool:
    if target.is_symlink() or (target.exists() and not target.is_dir()):
        target.unlink()
        return True
    if target.is_dir():
        shutil.rmtree(target)
        return True
    return False


def remove_sitemap_entries(suppressed_posts: set[str], deleted_pages: set[str]) -> None:
    sitemap = OUT / "sitemap.xml"
    if not sitemap.is_file():
        return
    ET.register_namespace("", SITEMAP_NS)
    tree = ET.parse(sitemap)
    root = tree.getroot()
    removed = 0
    article_path = re.compile(r"^/blog/([a-z0-9]+(?:-[a-z0-9]+)*)/$")
    for element in list(root.findall(f"{{{SITEMAP_NS}}}url")):
        loc = element.find(f"{{{SITEMAP_NS}}}loc")
        if loc is None or not loc.text:
            continue
        url = loc.text.strip()
        if not url.startswith(DOMAIN):
            continue
        path = url[len(DOMAIN):]
        match = article_path.fullmatch(path)
        stale_article = bool(match and match.group(1) in suppressed_posts)
        deleted_page = any(path == f"/{slug}/" for slug in deleted_pages)
        if stale_article or deleted_page:
            root.remove(element)
            removed += 1
    tree.write(sitemap, encoding="utf-8", xml_declaration=True)
    print(f"[CMS] Sitemap: {removed} URL(s) removida(s).")


def finalize(keep_state: bool) -> None:
    if not OUT.is_dir():
        raise ValueError("A pasta _site não existe. Execute o build do blog antes da finalização.")
    state = load_state()
    deleted_pages = {
        item["slug"] for item in state["deleted"]
        if item["kind"] == "page" and item["slug"] not in RESERVED_PAGES
    }
    deleted_posts = {
        item["slug"] for item in state["deleted"] if item["kind"] == "post"
    }
    now = now_sao_paulo()
    active_posts: set[str] = set()
    suppressed_posts: set[str] = set(deleted_posts)

    for path, _text, _match, data, slug in records():
        scheduled = parse_schedule(data.get("scheduled_at"), path)
        published = data.get("published", False) is True
        due = scheduled is None or now >= scheduled
        if slug in deleted_posts or not published or not due:
            suppressed_posts.add(slug)
        else:
            active_posts.add(slug)

    for slug in sorted(suppressed_posts):
        target = OUT / "blog" / slug
        if remove_path(target):
            print(f"[CMS] Saída suprimida: blog/{slug}/")

    for slug in sorted(deleted_pages):
        page = OUT / slug
        page_assets = OUT / "assets" / "pages" / slug
        for target in (page, page_assets):
            if remove_path(target):
                print(f"[CMS] Página removida da saída: {target.relative_to(OUT)}")

    remove_sitemap_entries(suppressed_posts, deleted_pages)

    # Arquivos de controle do pacote são internos; só o estado é mantido para o
    # sincronizador da HostGator processar exclusões explícitas e seguras.
    for name in ("CMS-EXPORT-README.txt", "CMS-EXPORT-MANIFEST.json"):
        path = OUT / name
        if path.is_file():
            path.unlink()
    runtime_state = {
        "schema": "central-ws-content-state/1",
        "generated_at": now.isoformat(),
        "deleted": state["deleted"],
        "suppressed": [
            {"kind": "post", "slug": slug}
            for slug in sorted(suppressed_posts - deleted_posts)
        ],
    }
    state_out = OUT / "CMS-CONTENT-STATE.json"
    if keep_state:
        state_out.write_text(
            json.dumps(runtime_state, ensure_ascii=False, indent=2) + "\n",
            encoding="utf-8",
        )
    elif state_out.exists():
        state_out.unlink()

    print(
        "[CMS] Finalização concluída. "
        f"Artigos ativos: {len(active_posts)}; suprimidos: {len(suppressed_posts)}; "
        f"páginas excluídas: {len(deleted_pages)}."
    )


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("phase", choices=("prepare", "finalize"))
    parser.add_argument(
        "--keep-state",
        action="store_true",
        help="mantém CMS-CONTENT-STATE.json em _site para o sincronizador HostGator.",
    )
    args = parser.parse_args()
    try:
        if args.phase == "prepare":
            prepare()
        else:
            finalize(args.keep_state)
    except Exception as exc:
        print(f"[CMS] ERRO: {exc}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
