/* ===== SETTINGS: which controls appear, and in what order ===== */
const SECTIONS=[
  {title:'Appearance',items:['mode','preset','custom']},
  {title:'Text',items:['font','size','spacing']},
  {title:'Look and layout',items:['corners','style','grid','gridSize','width']}
];
/* ===== END SETTINGS ===== */
const PS=window.PivotSettings,$=id=>document.getElementById(id),app=$('app');
let S=PS.load();
const say=t=>{$('msg').textContent=t};
const cssHex=(v,f)=>{v=getComputedStyle(document.documentElement).getPropertyValue(v).trim();return /^#[0-9a-f]{6}$/i.test(v)?v:f};
function seg(k){const o=PS.OPTIONS[k];return `<div class="opt"><h3>${o.label}</h3><div class="seg">${Object.entries(o.choices).map(([v,c])=>`<button data-k="${k}" data-v="${v}" aria-pressed="${S[k]===v}" class="${S[k]===v?'on':''}">${c[0]}</button>`).join('')}</div></div>`}
function presets(){const m=PS.mode(S);return `<div class="opt"><h3>Color preset</h3><div class="sws">${Object.entries(PS.PRESETS).map(([v,p])=>{const c=p.swatch||[p[m].acc,p[m].hot,p[m].bg];return `<button data-k="preset" data-v="${v}" aria-pressed="${S.preset===v}" class="${S.preset===v?'on':''}"><span class="sw">${c.map(x=>`<i style="background:${x}"></i>`).join('')}</span>${p.label}</button>`}).join('')}</div></div>`}
function custom(){return `<div class="opt"><h3>Custom colors</h3><div class="cust"><div><label for="ca">Accent (headings, table header)</label><input type="color" id="ca" value="${S.accent||cssHex('--acc','#1e3a8a')}"></div><div><label for="ch">Highlight (buttons, pivot cell)</label><input type="color" id="ch" value="${S.hot||cssHex('--hot','#2f6fed')}"></div><button data-act="clearc">Clear custom colors</button></div></div>`}
function render(){app.innerHTML=SECTIONS.map(s=>`<section class="card"><h2>${s.title}</h2>${s.items.map(k=>k==='preset'?presets():k==='custom'?custom():seg(k)).join('')}</section>`).join('');
  [['ca','accent'],['ch','hot']].forEach(([id,key])=>{const el=$(id);
    el.addEventListener('input',()=>{S[key]=el.value;PS.save(S);PS.apply(S)});
    el.addEventListener('change',render)})}
function set(p){S=PS.clean({...S,...p});PS.save(S);PS.apply(S);render()}
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.k){set(b.dataset.k==='preset'?{preset:b.dataset.v,accent:'',hot:''}:{[b.dataset.k]:b.dataset.v});say('');return}
  const a=b.dataset.act;if(!a)return;
  if(a==='reset'){set({...PS.DEFAULTS});say('Settings reset to defaults.')}
  if(a==='clearc'){set({accent:'',hot:''});say('Custom colors cleared.')}
  if(a==='copy'){const c=btoa(JSON.stringify(S));$('code').value=c;$('code').select();
    let ok=false;try{ok=document.execCommand('copy')}catch(x){}
    try{navigator.clipboard.writeText(c)}catch(x){}
    say(ok?'Settings code copied.':'Code is in the box below. Copy it from there.')}
  if(a==='paste'){try{const o=JSON.parse(atob($('code').value.trim()));set(PS.clean(o));say('Settings applied.')}catch(x){say('That code isn’t valid. Copy it again and retry.')}}});
render();
