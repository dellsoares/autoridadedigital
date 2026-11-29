#!/usr/bin/env python3
"""Ajustes SEO no HTML gerado para GitHub Pages.

Atenção: não altera o HTML fonte. Cloudflare 'email_off' preserva o link
mailto e impede a substituição do destino por /cdn-cgi/l/email-protection
apenas nestas dez páginas reportadas pelo Semrush. Esse endereço ficará
visível para bots: compromisso deliberado, documentado no memorial.
"""

from pathlib import Path
import re

ROOT = Path(__file__).resolve().parent.parent
OUTPUT = ROOT / "_site"
TARGETS = (
    "index.html",
    "autoridade-digital/index.html",
    "beleza/index.html",
    "blog/index.html",
    "cursos/index.html",
    "experiencia-e-dados/index.html",
    "faq/index.html",
    "fora-de-orbita/index.html",
    "ia-na-pratica/index.html",
    "manual-de-sobrevivencia/index.html",
)
MAILTO_ANCHOR = re.compile(
    r'<a\b[^>]*\bhref\s*=\s*(["\'])mailto:[^"\']+\1[^>]*>.*?</a>',
    flags=re.I | re.S,
)


def keep_mailto_accessible(text: str) -> tuple[str, int]:
    """Insere marcadores Cloudflare só em âncoras mailto sem marcador."""
    changed = 0

    def replace(match: re.Match) -> str:
        nonlocal changed
        prefix = text[max(0, match.start() - 45):match.start()]
        if '<!--email_off-->' in prefix and '<!--/email_off-->' not in prefix:
            return match.group(0)
        changed += 1
        return '<!--email_off-->' + match.group(0) + '<!--/email_off-->'

    return MAILTO_ANCHOR.sub(replace, text), changed


def main() -> None:
    if not OUTPUT.is_dir():
        raise SystemExit("Erro: diretório _site ausente. Rode scripts/build-blog.py primeiro.")
    wrapped = 0
    for rel in TARGETS:
        dest = OUTPUT / rel
        if not dest.is_file():
            raise SystemExit(f"Erro: página não encontrada no build: {rel}")
        original = dest.read_text(encoding="utf-8")
        altered, count = keep_mailto_accessible(original)
        if count:
            dest.write_text(altered, encoding="utf-8")
        wrapped += count
        print(f"SEO Cloudflare: {rel}: {count} link(s) protegido(s) contra reescrita")
    if not (OUTPUT / "llms.txt").is_file():
        raise SystemExit("Erro: llms.txt não foi copiado para _site")
    print(f"SEO pós-build: {wrapped} links mailto preservados; llms.txt presente.")


if __name__ == "__main__":
    main()
