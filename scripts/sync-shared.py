#!/usr/bin/env python3
"""Aplica os componentes oficiais do site às páginas institucionais no build.

Fontes únicas:
- shared/header.html: skip link, header e menu mobile
- shared/footer.html: footer
- shared/global.css: estrutura dos componentes compartilhados
- shared/typography.css: sistema tipográfico

Páginas institucionais com <main> recebem o layout automaticamente. Microsites,
portais e páginas independentes são preservados por diretório ou por
<body data-ws-layout="independent">.
"""
from __future__ import annotations

from pathlib import Path
from bs4 import BeautifulSoup
import re

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / '_site'

SKIP_RE = re.compile(r'<a\b(?=[^>]*\bclass=["\'][^"\']*\bskip\b)[^>]*>[\s\S]*?</a>', re.I)
HEADER_RE = re.compile(r'<header\b(?=[^>]*\bclass=["\'][^"\']*\bheader\b)[^>]*>[\s\S]*?</header>', re.I)
MOBILE_RE = re.compile(r'<nav\b(?=[^>]*\bid=["\']mobile-menu["\'])[^>]*>[\s\S]*?</nav>', re.I)
FOOTER_RE = re.compile(r'<footer\b(?=[^>]*\bclass=["\'][^"\']*\bfooter\b)[^>]*>[\s\S]*?</footer>', re.I)

# Estes caminhos têm identidade, navegação ou finalidade próprias e não recebem
# o header/footer institucional. Novas páginas independentes podem usar o
# atributo data-ws-layout="independent" no <body>.
INDEPENDENT_DIRS = {
    'assets', 'content', 'lilianfranca', 'promo1', 'promo2', 'shared',
    'widget', 'wshub', 'admin', 'aluno', 'wsvip', 'lab', 'storage',
}


def extract(regex: re.Pattern[str], text: str, name: str) -> str:
    match = regex.search(text)
    if not match:
        raise ValueError(f'Componente {name} ausente no arquivo-mestre. Build interrompido.')
    return match.group(0)


def with_active(fragment: str, url_path: str) -> str:
    """Aplica o estado ativo sem alterar o HTML-base do componente."""
    soup = BeautifulSoup(fragment, 'html.parser')
    for a in soup.select('a[aria-current]'):
        del a['aria-current']

    if url_path == '/':
        for a in soup.select('a[href="/#inicio"]'):
            a['aria-current'] = 'page'
    else:
        for a in soup.select(f'a[href="{url_path}"]'):
            a['aria-current'] = 'page'

        if url_path.startswith('/blog/') and url_path != '/blog/':
            for a in soup.select('a[href="/blog/"]'):
                a['aria-current'] = 'location'
        elif url_path.startswith('/widgets/') and url_path != '/widgets/':
            for a in soup.select('a[href="/widgets/"]'):
                a['aria-current'] = 'location'
        elif url_path in {
            '/autoridade-digital/', '/experiencia-e-dados/', '/fora-de-orbita/',
            '/ia-na-pratica/', '/manual-de-sobrevivencia/', '/mergulho-profundo/',
            '/pitacos-digitais/', '/radar-de-novidades/',
        }:
            for a in soup.select('a[href="/blog/"]'):
                a['aria-current'] = 'location'
        elif url_path in {'/musicos/', '/beleza/'}:
            for a in soup.select('a[href="/cases/"]'):
                a['aria-current'] = 'location'
    return str(soup)


def route_for(path: Path) -> str:
    rel = path.relative_to(OUT)
    if rel.name == 'index.html':
        return '/' if len(rel.parts) == 1 else '/' + '/'.join(rel.parts[:-1]) + '/'
    return '/' + rel.as_posix()


def is_independent(path: Path, html: str) -> bool:
    rel = path.relative_to(OUT)
    if rel.parts and rel.parts[0].lower() in INDEPENDENT_DIRS:
        return True
    body = re.search(r'<body\b([^>]*)>', html, re.I)
    if body and re.search(r'data-ws-layout=["\']independent["\']', body.group(1), re.I):
        return True
    return False


