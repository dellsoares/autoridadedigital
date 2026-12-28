#!/usr/bin/env python3
"""Insere metadados de compartilhamento somente na saída _site, após build-blog."""
import html, json, re, sys
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin, urlsplit, unquote

ROOT=Path(__file__).resolve().parent.parent
CONFIG=json.loads((ROOT/'scripts/open-graph.json').read_text(encoding='utf-8'))
DOMAIN=CONFIG['domain'].rstrip('/')
OUT=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else ROOT/'_site'
HEAD=re.compile(r'(<head\b[^>]*>)(.*?)(</head\s*>)',re.I|re.S)
MANAGED={'og:title','og:description','og:image','og:image:url','og:image:secure_url','og:image:width','og:image:height','og:image:type','og:image:alt','og:url','og:site_name','og:locale','og:type','twitter:card','twitter:title','twitter:description','twitter:image','twitter:image:alt','twitter:image:src','twitter:url'}
class HeadParser(HTMLParser):
    def __init__(self,source):
        super().__init__(convert_charrefs=True); self.source=source; self.lines=source.splitlines(keepends=True); self.offsets=[0]; self.meta={}; self.spans=[]; self.canonical=''; self.title=''; self.in_title=False; self.refresh=False
        for line in self.lines: self.offsets.append(self.offsets[-1]+len(line))
        self.feed(source); self.close()
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if tag=='title': self.in_title=True
        if tag=='link' and 'canonical' in (a.get('rel') or '').lower().split(): self.canonical=a.get('href') or ''
        if tag!='meta': return
        if (a.get('http-equiv') or '').lower()=='refresh': self.refresh=True
        key=(a.get('property') or a.get('name') or '').lower()
        if not key: return
        self.meta.setdefault(key,a.get('content') or '')
        if key in MANAGED:
            row,col=self.getpos(); start=self.offsets[row-1]+col; self.spans.append((start,start+len(self.get_starttag_text())))
    def handle_startendtag(self,tag,attrs): self.handle_starttag(tag,attrs)
    def handle_endtag(self,tag):
        if tag=='title': self.in_title=False
    def handle_data(self,data):
        if self.in_title: self.title+=data

def route(p):
    s=p.relative_to(OUT).as_posix()
    if s=='index.html': return '/'
    return '/'+(s[:-10] if s.endswith('/index.html') else s)
def local_image_ok(url):
    u=urlsplit(url)
    if u.scheme not in ('https','http') or not u.netloc: return False
    if u.netloc!=urlsplit(DOMAIN).netloc: return True
    try:
        p=(OUT/unquote(u.path).lstrip('/')).resolve(); p.relative_to(OUT)
        return p.is_file()
    except ValueError: return False

def matches(path,prefixes): return any(path.startswith(p) for p in prefixes)
def tag(key,value):
    return f'<meta {"name" if key.startswith("twitter:") else "property"}="{key}" content="{html.escape(str(value),quote=True)}">'
def update(p):
    path=route(p)
    if path in CONFIG['exclude_paths'] or matches(path,CONFIG['exclude_prefixes']): return 'excluded'
    source=p.read_bytes().decode('utf-8'); m=HEAD.search(source)
    if not m: return 'no-head'
    parser=HeadParser(m.group(2)); old=parser.meta
    if parser.refresh: return 'redirect'
    if 'noindex' in (old.get('robots','')+' '+old.get('googlebot','')).lower() and not matches(path,CONFIG['allow_noindex_prefixes']): return 'noindex'
    family=next((v for k,v in sorted(CONFIG['prefixes'].items(),key=lambda x:-len(x[0])) if path.startswith(k)),'institucional')
    title,description=CONFIG['pages'].get(path,[old.get('og:title') or parser.title.strip() or 'Wendell Soares',old.get('og:description') or old.get('description') or 'Estratégia digital, conteúdo e inteligência artificial.'])
    canonical=urljoin(DOMAIN+path,parser.canonical or path).split('#',1)[0]
    image_path=CONFIG['image_dir']+family+'.jpg'; image=DOMAIN+image_path
    alt=CONFIG['families'][family][0]; own=False
    # Exceção explícita para qualquer página; artigos mantêm a capa existente.
    candidate=old.get('ws:og-image') or (old.get('og:image') if old.get('og:type','').lower()=='article' else '')
    if candidate:
        custom=urljoin(DOMAIN+path,candidate)
        if local_image_ok(custom):
            image=custom; own=True; alt=old.get('ws:og-image-alt') or old.get('og:image:alt') or title
        else: print(f'AVISO: imagem própria inválida em {path}; usando família {family}')
    values={'og:type':old.get('og:type') or 'website','og:locale':old.get('og:locale') or 'pt_BR','og:site_name':old.get('og:site_name') or ('WS Hub' if family=='wshub' else 'Wendell Soares'),'og:title':title,'og:description':description,'og:url':canonical,'og:image':image,'og:image:alt':alt,'twitter:card':'summary_large_image','twitter:title':title,'twitter:description':description,'twitter:image':image,'twitter:image:alt':alt}
    if not own: values.update({'og:image:width':'800','og:image:height':'420','og:image:type':'image/jpeg'})
    head=m.group(2)
    for a,b in reversed(parser.spans): head=head[:a]+head[b:]
    head=re.sub(r'\n[ \t]*<!-- WS OPEN GRAPH -->[ \t]*','',head)
    head=head.rstrip()+'\n  <!-- WS OPEN GRAPH -->\n  '+'\n  '.join(tag(k,v) for k,v in values.items())+'\n'
    result=source[:m.start(2)]+head+source[m.end(2):]
    if result!=source: p.write_bytes(result.encode('utf-8'))
    return 'updated'

