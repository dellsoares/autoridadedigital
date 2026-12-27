(()=>{
'use strict';

const verbs=['encontrado','escolhido','recomendado'],audiences=['pessoas','algoritmos'];let vi=0,ai=0;function swap(id,val){const e=document.getElementById(id);e.classList.add('out');setTimeout(()=>{e.textContent=val;e.classList.remove('out')},430)}setInterval(()=>{vi=(vi+1)%3;swap('verb',verbs[vi]);setTimeout(()=>{ai=1-ai;swap('aud',audiences[ai])},1500)},3400);
const words=['Performance','Conversão','Autoridade'];let wi=0,angle=0;const cube=document.getElementById('cube'),typed=document.getElementById('typed');function typeWord(w){let n=0;typed.textContent='';const t=setInterval(()=>{typed.textContent=w.slice(0,++n);if(n>=w.length)clearInterval(t)},85)}setInterval(()=>{const t=setInterval(()=>{typed.textContent=typed.textContent.slice(0,-1);if(!typed.textContent){clearInterval(t);wi=(wi+1)%3;angle-=90;cube.style.transform=`rotateX(${angle}deg)`;setTimeout(()=>typeWord(words[wi]),600)}},42)},3600);

const groups=[{id:'todos',label:'Todos'},{id:'presenca',label:'Presença digital',icon:'▣'},{id:'conteudo',label:'Conteúdo',icon:'▤'},{id:'identidade',label:'Identidade',icon:'◉'},{id:'visibilidade',label:'Busca e IA',icon:'⌕'},{id:'reputacao',label:'Reputação',icon:'◇'},{id:'interacao',label:'Interatividade',icon:'✧'},];const services=[{id:'sites',group:'presenca',name:'Criação de sites',short:'Sites claros, bonitos e fáceis de usar no celular, feitos para apresentar seu negócio.',full:'Planejamento e desenvolvimento de sites que organizam sua história, serviços e diferenciais. O objetivo é unir visual profissional, boa navegação e conteúdo acessível.',items:['Estrutura e organização das páginas','Design adaptado a celulares','Textos claros e chamadas para contato','Ajustes básicos de velocidade e busca']},{id:'landing',group:'presenca',name:'Landing pages',short:'Páginas focadas em uma oferta ou campanha, com um próximo passo bem definido.',full:'Criação de páginas específicas para captar contatos, apresentar um serviço, vender uma oferta ou apoiar um lançamento, sem distrair o visitante.',items:['Mensagem principal e apresentação da oferta','Organização de benefícios e dúvidas','Botões e formulários de ação','Versões adaptadas para celular']},{id:'google-perfil',group:'presenca',name:'Perfil da Empresa no Google',short:'Organização da ficha do negócio para melhorar sua apresentação no Google e no Maps.',full:'Revisão das informações públicas da empresa para facilitar que clientes entendam onde você está, o que oferece e como entrar em contato.',items:['Revisão de categorias e descrição','Horários, endereço e canais de contato','Orientações para fotos e publicações','Análise de informações inconsistentes'],note:'Os recursos disponíveis variam conforme a elegibilidade e as regras do Google.'},{id:'linkedin',group:'presenca',name:'Presença no LinkedIn',short:'Perfil e publicações com mais clareza para apresentar sua experiência e sua visão.',full:'Estruturo a comunicação profissional no LinkedIn para dar contexto ao seu trabalho, organizar sua trajetória e compartilhar ideias com consistência.',items:['Revisão da apresentação e do resumo','Organização de experiência e competências reais','Pautas e textos para publicações','Linguagem alinhada ao público profissional']},{id:'ecommerce',group:'conteudo',name:'Textos que ajudam a vender',short:'Descrições e argumentos para lojas virtuais que explicam valor, benefício e diferenciais.',full:'Produzo textos persuasivos para páginas de produto, categorias e vitrines de e-commerce, sem fórmulas vazias ou promessas exageradas.',items:['Benefícios claros em linguagem do cliente','Descrição de produto e dúvidas frequentes','Títulos e microtextos de botões','Consistência de tom entre as páginas']},{id:'release',group:'conteudo',name:'Releases para imprensa',short:'Apresentações jornalísticas para comunicar novidades com contexto e relevância.',full:'Desenvolvo textos voltados à imprensa e a publicações institucionais, com uma história bem organizada, informações verificáveis e um motivo claro para a notícia.',items:['Definição do gancho de notícia','Título, subtítulo e texto-base','Informações e fontes de apoio','Adaptação para diferentes públicos'],note:'A criação de um release não garante publicação por veículos de imprensa.'},{id:'blog',group:'conteudo',name:'Atualização de conteúdos de blog',short:'Textos antigos ganham clareza, organização e informação atualizada.',full:'Reviso conteúdos já publicados para corrigir lacunas, facilitar a leitura e deixar as respostas mais úteis para pessoas e mecanismos de busca.',items:['Identificação de páginas desatualizadas','Melhoria de títulos e subtítulos','Revisão de conteúdo e referências','Links internos e perguntas relevantes']},{id:'social',group:'conteudo',name:'Conteúdo para redes sociais',short:'Pautas, legendas e formatos que mantêm sua marca presente sem repetir o óbvio.',full:'Planejo e escrevo conteúdo para redes sociais de acordo com o público, a proposta da marca e o contexto de cada canal.',items:['Pautas e calendário editorial','Roteiros e legendas','Sequências educativas e de apresentação','Coerência entre visual, texto e posicionamento']},{id:'artigos',group:'conteudo',name:'Artigos para construir autoridade',short:'Textos autorais que apresentam conhecimento, ponto de vista e experiência real.',full:'Estruturo artigos para seu site ou para publicações externas, com temas que reforcem sua atuação e sejam úteis para quem pesquisa a área.',items:['Seleção de temas com relevância','Pesquisa, estrutura e redação','Fontes e referências verificáveis','Adaptação editorial ao canal de publicação'],note:'Publicação externa e destaque editorial dependem da aprovação dos veículos e sites.'},{id:'rebrand',group:'identidade',name:'Renovação de marca (rebranding)',short:'Uma atualização de identidade e mensagem para representar melhor o negócio de hoje.',full:'Reorganizo a apresentação visual e verbal da marca, conectando aparência, personalidade e posicionamento estratégico.',items:['Diagnóstico da percepção atual','Direção visual e tom de voz','Revisão de mensagens centrais','Aplicações nos canais digitais']},{id:'motion',group:'identidade',name:'Animações e motions',short:'Movimento para explicar ideias, apresentar produtos e dar ritmo à comunicação.',full:'Crio peças animadas para dar clareza a mensagens, tornar apresentações mais interessantes e produzir recursos visuais para campanhas e sites.',items:['Conceito e roteiro visual','Animação de textos e elementos gráficos','Peças para site e redes sociais','Adaptação aos formatos combinados']},{id:'auditoria',group:'visibilidade',name:'Diagnóstico de rastreabilidade do site',short:'Verifico se as páginas importantes estão acessíveis aos mecanismos de busca.',full:'Analiso como as páginas são encontradas, percorridas e interpretadas por ferramentas de busca, procurando obstáculos técnicos e de conteúdo.',items:['Verificação de indexação e caminhos de navegação','Robots, links e informações técnicas relevantes','Páginas duplicadas ou inacessíveis','Lista priorizada de melhorias']},{id:'imagens',group:'visibilidade',name:'Otimização de imagens',short:'Imagens mais leves, bem identificadas e úteis sem sacrificar a experiência visual.',full:'Ajusto tamanhos, formatos e informações descritivas das imagens para melhorar carregamento, acessibilidade e contexto das páginas.',items:['Compressão e formatos adequados','Textos alternativos quando úteis','Nomes e contexto das imagens','Ajustes para diferentes telas']},{id:'faq-ia',group:'visibilidade',name:'Perguntas e respostas para buscas e IA',short:'Organizo respostas objetivas às dúvidas que as pessoas realmente fazem.',full:'Crio seções de perguntas frequentes com linguagem natural e informação útil, facilitando a leitura e a compreensão do conteúdo.',items:['Levantamento de dúvidas do público','Respostas claras e fundamentadas','Estrutura de leitura organizada','Integração ao conteúdo do site'],note:'Nenhum FAQ garante que sistemas de IA citem uma marca ou usem um trecho como resposta.'},{id:'leitura-ia',group:'visibilidade',name:'Site mais claro para pessoas e IAs',short:'Organizo textos e páginas para que assunto, autoria e serviços sejam fáceis de compreender.',full:'Reviso títulos, páginas institucionais, links e estrutura do conteúdo para tornar as informações acessíveis, consistentes e contextualizadas.',items:['Conteúdo principal visível em texto','Estrutura de títulos e navegação','Autoria e informações institucionais claras','Coerência entre informações visíveis e técnicas'],note:'Não existe configuração especial que garanta presença nas respostas de IA. As boas práticas de busca e qualidade continuam essenciais.'},{id:'wikidata',group:'visibilidade',name:'Organização de dados na Wikidata',short:'Avalio informações públicas que podem ser representadas em bases de conhecimento.',full:'Analiso a presença e a consistência de informações públicas sobre entidades na Wikidata, respeitando critérios de elegibilidade, fontes e regras comunitárias.',items:['Levantamento de fontes públicas verificáveis','Análise de elegibilidade e eventuais duplicidades','Correção ou estruturação cabível de dados','Revisão de consistência entre referências'],note:'Criação, alteração e permanência de registros dependem das políticas e da comunidade da Wikidata.'},{id:'judiciais',group:'reputacao',name:'Exposição em sites de processos judiciais',short:'Análise responsável de como seu nome aparece em plataformas como Escavador e Jusbrasil.',full:'Avalio referências públicas a processos e ajudo a organizar pedidos de revisão, ocultação ou anonimização quando houver fundamentos e canais cabíveis.',items:['Mapeamento de URLs e referências públicas','Análise inicial de possibilidades de solicitação','Organização de documentos e informações necessárias','Orientação sobre canais adequados'],note:'Registros judiciais podem ter caráter público. Não há promessa de anonimização; casos jurídicos podem exigir aconselhamento de advogado.'},{id:'desindex',group:'reputacao',name:'Resultados antigos no Google',short:'Avalio páginas inativas ou desatualizadas que continuam aparecendo nas buscas.',full:'Identifico se o resultado antigo ainda tem uma página ativa por trás, quem controla o conteúdo e quais procedimentos de atualização ou remoção são aplicáveis.',items:['Diagnóstico das páginas e resultados encontrados','Verificação de conteúdo removido ou alterado','Orientação sobre solicitações adequadas','Acompanhamento do status disponível'],note:'Retirada de resultados depende das condições do conteúdo, das ferramentas usadas e das decisões das plataformas. Bloqueios podem ser temporários.'},{id:'politica',group:'reputacao',name:'Posicionamento digital público e político',short:'Comunicação clara e consistente para atuação pública, institucional e política.',full:'Apoio na organização de presença pública e comunicação institucional com foco em clareza, transparência e coerência entre canais, preservando informações verificáveis.',items:['Diagnóstico de identidade pública e mensagens','Site institucional e apresentação de propostas','Clareza de linguagem e organização de canais','Cuidados com fontes, responsabilidade e transparência'],note:'Escopo sujeito à legislação eleitoral aplicável. Não inclui desinformação, perfis falsos ou uso indevido de dados pessoais.'},{id:'quizzes',group:'interacao',name:'Quizzes e ferramentas interativas',short:'Recursos para que o visitante participe, descubra e avance no seu site.',full:'Desenvolvo quizzes, calculadoras simples, seletoras de serviços e outros widgets que tornam a navegação mais útil e memorável.',items:['Ideia e fluxo de interação','Interface acessível em celular','Perguntas, respostas e resultados','Integração visual com o site'],note:'Coleta ou armazenamento de dados de usuários exige aviso de privacidade e configuração adequada.'}];

const slots=[[50,18],[18,36],[82,36],[18,73],[50,84],[82,73]];
const mobileSlots=[[50,14],[19,35],[81,35],[19,70],[50,85],[81,70]];
const categories=groups.filter(g=>g.id!=='todos');
const universe=document.querySelector('.universe'),readout=document.querySelector('#readout'),list=document.querySelector('#solutionItems'),title=document.querySelector('#solutionTitle'),territory=document.querySelector('#territory'),guideBlock=document.querySelector('#guide2');
let active=-1;
function make(tag,text,cls){const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e}
const buttons=categories.map((g,i)=>{
  const b=make('button','', 'world');
  b.setAttribute('aria-pressed','false');
  b.setAttribute('aria-label',g.label);
  const im=make('span','', 'globe'); im.setAttribute('aria-hidden','true');
  const tx=make('i'); tx.style.backgroundImage='url(assets/tex-'+i+'.webp)'; tx.style.animationDuration=[26,38,32,44,29,35][i]+'s';
  im.append(tx);
  const label=make('span','', 'name'); label.append(make('span',g.label,'ring-text'));
  const selectedOrbit=make('span','', 'selected-orbit');
  const selectedRotor=make('span','', 'selected-orbit-rotor');
  selectedRotor.append(make('i'));
  b.append(im,selectedOrbit,selectedRotor,label);
  b.onclick=()=>choose(i);
  document.querySelector('#planets2').append(b);
  return b;
});
function position(i=-1){buttons.forEach((b,j)=>{const k=i<0?j:(j-i+6)%6;const [x,y]=slots[k],[mx,my]=mobileSlots[k];b.style.setProperty('--x',x+'%');b.style.setProperty('--y',y+'%');b.style.setProperty('--mx',mx+'%');b.style.setProperty('--my',my+'%');b.classList.toggle('chosen',i===j);b.classList.remove('dimmed');b.setAttribute('aria-pressed',String(i===j))})}
position();
function openPanel(){readout.hidden=false;document.querySelector('.space-v2').classList.add('reading');document.querySelector('.cinematic').classList.add('exploring')}
function choose(i){active=i;position(i);openPanel();guideBlock.classList.add('departed');guideBlock.inert=true;trackGeometry();territory.textContent='ÁREA DE ATUAÇÃO';title.textContent=categories[i].label;list.replaceChildren();services.filter(s=>s.group===categories[i].id).forEach((s,j)=>{const b=make('button','', 'solution-link');b.append(make('em',String(j+1).padStart(2,'0')),make('span',s.name));b.onclick=()=>detail(s,i);list.append(b)});if(innerWidth<850)readout.scrollIntoView({behavior:'smooth',block:'nearest'})}
function detail(s,i){title.textContent=s.name;list.replaceChildren(make('p',s.short),make('p',s.full));const ul=make('ul');(s.items||[]).forEach(x=>ul.append(make('li',x)));list.append(ul);if(s.note)list.append(make('p',s.note));const b=make('button','Voltar às soluções','solution-link');b.onclick=()=>choose(i);list.append(b)}
function closePanel(){if(readout.hidden)return;readout.hidden=true;document.querySelector('.space-v2').classList.remove('reading');document.querySelector('.cinematic').classList.remove('exploring');guideBlock.classList.remove('departed');guideBlock.inert=false;position();active=-1;trackGeometry()}
document.querySelector('#dismiss').onclick=closePanel;document.addEventListener('keydown',e=>{if(e.key==='Escape')closePanel()});
const menuToggle=document.querySelector('.menu-toggle'),headerNav=document.querySelector('.ws-approved-header .nav');
menuToggle.onclick=function(){const a=headerNav.classList.toggle('show');this.setAttribute('aria-expanded',String(a))};
headerNav.querySelectorAll('.nav-dropdown > a').forEach(a=>a.addEventListener('click',e=>{if(innerWidth<=1000){const isCases=a.getAttribute('href')==='https://wendellsoares.jor.br/cases';if(isCases){if(e.target.closest('.plus')){e.preventDefault();const willOpen=!a.parentElement.classList.contains('open');headerNav.querySelectorAll('.item.open').forEach(x=>x.classList.remove('open'));if(willOpen){a.parentElement.classList.add('open');a.setAttribute('aria-expanded','true')}else{a.setAttribute('aria-expanded','false')}}return}if(!a.parentElement.classList.contains('open')){e.preventDefault();headerNav.querySelectorAll('.item.open').forEach(x=>x.classList.remove('open'));a.parentElement.classList.add('open')}}}));
headerNav.querySelectorAll('[data-planet]').forEach(a=>a.addEventListener('click',()=>choose(Number(a.dataset.planet))));
headerNav.querySelectorAll('a').forEach(a=>a.addEventListener('click',e=>{if(!e.defaultPrevented){headerNav.classList.remove('show');menuToggle.setAttribute('aria-expanded','false')}}));
window.addEventListener('keydown',e=>{if(e.key==='Escape'){headerNav.classList.remove('show');headerNav.querySelectorAll('.open').forEach(x=>x.classList.remove('open'));menuToggle.setAttribute('aria-expanded','false');if(headerNav.contains(document.activeElement))document.activeElement.blur()}});
const comet=document.querySelector('.comet'),metricNodes=[...comet.querySelectorAll('.metrics details')],metricVals=[50,185,150];
const reduced=matchMedia('(prefers-reduced-motion: reduce)'),cine=document.querySelector('.cinematic'),guide=document.querySelector('#guide2'),NS='http://www.w3.org/2000/svg';
const svg=document.createElementNS(NS,'svg');svg.setAttribute('class','gold-route');svg.setAttribute('aria-hidden','true');
const defs=document.createElementNS(NS,'defs');
const occlusionMask=document.createElementNS(NS,'mask');
occlusionMask.setAttribute('id','ws-planet-occlusion-mask');
occlusionMask.setAttribute('maskUnits','userSpaceOnUse');
occlusionMask.setAttribute('maskContentUnits','userSpaceOnUse');
occlusionMask.setAttribute('mask-type','luminance');
const maskBase=document.createElementNS(NS,'rect');
maskBase.setAttribute('x','0');maskBase.setAttribute('y','0');maskBase.setAttribute('fill','#fff');
occlusionMask.append(maskBase);
const planetOcclusionCircles=buttons.map(()=>{
 const circle=document.createElementNS(NS,'circle');
 circle.setAttribute('fill','#000');
 occlusionMask.append(circle);
 return circle;
});
defs.append(occlusionMask);
const maskedRoute=document.createElementNS(NS,'g');
maskedRoute.setAttribute('mask','url(#ws-planet-occlusion-mask)');
svg.append(defs,maskedRoute);
function svgEl(tag,cls){const e=document.createElementNS(NS,tag);e.setAttribute('class',cls);maskedRoute.append(e);return e}
const divider=svgEl('path','divider'),link=svgEl('path','link'),head=svgEl('circle','head');
head.setAttribute('r','3.4');cine.append(svg);

const orbitSvg=document.querySelector('.orbit-lines');
const outerOrbit=orbitSvg.querySelector('ellipse:first-child');
const orbitLight=document.createElementNS(NS,'circle');
orbitLight.setAttribute('class','orbit-light');
orbitLight.setAttribute('r','3.4');
orbitLight.style.opacity='0';
orbitSvg.append(orbitLight);

let orbitLength=0,orbitEntry=0,drawn=0,linked=0,started=false,finished=false,trackUntil=0,orbitStart=0;

function orbitLocalPoint(progress){
 const q=outerOrbit.getPointAtLength(orbitLength*progress);
 const p=orbitSvg.createSVGPoint();p.x=q.x;p.y=q.y;
 const screen=p.matrixTransform(outerOrbit.getScreenCTM());
 const local=screen.matrixTransform(orbitSvg.getScreenCTM().inverse());
 return {x:local.x,y:local.y,screenX:screen.x,screenY:screen.y};
}
function orbitPoint(progress){
 const point=orbitLocalPoint(progress),rect=cine.getBoundingClientRect();
 return {x:point.screenX-rect.left,y:point.screenY-rect.top};
}
function findOrbitEntry(){
 orbitLength=outerOrbit.getTotalLength();
 let maxX=-Infinity,best=0;
 for(let i=0;i<=720;i++){
  const progress=i/720,point=orbitPoint(progress);
  if(point.x>maxX){maxX=point.x;best=progress}
 }
 orbitEntry=best;
}
function geometry(){
 const W=cine.clientWidth,H=cine.clientHeight,mob=innerWidth<=850;
 const y=document.querySelector('.hero').offsetHeight,m=mob?7:24,x=W-m,r=mob?6:18;
 const entry=orbitPoint(orbitEntry);
 const bend=Math.min(r,Math.max(1,(entry.y-y)/2),Math.max(1,(x-entry.x)/2));
 svg.setAttribute('viewBox','0 0 '+W+' '+H);
 divider.setAttribute('d',`M${m} 0 V${y-r} Q${m} ${y} ${m+r} ${y} H${x-bend}`);
 link.setAttribute('d',`M${x-bend} ${y} Q${x} ${y} ${x} ${y+bend} V${entry.y-bend} Q${x} ${entry.y} ${x-bend} ${entry.y} H${entry.x}`);
 updatePlanetOcclusionMask();
 paint();
}
function updatePlanetOcclusionMask(){
 const W=cine.clientWidth,H=cine.clientHeight,rect=cine.getBoundingClientRect();
 occlusionMask.setAttribute('x','0');
 occlusionMask.setAttribute('y','0');
 occlusionMask.setAttribute('width',W);
 occlusionMask.setAttribute('height',H);
 maskBase.setAttribute('width',W);
 maskBase.setAttribute('height',H);
 buttons.forEach((button,i)=>{
  const globe=button.querySelector('.globe');
  const bounds=globe.getBoundingClientRect();
  const circle=planetOcclusionCircles[i];
  circle.setAttribute('cx',bounds.left+bounds.width/2-rect.left);
  circle.setAttribute('cy',bounds.top+bounds.height/2-rect.top);
  circle.setAttribute('r',Math.max(bounds.width,bounds.height)/2+3);
 });
}
function paint(){
 [[divider,drawn],[link,linked]].forEach(([el,v])=>{
  const L=el.getTotalLength();
  el.style.strokeDasharray=L+' '+L;
  el.style.strokeDashoffset=L*(1-v);
  el.style.opacity=v>0?'1':'0';
 });
}
function dotOnPath(el,v){
 const q=el.getPointAtLength(el.getTotalLength()*v);
 head.setAttribute('cx',q.x);head.setAttribute('cy',q.y);
}
function dotOnOrbit(progress){
 const point=orbitLocalPoint(progress);
 orbitLight.setAttribute('cx',point.x);
 orbitLight.setAttribute('cy',point.y);
}
function trackGeometry(){trackUntil=performance.now()+1600;findOrbitEntry();geometry()}
function reveal(i){
 const n=metricNodes[i];if(n.classList.contains('revealed'))return;
 n.classList.add('revealed');const b=n.querySelector('b'),t=performance.now();
 (function frame(now){
  const p=Math.max(0,Math.min(1,(now-t)/1100));
  b.textContent=Math.round(metricVals[i]*(1-Math.pow(1-p,3)))+' milhões';
  if(p<1&&!reduced.matches)requestAnimationFrame(frame);else b.textContent=metricVals[i]+' milhões';
 })(t);
}
function finish(){
 if(finished)return;finished=true;started=true;drawn=linked=1;
 metricNodes.forEach((n,i)=>reveal(i));guide.classList.remove('pending');
 head.style.opacity='0';
 orbitLight.style.opacity='1';
 orbitStart=performance.now();findOrbitEntry();geometry();dotOnOrbit(orbitEntry);
 if(!reduced.matches)requestAnimationFrame(orbitFrame);
}
function orbitFrame(now){
 if(now<trackUntil){findOrbitEntry();geometry()}
 if(!document.hidden){
  const progress=(orbitEntry+((now-orbitStart)%24000)/24000)%1;
  dotOnOrbit(progress);
 }
 requestAnimationFrame(orbitFrame);
}
function run(){
 if(started)return;started=true;
 const t=performance.now(),A=3600,B=1700;
 head.style.opacity='1';orbitLight.style.opacity='0';
 (function frame(now){
  if(finished)return;
  const e=Math.max(0,now-t);
  drawn=Math.min(1,e/A);linked=Math.max(0,Math.min(1,(e-A)/B));
  [1/3,2/3,.98].forEach((m,i)=>{if(drawn>=m)reveal(i)});
  if(now<trackUntil){findOrbitEntry();geometry()}
  if(e<A)dotOnPath(divider,drawn);else dotOnPath(link,linked);
  paint();
  if(linked<1)requestAnimationFrame(frame);else finish();
 })(t);
}
comet.classList.add('waiting');metricNodes.forEach(n=>n.querySelector('b').textContent='0 milhões');
const routeResize=new ResizeObserver(()=>{findOrbitEntry();geometry()});
[cine,universe,orbitSvg,document.querySelector('.hero .portrait'),...buttons].forEach(e=>{if(e)routeResize.observe(e)});
addEventListener('load',()=>{findOrbitEntry();geometry()});
findOrbitEntry();geometry();
if(reduced.matches)finish();
else{
 new IntersectionObserver(es=>{if(es[0].isIntersecting)setTimeout(run,500)},{threshold:.3}).observe(comet);
 new IntersectionObserver(es=>{if(!es[0].isIntersecting&&es[0].boundingClientRect.top<0)finish()}).observe(comet);
}
const transition=document.querySelector('#orbitDivider');
if(reduced.matches)transition.classList.add('arrived');
else{
 const watcher=new IntersectionObserver(entries=>{
  if(entries.some(e=>e.isIntersecting)){transition.classList.add('arrived');watcher.disconnect()}
 },{threshold:.2});
 watcher.observe(transition);
}
function fitHeroVideo(){
 document.querySelector('.cinematic').style.setProperty('--hero-video-height',(document.querySelector('.hero').offsetHeight+comet.offsetHeight)+'px');
}
new ResizeObserver(fitHeroVideo).observe(document.querySelector('.hero'));
new ResizeObserver(fitHeroVideo).observe(comet);fitHeroVideo();

})();
