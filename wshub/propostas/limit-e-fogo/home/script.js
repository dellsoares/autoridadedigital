
const observer = new IntersectionObserver((entries)=>{
  entries.forEach(entry => {
    if(entry.isIntersecting){
      entry.target.classList.add('is-visible');
      observer.unobserve(entry.target);
    }
  });
},{threshold:0.18});

document.querySelectorAll('.reveal').forEach(el => observer.observe(el));

const toggle = document.querySelector('.menu-toggle');
const nav = document.querySelector('.main-nav');
if(toggle){
  toggle.addEventListener('click', ()=>{
    nav.classList.toggle('is-open');
    if(nav.classList.contains('is-open')){
      Object.assign(nav.style, {
        display:'flex', position:'absolute', top:'78px', right:'14px', left:'14px', flexDirection:'column', padding:'18px', borderRadius:'22px',
        background:'rgba(10,12,16,.98)', border:'1px solid rgba(255,255,255,.08)', gap:'14px'
      });
    } else {
      nav.removeAttribute('style');
    }
  });
}
