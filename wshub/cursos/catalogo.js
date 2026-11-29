/* WS Hub · Catálogo automático, v1.9. Sem dados pessoais. */
(()=>{
'use strict';
const API='https://ws-hub-api.dell-soares.workers.dev';
const filters=Array.from(document.querySelectorAll('.filter'));
const grid=document.getElementById('course-grid');
const empty=document.getElementById('catalog-empty');
const status=document.getElementById('catalog-sync');
const known={
 'jovens':{image:'curriculo.webp',alt:'Jovem em ambiente de aprendizagem',categories:['carreira'],description:'Prepare-se para o mercado com um currículo atrativo e presença digital profissional.'},
 'ia-na-pratica':{image:'ia-na-pratica.webp',alt:'Jovem e robô da imagem original de IA na prática',categories:['tecnologia','carreira'],description:'Aprenda a utilizar inteligência artificial nos estudos e no trabalho.'},
 'voz-ativa':{image:'jornal-voz-ativa.webp',alt:'Pessoa navegando pelo Jornal Voz Ativa no computador',categories:['comunicacao','institucional'],description:'Comunicação, apuração e produção de conteúdo com foco na cidadania.',restricted:'/wshub/aluno/acesso-por-codigo/?ref=voz-ativa'},
 'naboa':{image:'naboa.webp',alt:'Pessoa navegando pelo NABOA no computador',categories:['comunicacao','institucional'],description:'Formação personalizada para participantes do projeto NABOA.',restricted:'/wshub/aluno/naboa/'},
 'autoridade-digital':{image:'autoridade.webp',alt:'Comunicação política e presença digital',categories:['comunicacao','carreira'],description:'Estratégias para fortalecer a presença digital e comunicar propostas.'},
 'do-prompt-ao-site':{image:'do-prompt-ao-site.webp',alt:'Pessoa usando tablet com a identidade de Do prompt ao site',categories:['tecnologia'],description:'Crie, publique e evolua um site com inteligência artificial.'}
};
const validSlug=/^[a-z0-9][a-z0-9_-]{0,79}$/;
let selected='todos';
function categories(course,meta){
 const cat=String(course.categoria||'').toLowerCase().trim();
 if(['tecnologia','comunicacao','carreira','institucional'].includes(cat))return [...new Set([cat,...(course.situacao==='restrita'?['institucional']:[])])];
 if(meta?.categories)return meta.categories;
 const content=(course.titulo+' '+course.descricao).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 let categories=[];
 if(/\b(ia|inteligencia artificial|informatica|tecnologia|programa|digital|site|dados|web|sistema|software)\b/.test(content))categories.push('tecnologia');
 if(/comunic|jornal|midia|podcast|politic|marketing|noticia|relacionamento/.test(content))categories.push('comunicacao');
 if(/carreira|emprego|curriculo|lideran|desenvolv|produtiv|trabalho|planejamento|resultado|gestao/.test(content))categories.push('carreira');
 if(course.situacao==='restrita')categories.push('institucional');
 return categories.length?[...new Set(categories)]:['carreira'];
}
function cover(course,meta){
 if(meta)return 'assets/'+meta.image;
 const raw=String(course.imagem||'').trim();
 if(raw){
  try{const url=new URL(raw,location.origin);if(url.origin===location.origin&&url.protocol==='https:')return url.href;}catch{}
 }
 return 'assets/capa-padrao.webp';
}
function el(tag,cls,content){const x=document.createElement(tag);if(cls)x.className=cls;if(content!==undefined)x.textContent=content;return x;}
function href(course,meta){
 if(course.situacao==='restrita')return meta?.restricted||'/wshub/aluno/acesso-por-codigo/?ref='+encodeURIComponent(course.slug);
 return '/wshub/aluno/?curso='+encodeURIComponent(course.slug);
}
function makeCard(course){
 if(!validSlug.test(String(course.slug||'')))return null;
 const meta=known[course.slug], title=String(course.titulo||'').trim().slice(0,180);
 if(!title)return null;
 const closed=course.situacao==='encerrada',restricted=course.situacao==='restrita';
 const article=el('article','course-card'+(restricted?' restricted':'')+(closed?' is-closed':''));
 article.dataset.slug=course.slug;article.dataset.categories=categories(course,meta).join(' ');
 const img=el('img');img.src=cover(course,meta);img.alt=meta?.alt||'Imagem ilustrativa da formação '+title;
 img.loading='lazy';img.decoding='async';img.width=780;img.height=442;
 const media=closed?el('div','course-image'):el('a','course-image');
 if(!closed){media.href=href(course,meta);media.setAttribute('aria-label',restricted?'Consultar acesso à formação '+title:'Fazer inscrição em '+title);}
 media.append(img);article.append(media);
 const info=el('div','course-info'),h=el('h2');
 if(closed)h.textContent=title;else{const a=el('a','',title);a.href=href(course,meta);h.append(a);}
 info.append(h);
 let desc=String(course.descricao||'').trim().slice(0,260)||meta?.description||'Formação prática do WS Hub.';
 info.append(el('p','',desc));
 if(closed){info.append(el('span','course-btn','Inscrições encerradas'));}
 else{const a=el('a','course-btn',restricted?'Acesso restrito':'Faça sua inscrição');a.href=href(course,meta);info.append(a);}
 if(course.aprovacao && !closed&&!restricted) info.append(el('p','course-note','Matrícula sujeita à aprovação'));
 article.append(info);
 return article;
}
function apply(){
 let shown=0;
 Array.from(grid.querySelectorAll('.course-card')).forEach(card=>{
  const tags=(card.dataset.categories||'').split(/\s+/);
  const display=selected==='todos'||tags.includes(selected);
  card.hidden=!display;if(display)shown++;
 });
 filters.forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.filter===selected)));
 empty.hidden=shown>0;
}
filters.forEach(btn=>btn.addEventListener('click',()=>{selected=btn.dataset.filter;apply();}));
apply(); // Conteúdo existente continua visível enquanto a API carrega.
async function update(){
 try{
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),9000);
  let response;
  try{response=await fetch(API+'/api/publico/catalogo-cursos',{headers:{'Accept':'application/json'},cache:'no-store',signal:controller.signal});}
  finally{clearTimeout(timer);}
  if(!response.ok)throw new Error('Não foi possível consultar a lista.');
  const data=await response.json();
  if(!data||data.ok!==true||!Array.isArray(data.formacoes))throw new Error('Resposta inválida.');
  const frag=document.createDocumentFragment();
  const seen=new Set();
  data.formacoes.forEach(course=>{if(!course||seen.has(course.slug))return;const card=makeCard(course);if(card){frag.append(card);seen.add(course.slug);}});
  grid.replaceChildren(frag);
  status.hidden=true;
  apply();
 }catch(error){
  status.hidden=false;
  status.textContent='Não foi possível atualizar o catálogo agora. Exibindo a lista de referência; confirme a disponibilidade ao entrar no Portal do aluno.';
  apply();
 }
}
update();
})();
