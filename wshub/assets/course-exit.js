/* WS Hub · navegação padronizada dos cursos · v1.0.0 */
(()=>{'use strict';
 const path=location.pathname.replace(/\/+$/,'');
 if(!path.startsWith('/wshub/aluno/')||path==='/wshub/aluno')return;
 const portal='/wshub/aluno/';
 const base=path.split('/').slice(0,4).join('/')+'/';
 let pendingAction=null;
 const style=document.createElement('style');
 style.textContent=`#ws-course-exit-dialog{width:min(460px,calc(100vw - 28px));padding:0;border:1px solid #bd9550;border-radius:9px;background:#071b32;color:#f7f9fc;box-shadow:0 24px 80px #000b}#ws-course-exit-dialog::backdrop{background:#020916d9;backdrop-filter:blur(4px)}#ws-course-exit-dialog .wsce-inner{padding:26px}#ws-course-exit-dialog .wsce-kicker{font-size:10px;font-weight:800;letter-spacing:.12em;color:#e7bd69;text-transform:uppercase}#ws-course-exit-dialog h2{margin:10px 0;font-size:23px;line-height:1.2;color:#fff}#ws-course-exit-dialog p{margin:0;color:#c8d6e5;font-size:14px;line-height:1.6}#ws-course-exit-dialog .wsce-actions{display:flex;justify-content:flex-end;gap:9px;flex-wrap:wrap;margin-top:22px}#ws-course-exit-dialog button{min-height:40px;padding:9px 13px;border:1px solid #526d88;border-radius:7px;background:#132f4d;color:#fff;font:700 12px/1.2 system-ui,sans-serif;cursor:pointer}#ws-course-exit-dialog button.primary{border-color:#e8bb61;background:#e8bb61;color:#07182b}#ws-course-exit-dialog button:focus-visible{outline:2px solid #fff;outline-offset:3px}.ws-master-mode-badge{display:inline-flex;align-items:center;gap:5px;padding:5px 8px;border:1px solid #bd9550;border-radius:6px;color:#f0cb7e;background:#112b46;font-size:10px;font-weight:800;letter-spacing:.03em;line-height:1.2}`;
 document.head.append(style);
 let dialog=document.getElementById('ws-course-exit-dialog');
 if(!dialog){dialog=document.createElement('dialog');dialog.id='ws-course-exit-dialog';dialog.innerHTML='<div class="wsce-inner"><span class="wsce-kicker">WS Hub · Navegação</span><h2>Deseja sair deste curso?</h2><p>Você voltará ao Portal do aluno. Seu progresso e suas anotações salvos neste navegador serão preservados.</p><div class="wsce-actions"><button type="button" data-wsce-cancel>Continuar no curso</button><button type="button" class="primary" data-wsce-confirm>Sair e voltar ao WS Hub</button></div></div>';document.body.append(dialog);}
 function showExit(action){pendingAction=typeof action==='function'?action:()=>location.assign(portal);if(typeof dialog.showModal==='function'){if(!dialog.open)dialog.showModal()}else{if(confirm('Deseja sair deste curso e voltar ao Portal do aluno do WS Hub?'))leave()}}
 function leave(){const action=pendingAction||(()=>location.assign(portal));pendingAction=null;if(dialog.open)dialog.close();action()}
 window.WSHubCourseExit=showExit;
 dialog.querySelector('[data-wsce-cancel]')?.addEventListener('click',()=>{pendingAction=null;dialog.close()});
 dialog.querySelector('[data-wsce-confirm]')?.addEventListener('click',leave);
 dialog.addEventListener('cancel',e=>{e.preventDefault();pendingAction=null;dialog.close()});
 document.addEventListener('click',e=>{
  if(document.querySelector('#gate:not([hidden]),#ws-course-access:not([hidden])'))return;
  const a=e.target.closest('a[href]');if(!a||a.target==='_blank'||a.hasAttribute('download'))return;
  let url;try{url=new URL(a.href,location.href)}catch(_){return}
  if(url.origin!==location.origin)return;
  const sameCourse=url.pathname.startsWith(base)||url.pathname===path;
  const explicit=a.hasAttribute('data-ws-course-exit');
  const hubDestination=url.pathname.startsWith('/wshub/')&&!url.pathname.startsWith('/wshub/assets/');
  if(!explicit&&(!hubDestination||sameCourse))return;
  e.preventDefault();showExit(()=>location.assign(portal));
 });
 function setModeBadge(info){
  if(!info||!['review','student'].includes(info.mode))return;
  if(document.querySelector('.ws-master-mode-badge'))return;
  const host=document.querySelector('header .topactions,header .right,header .top-right,header .top-actions');
  if(!host)return;
  const badge=document.createElement('span');badge.className='ws-master-mode-badge';badge.textContent=info.mode==='review'?'REVISÃO MASTER · TUDO LIBERADO':'MODO ALUNO · MASTER';host.prepend(badge);
 }
 if(window.__WSHUB_MASTER_PREVIEW__)setModeBadge(window.__WSHUB_MASTER_PREVIEW__);
 window.addEventListener('wshub:master-preview',e=>setModeBadge(e.detail));
})();
