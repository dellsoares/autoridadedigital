#!/usr/bin/env python3
"""Melhorias conservadoras no site publicado (somente _site/).

Padroniza títulos com valores da home em CSS separado; prioriza mídia do
primeiro bloco e adia imagens fora da dobra; complementa metadados OG/Twitter
e breadcrumbs JSON-LD apenas quando ausentes. Não muda textos, scripts,
URLs canônicas nem imagens aprovadas e não bloqueia a publicação com checks.
"""
from __future__ import annotations

import html as html_module
import json
from pathlib import Path
import re
from bs4 import BeautifulSoup

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / '_site'
DOMAIN = 'https://wendellsoares.jor.br'
DEFAULT_IMAGE = DOMAIN + '/assets/simbolo-astronauta-512.webp'
IMG_TAG_RE = re.compile(r'<img\b[^>]*>', re.I | re.S)
def has_attr(name: str, tag: str) -> bool:
    return bool(re.search(r'\b' + re.escape(name) + r'\s*=', tag, re.I))


def add_attr(tag, name, value):
    if has_attr(name, tag):
        return tag
    # Insert before closing: handles self closing img tags.
    at = tag.rfind('/>')
    if at == -1:
        at = tag.rfind('>')
    return tag[:at] + f' {name}="{value}"' + tag[at:]


def images_after_fold(text: str) -> tuple[str, int]:
    """Nunca marca como lazy a primeira imagem do conteúdo (LCP potencial)."""
    main = re.search(r'<main\b[^>]*>', text, re.I)
    if not main:
        return text, 0
    main_end = re.search(r'</main>', text[main.end():], re.I)
    end = (main.end()+main_end.start()) if main_end else len(text)
    before, body, after = text[:main.end()], text[main.end():end], text[end:]
    seen_main = 0
    changed = 0

    def convert(m):
        nonlocal seen_main, changed
        tag = m.group(0)
        if re.search(r'\b(?:data-src|srcset|data-lazy|loading)\s*=', tag, re.I):
            # Preserve existing loading strategies and srcset behavior.
            seen_main += 1
            return tag
        if re.search(r'\b(?:aria-hidden|role)=["\'](?:true|presentation)["\']', tag, re.I):
            return tag
        seen_main += 1
        tag = add_attr(tag, 'decoding', 'async')
        if seen_main == 1:
            # Não atribuir prioridade máxima a um logo/decorativo pequeno.
            changed += 1
            return tag
        changed += 1
        return add_attr(tag, 'loading', 'lazy')
    return before + IMG_TAG_RE.sub(convert, body) + after, changed


def has_meta(soup, name=None, prop=None):
    if name is not None:
        return soup.head.find('meta', attrs={'name': name}) is not None
    return soup.head.find('meta', attrs={'property': prop}) is not None


def canonical_from(soup):
    for link in soup.head.find_all('link'):
        if 'canonical' in link.get('rel', []):
            return link.get('href', '')
    return ''


