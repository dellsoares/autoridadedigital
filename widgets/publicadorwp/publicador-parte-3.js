
(function(){
  'use strict';
  var $=function(id){return document.getElementById(id);};
  function b64(s){var b=atob(s),a=new Uint8Array(b.length);for(var i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return new TextDecoder().decode(a);}
  var TPL_CODE=b64(window.__TPL_CODE__),TPL_INDEX=b64(window.__TPL_INDEX__);
  var files=[],cur=0;
  function radio(n){return document.querySelector('input[name="'+n+'"]:checked').value;}
  function read(){
    return {site:$('site').value.trim().replace(/\/+$/,''),blogName:$('blogName').value.trim(),timezone:$('timezone').value,
      categories:WSGEN.parseCategories($('categories').value),ctas:WSGEN.parseCtas($('ctas').value),ctaCaption:$('ctaCaption').checked,
      seoPlugin:radio('seo'),faqModo:radio('faq'),prefix:$('prefix').value.trim().toLowerCase(),
      colors:{cab:$('cab').value,resp:$('resp').value,txt:$('txt').value,link:$('link').value}};
  }
  function showMsg(kind,title,list){var m=$('msg');m.className='pw-msg on '+kind;m.innerHTML='';var b=document.createElement('b');b.textContent=title;m.appendChild(b);if(list&&list.length){var ul=document.createElement('ul');list.forEach(function(t){var li=document.createElement('li');li.textContent=t;ul.appendChild(li);});m.appendChild(ul);}}
  function prev(){var c=read().colors;$('prev').style.setProperty('--cab',c.cab);$('prev').style.borderColor=c.cab;$('prevQ').style.cssText='background:'+c.cab+';color:'+c.txt;$('prevA').style.cssText='background:'+c.resp+';color:'+c.txt;}
  function toggleFaq(){$('faqStyle').style.display=radio('faq')==='acordeao'?'block':'none';}
  ['cab','resp','txt','link'].forEach(function(id){$(id).addEventListener('input',prev);});
  document.querySelectorAll('input[name="faq"]').forEach(function(r){r.addEventListener('change',toggleFaq);});
  prev();toggleFaq();
  $('fill').onclick=function(){
    $('site').value='https://www.seusite.com.br';$('blogName').value='Meu Blog';
    $('categories').value='Dicas práticas | dicas-praticas\nNotícias | noticias\nPasso a passo | passo-a-passo';
    $('ctas').value='Consulta | https://www.seusite.com.br/wp-content/uploads/2026/03/cta-consulta.png\nEbook | https://www.seusite.com.br/wp-content/uploads/2026/04/cta-ebook.webp';
    showMsg('warn','Exemplo preenchido. Troque pelos dados do seu site antes de gerar.');
  };
  function select(i){
    cur=i;var f=files[i];$('code').value=f.content;$('where').textContent=f.where;$('copied').textContent='';
    [].forEach.call($('tabs').children,function(t,k){t.setAttribute('aria-selected',String(k===i));});
  }
  function render(){
    var t=$('tabs');t.innerHTML='';
    files.forEach(function(f,i){var b=document.createElement('button');b.type='button';b.className='pw-tab';b.setAttribute('role','tab');b.textContent=f.name;b.onclick=function(){select(i);};t.appendChild(b);});
    $('out').className='pw-out on';select(0);
  }
  $('gen').onclick=function(){
    var c=read(),v=WSGEN.validate(c);
    if(v.errors.length){showMsg('err','Revise estes pontos antes de gerar:',v.errors);$('msg').scrollIntoView({behavior:'smooth',block:'center'});return;}
    files=[
      {name:'Code.txt',where:'Cole no arquivo Code.gs do Apps Script (apague todo o conteúdo antes).',content:WSGEN.buildCode(TPL_CODE,c)},
      {name:'Index.txt',where:'No Apps Script: + → HTML → nome Index (sem .html) → cole este conteúdo.',content:WSGEN.buildIndex(TPL_INDEX,c)},
      {name:'appsscript.txt',where:'Configurações do projeto → mostrar manifesto → abra appsscript.json e cole este conteúdo.',content:WSGEN.buildManifest(c)}
    ];
    var plugin=WSGEN.buildPlugin(c);
    if(plugin)files.push({name:'plugin-seo-rest.txt',where:'Salve como plugin-seo-rest.php, compacte em ZIP e instale em Plugins → Adicionar novo → Enviar plugin.',content:plugin});
    files.push({name:'LEIA-PRIMEIRO.txt',where:'Guia de instalação personalizado, do início ao primeiro teste.',content:WSGEN.buildReadme(c)});
    if(v.warnings.length)showMsg('warn','Arquivos gerados, com avisos:',v.warnings);else showMsg('warn','Arquivos gerados com sucesso. Role até a seção abaixo para copiar ou baixar.');
    render();$('out').scrollIntoView({behavior:'smooth',block:'start'});
  };
  function dl(name,content,type){var a=document.createElement('a');a.href=URL.createObjectURL(new Blob([content],{type:type||'text/plain;charset=utf-8'}));a.download=name;document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(a.href);a.remove();},500);}
  $('dl').onclick=function(){dl(files[cur].name,files[cur].content);};
  $('copy').onclick=function(){var t=files[cur].content;(navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(function(){$('copied').textContent='Copiado.';},function(){$('code').select();document.execCommand('copy');$('copied').textContent='Copiado.';});};
  function crc32(buf){var t=crc32.t||(crc32.t=(function(){var T=[];for(var n=0;n<256;n++){var c=n;for(var k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;T[n]=c>>>0;}return T;})());var c=0xFFFFFFFF;for(var i=0;i<buf.length;i++)c=t[(c^buf[i])&255]^(c>>>8);return (c^0xFFFFFFFF)>>>0;}
  function makeZip(list){
    var enc=new TextEncoder(),chunks=[],central=[],offset=0;
    list.forEach(function(f){
      var name=enc.encode(f.name),data=enc.encode(f.content),crc=crc32(data);
      var lh=new DataView(new ArrayBuffer(30));lh.setUint32(0,0x04034b50,true);lh.setUint16(4,20,true);lh.setUint16(6,0x0800,true);lh.setUint16(12,0x21,true);lh.setUint32(14,crc,true);lh.setUint32(18,data.length,true);lh.setUint32(22,data.length,true);lh.setUint16(26,name.length,true);
      chunks.push(new Uint8Array(lh.buffer),name,data);
      var ch=new DataView(new ArrayBuffer(46));ch.setUint32(0,0x02014b50,true);ch.setUint16(4,20,true);ch.setUint16(6,20,true);ch.setUint16(8,0x0800,true);ch.setUint16(14,0x21,true);ch.setUint32(16,crc,true);ch.setUint32(20,data.length,true);ch.setUint32(24,data.length,true);ch.setUint16(28,name.length,true);ch.setUint32(42,offset,true);
      central.push(new Uint8Array(ch.buffer),name);offset+=30+name.length+data.length;
    });
    var cs=central.reduce(function(s,a){return s+a.length;},0),end=new DataView(new ArrayBuffer(22));
    end.setUint32(0,0x06054b50,true);end.setUint16(8,list.length,true);end.setUint16(10,list.length,true);end.setUint32(12,cs,true);end.setUint32(16,offset,true);
    return new Blob(chunks.concat(central,[new Uint8Array(end.buffer)]),{type:'application/zip'});
  }
  $('zip').onclick=function(){dl('publicador-wordpress.zip',makeZip(files),'application/zip');};
})();
