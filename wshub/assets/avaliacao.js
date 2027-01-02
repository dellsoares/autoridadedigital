window.WSAvaliacao=(()=>{
 const qs=["O curso atendeu às suas expectativas?", "O conteúdo foi apresentado de forma clara?", "Você considera que o aprendizado será útil na prática?", "Como você avalia sua experiência geral com o curso?"];
 let link='',msg='';
 function form(){return '<p>Escolha uma resposta por pergunta. A nota não interfere no certificado.</p>'+qs.map((q,i)=>`<fieldset style="border:none;padding:0;margin:20px 0;min-width:0"><legend><b>${i+1}. ${q}</b></legend><div style="display:flex;flex-wrap:wrap;gap:8px;margin:10px 0">${[1,2,3,4,5].map(n=>`<label style="display:flex;align-items:center;gap:6px;padding:10px;border:1px solid currentColor;border-radius:7px;cursor:pointer"><input type="radio" name="q${i}" value="${n}" required style="width:16px;margin:0">${n}</label>`).join('')}</div><small>${i===3?'1 · Muito ruim a 5 · Excelente':'1 · Nada a 5 · Totalmente'}</small></fieldset>`).join('')+`<label>Como foi sua experiência com este curso? O que você diria a alguém que está pensando em fazê-lo? (opcional)<textarea name="comentario" maxlength="1000" rows="4" style="width:100%"></textarea></label><p>O comentário fica com a equipe. Só você pode publicá-lo no Google.</p>`}
 async function send(f,api){const data=new FormData(f),txt=data.get('comentario').trim();active=api;link=await api.feedback(qs.map((_,i)=>Number(data.get('q'+i))),txt);msg=txt}
 function invite(){return link?`<aside id="ws-invite"><p>Obrigado por compartilhar sua experiência! Se quiser, deixe uma avaliação pública no Google. ${msg?'Cole o comentário e edite como preferir.':''} Você escolhe as estrelas e decide se quer publicar.</p><button type="button" class="btn btn-gold" data-ws153="google">${msg?'Copiar minha opinião e avaliar no Google':'Avaliar no Google'}</button> <button type="button" class="btn btn-ghost" data-ws153="skip-google">Agora não</button><div role="status"></div></aside>`:''}
 function visit(api){
  const box=document.querySelector('#ws-invite [role=status]');
  let copy;try{copy=msg&&navigator.clipboard?.writeText(msg)}catch{}
  window.open(link,'_blank','noopener,noreferrer');api.clickReview().catch(()=>{});
  if(msg)Promise.resolve(copy||Promise.reject()).then(()=>box.textContent='Comentário copiado. Cole no Google para revisar.',()=>{box.textContent='Copie manualmente seu comentário antes de publicar.';const t=document.createElement('textarea');t.value=msg;t.readOnly=true;box.append(t);t.select()})
 }
 function skip(){link=msg='';document.getElementById('ws-invite')?.remove()}
 const apiBase='https://ws-hub-api.dell-soares.workers.dev/api/publico/';
 let active=null;
 document.addEventListener('click',ev=>{
  const b=ev.target.closest('[data-ws153]');
  if(!b)return;
  ev.preventDefault();ev.stopImmediatePropagation();
  if(b.dataset.ws153==='google')visit(active);else skip();
 },true);
 function offer(p){
  if(!p?.pendente)return '';
  const a=document.createElement('a');a.className='btn btn-gold';a.target='_blank';a.rel='noopener noreferrer';
  if(!/^https:\/\//.test(p.url))return 'Consulte a equipe sobre a emissão.';
  a.href=p.url;a.textContent='Comprar certificado · '+(p.valor/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
  return '<section class="finish-card"><h3>Certificado opcional</h3><p>Seu curso está concluído. O acesso continua gratuito. Use o e-mail da matrícula no pagamento. Após a confirmação pela equipe, reabra o curso para emitir.</p>'+a.outerHTML+'</section>';
 }
 function client(slug,token,legacy=false){
  const prefix='inscricoes/'+encodeURIComponent(slug)+'/';
  let voucher='';
  async function req(path,body,key=token){
   const r=await fetch(apiBase+path,{method:body?'POST':'GET',cache:'no-store',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify(body)});
   const x=await r.json();if(!r.ok)throw Error(x.erro||'Falha ao comunicar com o portal.');return x;
  }
  return {progress:indice=>req(prefix+'progresso',{indice}),status:async()=> (await req(prefix+'aluno')).aluno,
    feedback:async(respostas,comentario)=>{
     const x=await req(legacy?'feedback':prefix+'feedback-final',{slug,tipo:'experiencia-v1',respostas,comentario});
     voucher=x.cupom?.token;return x.review;
    },
    clickReview:()=>legacy?req('feedback/clique',{},voucher):req(prefix+'review-click',{}),
    print:async()=>{
     if(!window.WSHubCertTemplate)await new Promise((ok,bad)=>{const s=document.createElement('script');s.src='/wshub/assets/certificado-template.js?v=3';s.onload=ok;s.onerror=()=>bad(Error('Modelo indisponível.'));document.head.append(s)});
     const x=await req(prefix+'certificado',{});await window.WSHubCertTemplate.print(x.certificado,x.certificado.participante);
    }};
 }
 async function show(slug,token,legacy=false){
  if(!token)throw Error('Entre pelo Portal do aluno para continuar.');
  link=msg='';const api=client(slug,token,legacy),status=legacy?{}:await api.status();
  if(!legacy&&(!status.totalAulas||status.aulasConcluidas.length!==status.totalAulas))throw Error('Conclua as aulas antes de avaliar.');
  const d=document.createElement('dialog');d.style.cssText='max-width:min(94vw,560px);box-sizing:border-box;border:1px solid #356082;background:#0b2139;color:white;border-radius:12px;padding:22px;max-height:90dvh;overflow:auto;font:16px/1.45 system-ui';
  d.innerHTML='<button type="button" style="float:right" aria-label="Fechar">Fechar</button><h2>Conclusão do curso</h2><div class="ws-body"></div><p role="alert"></p>';
  const area=d.querySelector('.ws-body'),err=d.querySelector('[role=alert]');
  d.querySelector('button').onclick=()=>d.close();d.onclose=()=>{skip();d.remove()};
  function done(){
   area.innerHTML='<p>Conclusão registrada.</p>'+invite()+(legacy?'':offer(status.plano)||'<button class="btn btn-gold" type="button" id="ws-print153">Emitir ou abrir certificado</button>');
   const print=d.querySelector('#ws-print153');if(print)print.onclick=async()=>{print.disabled=true;try{await api.print()}catch(e){err.textContent=e.message}finally{print.disabled=false}};
   d.scrollTop=0;
  }
  if(status.feedbackConcluido||status.certificadoEmitido)done();else{
   area.innerHTML='<form>'+form()+'<button class="btn btn-gold" type="submit">Enviar avaliação</button></form>';
   area.querySelector('form').onsubmit=async ev=>{ev.preventDefault();const b=ev.target.querySelector('button');b.disabled=true;try{await send(ev.target,api);err.textContent='';done()}catch(e){err.textContent=e.message;b.disabled=false}};
  }
  document.body.append(d);d.showModal();
 }
 function automatic(slug){
  if(!slug||document.querySelector('#ws-auto153'))return;
  const token=sessionStorage.getItem('wshub:curso:'+slug+':token')||localStorage.getItem('wshub:aluno:'+slug+':token');
  if(!token)return;
  let busy=false;
  async function check(){
    if(busy||document.hidden||document.getElementById('ws-auto153'))return;
    busy=true;
    try{
     const st=await client(slug,token).status();
     if(st.totalAulas&&st.aulasConcluidas.length===st.totalAulas){
      const b=document.createElement('button');b.type='button';b.id='ws-auto153';b.textContent=st.feedbackConcluido?'Meu certificado':'Avaliar curso';
      b.style.cssText='position:fixed;bottom:16px;left:16px;z-index:1000;background:#ffcf69;color:#102036;border:0;border-radius:7px;padding:12px;font-weight:700';
      b.onclick=()=>show(slug,token).catch(e=>alert(e.message));document.body.append(b);
     }
    }catch{}finally{busy=false}
  }
  check();let timer;document.addEventListener('click',ev=>{if(!ev.target.closest('button,[role=button]'))return;clearTimeout(timer);timer=setTimeout(check,1800)},true);
 }
 const auto=document.currentScript?.dataset.curso;if(auto)window.addEventListener('load',()=>automatic(auto));
 return {form,invite,send,visit,skip,offer,show,client,automatic,set:(url,txt,api)=>{link=url;msg=txt;active=api}};
})();
