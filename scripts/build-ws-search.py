#!/usr/bin/env python3
"""Gera índice e injeta somente uma tag JS nas páginas públicas do build."""
from pathlib import Path
from urllib.parse import urlsplit, unquote
import xml.etree.ElementTree as ET
import json,re,sys
from bs4 import BeautifulSoup
ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'_site'
TAG='<script src="/shared/ws-search.js?v=1.0.0" defer data-ws-search></script>'
HOSTS={'wendellsoares.jor.br','www.wendellsoares.jor.br'}
PRIVATE={'admin','aluno','propostas','presenca','inscricao','certificado','convite','wsvip','lab','nr35beta','content','storage','teste','privado'}
def allowed(route):
    parts=route.strip('/').lower().split('/')
    return not any(p in PRIVATE for p in parts) and (parts[0]!='wshub' or len(parts)==1 or parts[1]=='cursos')
def main():
    if not (OUT/'sitemap.xml').is_file():raise SystemExit('Execute o build do site primeiro.')
    routes=set()
    for el in ET.parse(OUT/'sitemap.xml').iter():
        if el.tag.split('}')[-1]!='loc' or not el.text:continue
        u=urlsplit(el.text.strip()); p=unquote(u.path)
        if u.hostname in HOSTS and p.startswith('/') and not p.startswith('//') and '..' not in p.split('/') and not u.query and allowed(p):routes.add(p)
    # Catálogo público de cursos: apenas páginas com entrada própria.
    for f in (OUT/'wshub/cursos').glob('*/index.html'):
        p='/'+f.parent.relative_to(OUT).as_posix()+'/'
        if allowed(p):routes.add(p)
    records=[]
    for route in sorted(routes):
        p=OUT/route.lstrip('/')
        if p.is_dir():p=p/'index.html'
        if not p.is_file() or p.suffix.lower()!='.html' or not p.resolve().is_relative_to(OUT.resolve()):continue
        html=p.read_text(encoding='utf-8'); soup=BeautifulSoup(html,'html.parser')
        if any('noindex' in str(m.get('content','')).lower() for m in soup.find_all('meta') if str(m.get('name','')).lower() in ('robots','googlebot')):continue
        if soup.find('meta',attrs={'http-equiv':re.compile('^refresh$',re.I)}):continue
        if not soup.body:continue
        title=' '.join((soup.title.get_text(' ',strip=True) if soup.title else route).split())
        desc=soup.find('meta',attrs={'name':'description'}); desc=' '.join(str(desc.get('content','') if desc else '').split())
        content=soup.select_one('main, [role="main"]') or soup.body
        for t in content.select('script,style,noscript,template,nav,header,footer,form, [hidden], [aria-hidden="true"], #mobile-menu, [data-ws-search]'):t.decompose()
        body=' '.join(content.get_text(' ',strip=True).split())
        records.append(dict(url=route,title=title,description=desc,text=body[:120000]))
        if 'data-ws-search' not in html:
            new,n=re.subn(r'</body\s*>',lambda m:TAG+'\n'+m.group(0),html,count=1,flags=re.I)
            if n:p.write_text(new,encoding='utf-8')
    if not records:raise SystemExit('Nenhuma página pública encontrada para a pesquisa.')
    (OUT/'shared').mkdir(exist_ok=True)
    (OUT/'shared/ws-search-index.json').write_text(json.dumps(records,ensure_ascii=False,separators=(',',':')),encoding='utf-8')
    print(f'WS Busca v1.0.0: {len(records)} páginas públicas indexadas.')
if __name__=='__main__':main()