def ensure_head_assets(html: str) -> str:
    """Garante CSS, fonte e scripts básicos e invalida cache dos componentes globais."""
    def set_versioned_stylesheet(source: str, path: str, version: str) -> tuple[str, bool]:
        target = re.escape(path.lstrip('/'))
        pattern = re.compile(
            r'<link\b(?=[^>]*\bhref=["\'](?:[^"\']*/)?' + target +
            r'(?:\?[^"\']*)?["\'])[^>]*>',
            re.I,
        )
        match = pattern.search(source)
        if match:
            tag = re.sub(
                r'(\bhref=["\'])[^"\']*(["\'])',
                lambda m: m.group(1) + path + '?v=' + version + m.group(2),
                match.group(0),
                count=1,
                flags=re.I,
            )
            return source[:match.start()] + tag + source[match.end():], True
        return source, False

    # O CSS-base deve vir antes do CSS específico da página.
    if not re.search(r'<link\b(?=[^>]*\bhref=["\'](?:[^"\']*/)?styles\.css(?:\?[^"\']*)?["\'])', html, re.I):
        html = re.sub(r'(<head\b[^>]*>)', r'\1\n<link rel="stylesheet" href="/styles.css">', html, count=1, flags=re.I)

    html, has_global = set_versioned_stylesheet(html, '/shared/global.css', '1.1.0')
    html, has_typography = set_versioned_stylesheet(html, '/shared/typography.css', '1.1.0')

    additions: list[str] = []
    if not has_global:
        additions.append('<link rel="stylesheet" href="/shared/global.css?v=1.1.0">')
    if not has_typography:
        additions.append('<link rel="stylesheet" href="/shared/typography.css?v=1.1.0">')

    if 'fonts.googleapis.com' not in html:
        additions.append('<link rel="preconnect" href="https://fonts.googleapis.com">')
    if 'fonts.gstatic.com' not in html:
        additions.append('<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>')
    if 'fonts.googleapis.com/css2?family=Inter' not in html:
        additions.append('<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap" rel="stylesheet">')

    if not re.search(r'<script\b(?=[^>]*\bsrc=["\'][^"\']*/shared/global\.js(?:\?[^"\']*)?["\'])', html, re.I):
        additions.append('<script defer src="/shared/global.js"></script>')
    if not re.search(r'<script\b(?=[^>]*\bsrc=["\'][^"\']*/privacy\.js(?:\?[^"\']*)?["\'])', html, re.I):
        additions.append('<script defer src="/privacy.js"></script>')

    if additions:
        if re.search(r'</head\s*>', html, re.I):
            html = re.sub(r'</head\s*>', '\n' + '\n'.join(additions) + '\n</head>', html, count=1, flags=re.I)
        else:
            raise ValueError('Página institucional sem </head>; build interrompido para evitar saída incompleta.')

    body_match = re.search(r'<body\b([^>]*)>', html, re.I)
    if body_match and 'data-ws-layout=' not in body_match.group(1):
        opening = body_match.group(0)
        html = html.replace(opening, opening[:-1] + ' data-ws-layout="main">', 1)
    return html


def apply_components(path: Path, skip: str, header: str, mobile: str, footer: str) -> bool:
    html = path.read_text(encoding='utf-8')
    if is_independent(path, html):
        return False

    # Não converter arquivos-fonte de conteúdo, redirects ou fragmentos em páginas.
    if not re.search(r'<main\b|role=["\']main["\']', html, re.I):
        return False

    route = route_for(path)
    active_header = with_active(header, route)
    active_mobile = with_active(mobile, route)

    if HEADER_RE.search(html):
        html = HEADER_RE.sub(lambda _: active_header, html, count=1)
        if MOBILE_RE.search(html):
            html = MOBILE_RE.sub(lambda _: active_mobile, html, count=1)
        else:
            html = re.sub(r'</header\s*>', lambda m: m.group(0) + '\n' + active_mobile, html, count=1, flags=re.I)
        if SKIP_RE.search(html):
            html = SKIP_RE.sub(skip, html, count=1)
        else:
            html = HEADER_RE.sub(lambda m: skip + '\n' + m.group(0), html, count=1)
    else:
        top = skip + '\n' + active_header + '\n' + active_mobile + '\n'
        match = re.search(r'<main\b|<[^>]+\brole=["\']main["\']', html, re.I)
        if not match:
            return False
        html = html[:match.start()] + top + html[match.start():]

    if FOOTER_RE.search(html):
        html = FOOTER_RE.sub(lambda _: footer, html, count=1)
    elif re.search(r'</body\s*>', html, re.I):
        html = re.sub(r'</body\s*>', lambda m: footer + '\n' + m.group(0), html, count=1, flags=re.I)
    else:
        return False

    html = ensure_head_assets(html)
    path.write_text(html, encoding='utf-8')
    return True


def main() -> None:
    if not OUT.exists():
        raise SystemExit('Erro: execute python scripts/build-blog.py antes.')

    header_source = (ROOT / 'shared' / 'header.html').read_text(encoding='utf-8')
    footer_source = (ROOT / 'shared' / 'footer.html').read_text(encoding='utf-8')
    skip = extract(SKIP_RE, header_source, 'atalho de acessibilidade')
    header = extract(HEADER_RE, header_source, 'header')
    mobile = extract(MOBILE_RE, header_source, 'menu mobile')
    footer = extract(FOOTER_RE, footer_source, 'footer')

    changed = 0
    skipped = 0
    for path in sorted(OUT.rglob('*.html')):
        try:
            if apply_components(path, skip, header, mobile, footer):
                changed += 1
            else:
                skipped += 1
        except Exception as exc:
            raise SystemExit(f'Falha ao sincronizar {path.relative_to(OUT)}: {exc}') from exc

    print(f'Layout institucional aplicado: {changed} páginas atualizadas; {skipped} páginas/fragmentos independentes preservados.')


if __name__ == '__main__':
    main()
