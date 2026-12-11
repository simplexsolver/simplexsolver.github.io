
const P=s=>Object.fromEntries(s.trim().split(/\s+/).map(x=>x.split(':')));
const SANS='system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif';
const MONO='ui-monospace,Menlo,Consolas,monospace';
const EASY='Verdana,Tahoma,"Trebuchet MS",sans-serif';
const PRESETS={
  default:{label:'Blue',swatch:['#1e3a8a','#2f6fed','#eef3fa']},   /* uses the values in theme.css */
  orange:{label:'Orange',
    light:P('bg:#f6f1e7 card:#fffdf8 ink:#23302b mut:#6b756f line:#ddd3bf acc:#1f6f5c hot:#e0622b hl:#ffe3b8 ok:#1f7a45 bad:#b3261e on-acc:#ffffff on-hot:#1a120d'),
    dark:P('bg:#151b18 card:#1d2622 ink:#e8eee9 mut:#9aa8a0 line:#33403a acc:#5fc7a8 hot:#ff8a52 hl:#4a3a20 ok:#6fd49a bad:#ff8f86 on-acc:#0f1a16 on-hot:#1a120d')},
  green:{label:'Green',
    light:P('bg:#eff5ee card:#fbfef9 ink:#1c2b1f mut:#5d6e60 line:#d3e0d1 acc:#2e6b34 hot:#2f8a3c hl:#d4ecd3 ok:#1f7a45 bad:#b3261e on-acc:#ffffff on-hot:#ffffff'),
    dark:P('bg:#0f1a12 card:#16241a ink:#e5f0e7 mut:#98ab9c line:#25382a acc:#7fd18a hot:#4cb85b hl:#1f3d26 ok:#6fd49a bad:#ff8f86 on-acc:#0c150e on-hot:#0b1a0e')},
  purple:{label:'Purple',
    light:P('bg:#f3f0fa card:#fdfcff ink:#261f3a mut:#6a6280 line:#ddd6ee acc:#4c2a9a hot:#7c4dff hl:#e2d9ff ok:#1f7a45 bad:#b3261e on-acc:#ffffff on-hot:#ffffff'),
    dark:P('bg:#16121f card:#201a2e ink:#ece8f7 mut:#a39bb8 line:#322a47 acc:#b79cff hot:#9a7bff hl:#35295a ok:#6fd49a bad:#ff8f86 on-acc:#17102a on-hot:#120c24')},
  contrast:{label:'High contrast',
    light:P('bg:#ffffff card:#ffffff ink:#000000 mut:#333333 line:#999999 acc:#0000b3 hot:#b30000 hl:#ffff99 ok:#006600 bad:#b30000 on-acc:#ffffff on-hot:#ffffff'),
    dark:P('bg:#000000 card:#0a0a0a ink:#ffffff mut:#dddddd line:#666666 acc:#ffff00 hot:#00ffff hl:#333300 ok:#66ff66 bad:#ff6666 on-acc:#000000 on-hot:#000000')}
};


const OPTIONS={
  mode:{label:'Mode',choices:{auto:['Match my device',{}],light:['Light',{}],dark:['Dark',{}]}},
  font:{label:'Font style',choices:{normal:['Default',{}],sans:['Sans-serif',{'--font-head':SANS,'--font-body':SANS}],mono:['Monospace',{'--font-head':MONO,'--font-body':MONO}],easy:['Easy-read',{'--font-head':EASY,'--font-body':EASY}]}},
  size:{label:'Font size',choices:{small:['Small',{'--fs':'14px'}],normal:['Normal',{}],large:['Large',{'--fs':'18px'}],xl:['Extra large',{'--fs':'20px'}]}},
  spacing:{label:'Line spacing',choices:{compact:['Compact',{'--lh':'1.3'}],normal:['Normal',{}],relaxed:['Relaxed',{'--lh':'1.8'}]}},
  corners:{label:'Corner style',choices:{sharp:['Sharp',{'--radius':'0','--radius-btn':'0'}],soft:['Default',{}],rounded:['Rounded',{'--radius':'14px','--radius-btn':'14px'}],pill:['Pill buttons',{'--radius':'14px','--radius-btn':'999px'}]}},
  style:{label:'Borders and shadows',choices:{bold:['Bold',{}],soft:['Soft',{'--bw':'1px','--shadow-lg':'0 8px 24px rgba(0,0,0,.16)','--shadow-sm':'0 3px 10px rgba(0,0,0,.2)'}],flat:['Flat',{'--bw':'1px','--shadow-lg':'none','--shadow-sm':'none'}]}},
  grid:{label:'Background grid',choices:{on:['On',{}],off:['Off',{'--grid-color':'transparent'}]}},
  gridSize:{label:'Grid size',choices:{small:['Small',{'--grid':'18px'}],normal:['Normal',{}],large:['Large',{'--grid':'44px'}]}},
  width:{label:'Content width',choices:{narrow:['Narrow',{'--maxw':'700px'}],normal:['Normal',{}],wide:['Wide',{'--maxw':'1100px'}]}}
};
const DEFAULTS={mode:'auto',preset:'default',accent:'',hot:'',font:'normal',size:'normal',spacing:'normal',corners:'soft',style:'bold',grid:'on',gridSize:'normal',width:'normal'};
const STORE='pivotlab-settings';

(()=>{const root=document.documentElement,has=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
function clean(o){const s={...DEFAULTS};if(!o||typeof o!=='object')return s;
  for(const k in DEFAULTS){const v=o[k];
    if(k==='accent'||k==='hot'){if(/^#[0-9a-f]{6}$/i.test(v))s[k]=v}
    else if(k==='preset'){if(typeof v==='string'&&has(PRESETS,v))s[k]=v}
    else if(typeof v==='string'&&has(OPTIONS[k].choices,v))s[k]=v}
  return s}
function load(){try{return clean(JSON.parse(localStorage.getItem(STORE)))}catch(e){return {...DEFAULTS}}}
function save(s){try{localStorage.setItem(STORE,JSON.stringify(s))}catch(e){}}
const dark=()=>matchMedia('(prefers-color-scheme:dark)').matches;
const mode=s=>s.mode==='auto'?(dark()?'dark':'light'):s.mode;
const lin=h=>[1,3,5].map(i=>{const c=parseInt(h.substr(i,2),16)/255;return c<=.03928?c/12.92:((c+.055)/1.055)**2.4});
const lum=h=>{const[r,g,b]=lin(h);return .2126*r+.7152*g+.0722*b};
const on=h=>{const L=lum(h);return 1.05/(L+.05)>=(L+.05)/.05?'#ffffff':'#111111'};
function apply(s){const m=mode(s),st=root.style;st.cssText='';root.dataset.theme=m;
  const p=PRESETS[s.preset];if(p&&p[m])for(const k in p[m])st.setProperty('--'+k,p[m][k]);
  if(s.accent){st.setProperty('--acc',s.accent);st.setProperty('--on-acc',on(s.accent))}
  if(s.hot){st.setProperty('--hot',s.hot);st.setProperty('--on-hot',on(s.hot));st.setProperty('--hl','color-mix(in srgb,'+s.hot+' 25%,var(--card))')}
  for(const k in OPTIONS){if(k==='mode')continue;const c=OPTIONS[k].choices[s[k]];if(c)for(const v in c[1])st.setProperty(v,c[1][v])}}
window.PivotSettings={DEFAULTS,PRESETS,OPTIONS,load,save,apply,clean,mode};
apply(load());
try{matchMedia('(prefers-color-scheme:dark)').addEventListener('change',()=>apply(load()))}catch(e){}
})();
