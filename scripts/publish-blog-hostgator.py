#!/usr/bin/env python3
"""Publica no checkout Git apenas arquivos do blog gerados pelo build existente."""
from pathlib import Path
import json, shutil, subprocess, sys, re
ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'_site'
MANIFEST=ROOT/'scripts/blog-generated.json'
CATEGORIES=('autoridade-digital','experiencia-e-dados','fora-de-orbita','ia-na-pratica','manual-de-sobrevivencia','mergulho-profundo','pitacos-digitais','radar-de-novidades')
def slugs(path):
    if not path.exists():return set()
    values=json.loads(path.read_text(encoding='utf-8'))
    if not isinstance(values,list) or any(not isinstance(v,str) or not re.fullmatch(r'[a-z0-9]+(?:-[a-z0-9]+)*',v) for v in values):raise ValueError('Manifesto inválido')
    return set(values)
def copy(rel):
    source=OUT/rel; target=ROOT/rel
    target.parent.mkdir(parents=True,exist_ok=True)
    shutil.copyfile(source,target)
old=slugs(MANIFEST)
subprocess.run([sys.executable,str(ROOT/'scripts/build-blog.py')],check=True,cwd=ROOT)
current=slugs(OUT/'blog-generated.json')
for slug in sorted(current):copy(Path('blog')/slug/'index.html')
for slug in sorted(old-current):
    target=ROOT/'blog'/slug/'index.html'
    target.unlink(missing_ok=True)
    # Não remova diretórios ou arquivos adicionais.
for category in CATEGORIES:copy(Path(category)/'index.html')
copy(Path('blog/index.html'));copy(Path('sitemap.xml'))
for asset in sorted((OUT/'assets/posts-optimized').glob('*.webp')):copy(asset.relative_to(OUT))
shutil.copyfile(OUT/'blog-generated.json',MANIFEST)
print(f'Publicação local do blog: {len(current)} artigos. Demais áreas não alteradas.')
