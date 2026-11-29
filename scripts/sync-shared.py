#!/usr/bin/env python3
"""Sincroniza o header, o menu mobile e o footer NA VERSÃO PUBLICADA.

A HOME é a fonte oficial de verdade para os componentes. A etapa roda
APÓS scripts/build-blog.py e edita só _site/, não os arquivos-fonte.
Não usa injeção JavaScript: a navegação fica no HTML para usuários e buscadores.
Páginas independentes (WS Hub), redirects e microsites são preservados.
"""
from __future__ import annotations

from pathlib import Path
from bs4 import BeautifulSoup
import re

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / '_site'
HEADER_RE = re.compile(r'<header\b(?=[^>]*\bclass=["\'][^"\']*\bheader\b)[^>]*>[\s\S]*?</header>', re.I)
MOBILE_RE = re.compile(r'<nav\b(?=[^>]*\bid=["\']mobile-menu["\'])[^>]*>[\s\S]*?</nav>', re.I)
FOOTER_RE = re.compile(r'<footer\b(?=[^>]*\bclass=["\'][^"\']*\bfooter\b)[^>]*>[\s\S]*?</footer>', re.I)


def extract(regex, text, name):
    match = regex.search(text)
    if not match:
        raise ValueError(f'Componente {name} ausente da home. Publicação interrompida para evitar páginas quebradas.')
    return match.group(0)


def with_active(fragment: str, url_path: str) -> str:
    """Mantém marcação de página ativa sem alterar o layout de referência."""
    soup = BeautifulSoup(fragment, 'html.parser')
    for a in soup.select('a[aria-current]'):
        del a['aria-current']
    if url_path == '/':
        for a in soup.select('a[href="/#inicio"]'):
            a['aria-current'] = 'page'
    else:
        exact = soup.select(f'a[href="{url_path}"]')
        for a in exact:
            a['aria-current'] = 'page'
        if url_path.startswith('/blog/') and url_path != '/blog/':
            for a in soup.select('a[href="/blog/"]'):
                a['aria-current'] = 'location'
        elif url_path.startswith('/widgets/') and url_path != '/widgets/':
            for a in soup.select('a[href="/widgets/"]'):
                a['aria-current'] = 'location'
        elif url_path in ['/autoridade-digital/', '/experiencia-e-dados/', '/fora-de-orbita/',
                          '/ia-na-pratica/', '/manual-de-sobrevivencia/', '/mergulho-profundo/',
                          '/pitacos-digitais/', '/radar-de-novidades/']:
            for a in soup.select('a[href="/blog/"]'):
                a['aria-current'] = 'location'
    return str(soup)


def main() -> None:
    home = OUT / 'index.html'
    if not home.exists():
        raise SystemExit('Erro: rode python scripts/build-blog.py antes.')
    home_html = home.read_text(encoding='utf-8')
    header = extract(HEADER_RE, home_html, 'header')
    mobile = extract(MOBILE_RE, home_html, 'menu mobile')
    footer = extract(FOOTER_RE, home_html, 'footer')
    changed = 0
    skipped = 0
    for path in sorted(OUT.rglob('*.html')):
        rel = path.relative_to(OUT)
        if path == home or (rel.parts and rel.parts[0] in {'wshub', 'widget', 'cursos'}):
            continue
        html = path.read_text(encoding='utf-8')
        # Apenas páginas que adotam TODOS os componentes do site principal.
        if not (HEADER_RE.search(html) and MOBILE_RE.search(html) and FOOTER_RE.search(html)):
            skipped += 1
            continue
        route = '/' + '/'.join(rel.parts[:-1]) + '/' if len(rel.parts) > 1 else '/'
        html = HEADER_RE.sub(lambda _: with_active(header, route), html, count=1)
        html = MOBILE_RE.sub(lambda _: with_active(mobile, route), html, count=1)
        html = FOOTER_RE.sub(lambda _: footer, html, count=1)
        path.write_text(html, encoding='utf-8')
        changed += 1
    print(f'Header/footer da home sincronizados: {changed} páginas; {skipped} páginas fora do layout principal preservadas.')


if __name__ == '__main__':
    main()