def meta_tags(text, route):
    """Injeta metadados faltantes antes de </head>, preservando o HTML existente."""
    soup = BeautifulSoup(text, 'html.parser')
    if not soup.head:
        return text, 0
    page_url = canonical_from(soup)
    if not page_url.startswith(DOMAIN + '/'):
        return text, 0  # redirects/URLs externas: nunca fabricar canonical.
    image = (soup.head.find('meta', attrs={'property': 'og:image'}) or {}).get('content') or DEFAULT_IMAGE
    title = (soup.head.find('meta', attrs={'property': 'og:title'}) or {}).get('content') or (soup.title.get_text(' ', strip=True) if soup.title else 'Wendell Soares')
    descr = (soup.head.find('meta', attrs={'name': 'description'}) or {}).get('content', '')
    insert = []
    def property_meta(key, value):
        if not has_meta(soup, prop=key) and value:
            insert.append(f'<meta property="{key}" content="{html_module.escape(value, quote=True)}">')
    def name_meta(key, value):
        if not has_meta(soup, name=key) and value:
            insert.append(f'<meta name="{key}" content="{html_module.escape(value, quote=True)}">')
    property_meta('og:type', 'website')
    property_meta('og:locale', 'pt_BR')
    property_meta('og:site_name', 'Wendell Soares')
    property_meta('og:title', title)
    property_meta('og:description', descr)
    property_meta('og:url', page_url)
    property_meta('og:image', image)
    property_meta('og:image:alt', 'Identidade visual de Wendell Soares')
    name_meta('twitter:card', 'summary_large_image')
    name_meta('twitter:image', image)
    # BreadcrumbList apenas para páginas com navegação real e sem breadcrumbs duplicados.
    if route != '/' and '/blog/' not in route and not re.search(r'"@type"\s*:\s*"BreadcrumbList"', text):
        parts = [('Início', DOMAIN + '/')]
        if route.startswith('/widgets/') and route != '/widgets/':
            parts.append(('Widgets', DOMAIN + '/widgets/'))
        page_name = (soup.h1.get_text(' ', strip=True)[:85] if soup.h1 else title)
        if route == '/widgets/publicadorwp/':
            page_name = 'Publicador WP'
        parts.append((page_name, DOMAIN + route))
        breadcrumb = {'@context':'https://schema.org','@type':'BreadcrumbList','itemListElement':[
            {'@type':'ListItem','position':i+1,'name':name,'item':url} for i,(name,url) in enumerate(parts)
        ]}
        insert.append('<script type="application/ld+json">'+json.dumps(breadcrumb,ensure_ascii=False).replace('<','\\u003c')+'</script>')
    if insert:
        text = re.sub(r'</head>', '  ' + '\n  '.join(insert) + '\n</head>', text, count=1, flags=re.I)
    return text, len(insert)


def sync_typography_tokens():
    """Copia as escalas H1/H2 atuais da HOME sem editar a HOME."""
    styles = (OUT / 'styles.css').read_text(encoding='utf-8')
    sheet_path = OUT / 'shared/tipografia-home.css'
    sheet = sheet_path.read_text(encoding='utf-8')
    h1 = re.search(r'\.hero-v5-copy h1\s*\{[^}]*?font-size\s*:\s*([^;]+)', styles)
    h2 = re.search(r'\.section-head h2,\.intro-grid h2[^{}]*\{[^}]*?font-size\s*:\s*([^;]+)', styles)
    if h1 and h2:
        for key, value in [('ws-home-h1', h1.group(1)), ('ws-home-h2', h2.group(1))]:
            sheet, number = re.subn(r'(--' + re.escape(key) + r'\s*:\s*)[^;]+;', lambda m: m.group(1) + value.strip() + ';', sheet, count=1)
            if number != 1:
                raise ValueError('Variável tipográfica ausente: ' + key)
        sheet_path.write_text(sheet, encoding='utf-8')
        print('Escala de títulos sincronizada com o CSS da home: H1=' + h1.group(1) + ', H2=' + h2.group(1))
    else:
        print('Aviso: não foi possível ler escalas da home; mantendo CSS de referência existente.')


def main():
    if not (OUT / 'index.html').exists():
        raise SystemExit('Erro: _site/ ausente; execute scripts/build-blog.py primeiro.')
    sync_typography_tokens()
    pages = 0; attrs = 0; tags = 0
    for p in sorted(OUT.rglob('*.html')):
        rel = p.relative_to(OUT)
        if rel.parts[0] in {'wshub', 'widget', 'cursos'}:
            continue
        content = p.read_text(encoding='utf-8')
        if not ('<main' in content and '<header' in content and '<footer' in content):
            continue
        route = '/' + '/'.join(rel.parts[:-1]) + '/' if len(rel.parts)>1 else '/'
        if route != '/' and '/shared/tipografia-home.css' not in content:
            content = re.sub(r'</head>', '  <link rel="stylesheet" href="/shared/tipografia-home.css">\n</head>', content, count=1, flags=re.I)
        content, num_attrs = images_after_fold(content)
        content, num_tags = meta_tags(content, route)
        p.write_text(content, encoding='utf-8')
        pages += 1; attrs += num_attrs; tags += num_tags
    print(f'Publicação: {pages} páginas, {attrs} imagens ajustadas (sem trocar arquivos), {tags} metadados/itens estruturados inseridos.')

if __name__ == '__main__':
    main()
