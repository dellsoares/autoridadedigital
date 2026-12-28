#!/usr/bin/env python3
"""Gera o índice da busca e posiciona o acionador no header institucional."""
from pathlib import Path
from urllib.parse import urlsplit, unquote
import xml.etree.ElementTree as ET
import json
import re
from bs4 import BeautifulSoup

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / '_site'
TAG = '<script src="/shared/ws-search.js?v=1.1.0" defer data-ws-search></script>'
HOSTS = {'wendellsoares.jor.br', 'www.wendellsoares.jor.br'}
PRIVATE = {'admin', 'aluno', 'propostas', 'presenca', 'inscricao', 'certificado', 'convite', 'wsvip', 'lab', 'nr35beta', 'content', 'storage', 'teste', 'privado'}
INDEPENDENT_DIRS = {'assets', 'content', 'lilianfranca', 'promo1', 'promo2', 'shared', 'widget', 'wshub', 'admin', 'aluno', 'wsvip', 'lab', 'storage'}
SCRIPT_RE = re.compile(r'<script\b(?=[^>]*\bdata-ws-search\b)[^>]*>[\s\S]*?</script>', re.I)


def allowed(route: str) -> bool:
    parts = route.strip('/').lower().split('/')
    return not any(p in PRIVATE for p in parts) and (parts[0] != 'wshub' or len(parts) == 1 or parts[1] == 'cursos')


def inject_search(html: str, has_main_header: bool) -> str:
    match = SCRIPT_RE.search(html)
    if not has_main_header:
        return SCRIPT_RE.sub('', html)
    if match:
        tag = match.group(0)
        tag = re.sub(r'\bsrc=["\'][^"\']*["\']', 'src="/shared/ws-search.js?v=1.1.0"', tag, count=1, flags=re.I)
        return html[:match.start()] + tag + html[match.end():]
    if re.search(r'</body\s*>', html, re.I):
        return re.sub(r'</body\s*>', TAG + '\n</body>', html, count=1, flags=re.I)
    return html


def main() -> None:
    if not (OUT / 'sitemap.xml').is_file():
        raise SystemExit('Execute o build do site primeiro.')

    routes = set()
    for el in ET.parse(OUT / 'sitemap.xml').iter():
        if el.tag.split('}')[-1] != 'loc' or not el.text:
            continue
        url = urlsplit(el.text.strip())
        route = unquote(url.path)
        if url.hostname in HOSTS and route.startswith('/') and not route.startswith('//') and '..' not in route.split('/') and not url.query and allowed(route):
            routes.add(route)

    # Catálogo público de cursos: somente páginas com entrada própria.
    for file in (OUT / 'wshub/cursos').glob('*/index.html'):
        route = '/' + file.parent.relative_to(OUT).as_posix() + '/'
        if allowed(route):
            routes.add(route)

    records = []
    injected = 0
    for route in sorted(routes):
        file = OUT / route.lstrip('/')
        if file.is_dir():
            file = file / 'index.html'
        if not file.is_file() or file.suffix.lower() != '.html' or not file.resolve().is_relative_to(OUT.resolve()):
            continue

        html = file.read_text(encoding='utf-8')
        soup = BeautifulSoup(html, 'html.parser')
        if any('noindex' in str(meta.get('content', '')).lower() for meta in soup.find_all('meta') if str(meta.get('name', '')).lower() in ('robots', 'googlebot')):
            continue
        if soup.find('meta', attrs={'http-equiv': re.compile('^refresh$', re.I)}):
            continue
        if not soup.body:
            continue

        title = ' '.join((soup.title.get_text(' ', strip=True) if soup.title else route).split())
        description = soup.find('meta', attrs={'name': 'description'})
        description = ' '.join(str(description.get('content', '') if description else '').split())
        content = soup.select_one('main, [role="main"]') or soup.body
        for element in content.select('script,style,noscript,template,nav,header,footer,form,[hidden],[aria-hidden="true"],#mobile-menu,[data-ws-search]'):
            element.decompose()
        body = ' '.join(content.get_text(' ', strip=True).split())
        records.append(dict(url=route, title=title, description=description, text=body[:120000]))


    if not records:
        raise SystemExit('Nenhuma página pública encontrada para a pesquisa.')

    (OUT / 'shared').mkdir(exist_ok=True)
    (OUT / 'shared/ws-search-index.json').write_text(json.dumps(records, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')

    # O acionador aparece em toda página que realmente usa o layout institucional,
    # mesmo que ela não esteja no sitemap (por exemplo, a página 404).
    for file in sorted(OUT.rglob('*.html')):
        html = file.read_text(encoding='utf-8')
        soup = BeautifulSoup(html, 'html.parser')
        has_main_header = bool(soup.select_one('header.header .header-actions') and soup.select_one('main, [role="main"]') and (not file.relative_to(OUT).parts or file.relative_to(OUT).parts[0].lower() not in INDEPENDENT_DIRS) and not re.search(r'data-ws-layout=["\']independent["\']', str(soup.body or ''), re.I))
        updated = inject_search(html, has_main_header)
        if updated != html:
            file.write_text(updated, encoding='utf-8')
            if has_main_header:
                injected += 1

    print(f'WS Busca v1.1.0: {len(records)} páginas indexadas; acionador inserido/atualizado em {injected} páginas institucionais.')


if __name__ == '__main__':
    main()
