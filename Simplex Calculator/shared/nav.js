
const SITE={
  name:'Simplex',accent:'Solver',        
  footer:'BSIT 2-E · simplex method walkthrough',
  pages:[                            
    {id:'home',label:'Home',href:'home/index.html'},
    {id:'solver',label:'Solver',href:'solver/index.html'},
    {id:'modules',label:'Modules',href:'modules/index.html'},
    {id:'about',label:'About Team',href:'about/index.html'},
    {id:'settings',label:'Settings',href:'settings/index.html'}
  ]
};

(()=>{const cur=document.body.dataset.page,R='../';
const li=SITE.pages.map(p=>`<li><a href="${R+p.href}" class="${p.id===cur?'on':''}">${p.label}</a></li>`).join('');
document.body.insertAdjacentHTML('afterbegin',`<nav><div class="nb"><a class="brand" href="${R+SITE.pages[0].href}">${SITE.name} <span>${SITE.accent}</span></a><button id="menu" aria-label="Menu" aria-expanded="false">☰ Menu</button><ul class="links" id="links">${li}</ul></div></nav>`);
document.body.insertAdjacentHTML('beforeend',`<footer>${SITE.footer}</footer>`);
const m=document.getElementById('menu'),l=document.getElementById('links');
m.onclick=()=>m.setAttribute('aria-expanded',l.classList.toggle('open'));})();