def configure_student_shortcut():
    """Configura apenas o atalho do Portal do aluno na saída publicada."""
    portal=OUT/'wshub/aluno/index.html'
    manifest=OUT/'wshub/aluno/manifest.webmanifest'
    if not portal.is_file() and not manifest.is_file():
        print('Atalho do Portal do aluno não alterado: WS Hub não está incluído neste pacote; conteúdo independente preservado fora do build principal.')
        return
    if not portal.is_file() or not manifest.is_file():
        raise SystemExit('Pacote parcial do Portal do aluno: HTML e manifesto precisam estar presentes juntos.')
    for icon in ('icon-192.png','icon-512.png'):
        if not (OUT/'wshub'/icon).is_file():
            raise SystemExit(f'Ícone oficial do WS Hub ausente: {icon}')
    source=portal.read_bytes().decode('utf-8')
    match=HEAD.search(source)
    if not match: raise SystemExit('Head do Portal do aluno não encontrado.')
    head=match.group(2)
    # Remover apenas tags de ícones/manifesto do portal, caso existam, evitando duplicatas.
    class ShortcutParser(HTMLParser):
        def __init__(self, content):
            super().__init__(convert_charrefs=True); self.spans=[]; self.offsets=[0]
            for line in content.splitlines(keepends=True): self.offsets.append(self.offsets[-1]+len(line))
            self.feed(content); self.close()
        def handle_starttag(self, name, attrs):
            a=dict(attrs); rel=(a.get('rel') or '').lower().split()
            if name=='link' and any(x in rel for x in ('manifest','icon','apple-touch-icon','apple-touch-icon-precomposed')):
                row,col=self.getpos(); start=self.offsets[row-1]+col
                self.spans.append((start,start+len(self.get_starttag_text())))
        def handle_startendtag(self, name, attrs): self.handle_starttag(name,attrs)
    for a,b in reversed(ShortcutParser(head).spans): head=head[:a]+head[b:]
    head=re.sub(r'\n[ \t]*<!-- WS HUB STUDENT SHORTCUT -->[ \t]*','',head)
    head=head.rstrip()+'\n  <!-- WS HUB STUDENT SHORTCUT -->\n  <link rel="manifest" href="/wshub/aluno/manifest.webmanifest">\n  <link rel="icon" type="image/png" sizes="192x192" href="/wshub/icon-192.png">\n  <link rel="apple-touch-icon" href="/wshub/icon-192.png">\n'
    result=source[:match.start(2)]+head+source[match.end(2):]
    if result!=source: portal.write_bytes(result.encode('utf-8'))
    print('Atalho do Portal do aluno configurado.')

def main():
    if not OUT.is_dir(): raise SystemExit(f'Saída inexistente: {OUT}. Execute build-blog.py antes.')
    for family in CONFIG['families']:
        f=OUT/CONFIG['image_dir'].strip('/')/(family+'.jpg')
        if not f.is_file() or f.stat().st_size>100000: raise SystemExit(f'Imagem ausente ou acima de 100 KB: {f}')
    counts={}
    for p in sorted(OUT.rglob('*.html')):
        status=update(p); counts[status]=counts.get(status,0)+1
    print('Open Graph:',json.dumps(counts,ensure_ascii=False))
    configure_student_shortcut()
if __name__=='__main__': main()
