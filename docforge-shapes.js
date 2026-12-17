/* DocForge Part 3: Shape Studio. Single shapes as transparent PNG/SVG. Requires docforge.html (Part 1). */
(()=>{'use strict';
const D=window.DF;if(!D)return;
const{SHAPES,esc,hex,mix,lum}=D;
const H6=c=>'#'+hex(c).toLowerCase();

/* ---------- styles ---------- */
const css=document.createElement('style');css.textContent=`
.modal{position:fixed;inset:0;background:#000a;display:flex;align-items:center;justify-content:center;z-index:100}
.mbox{background:var(--panel);border:1px solid var(--line);border-radius:14px;width:min(920px,96vw);max-height:94vh;overflow:auto;box-shadow:0 20px 60px #000c}
.mh{display:flex;gap:10px;align-items:center;padding:12px 14px;border-bottom:1px solid var(--line)}
.mb{display:grid;grid-template-columns:1fr 1fr;gap:16px;padding:14px}
@media(max-width:760px){.mb{grid-template-columns:1fr}}
.sgrid{display:grid;grid-template-columns:repeat(10,1fr);gap:4px;margin:8px 0 12px}
.sgrid button{padding:5px;height:38px;color:var(--txt)}.sgrid button.on{background:#2d3366;border-color:var(--pri)}.sgrid svg{width:100%;height:100%;display:block}
.checker{background-color:#fff;background-image:linear-gradient(45deg,#ddd 25%,#0000 25%,#0000 75%,#ddd 75%),linear-gradient(45deg,#ddd 25%,#0000 25%,#0000 75%,#ddd 75%);background-size:20px 20px;background-position:0 0,10px 10px;border-radius:10px}
#ss-prev{height:340px;display:grid;place-items:center;padding:18px;margin-bottom:10px}#ss-prev svg{max-width:100%;max-height:100%;width:auto;height:auto}
.ss-ck{display:flex;gap:4px;align-items:center;font-size:12px;cursor:pointer}.ss-ck input{accent-color:var(--pri)}
#ss-sum{font-size:11px;color:var(--mut);margin-top:6px;min-height:15px}`;
document.head.appendChild(css);

/* ---------- vocabulary ---------- */
const COLORS={red:'#ef4444',orange:'#f97316',amber:'#f59e0b',yellow:'#facc15',gold:'#d4a017',lime:'#84cc16',green:'#22c55e',emerald:'#10b981',mint:'#6ee7b7',teal:'#14b8a6',
 cyan:'#06b6d4',turquoise:'#2dd4bf',sky:'#38bdf8',blue:'#3b82f6',navy:'#1e3a8a',indigo:'#6366f1',violet:'#8b5cf6',purple:'#a855f7',lavender:'#c4b5fd',magenta:'#d946ef',
 pink:'#f472b6',rose:'#f43f5e',coral:'#fb7185',maroon:'#7f1d1d',brown:'#92400e',beige:'#e7dcc3',cream:'#fdf6e3',black:'#111111',white:'#ffffff',gray:'#9ca3af',grey:'#9ca3af',
 silver:'#c0c0c0',charcoal:'#374151',bronze:'#cd7f32'};
const CALT=Object.keys(COLORS).sort((a,b)=>b.length-a.length).join('|');
const COLOR_RE=new RegExp(`#[0-9a-f]{6}\\b|#[0-9a-f]{3}\\b|\\b(?:(light|pale|pastel|dark|deep)\\s+)?(${CALT})\\b`,'gi');
function colorsIn(s){return[...String(s).matchAll(COLOR_RE)].map(m=>{if(m[0][0]==='#')return{hex:H6(m[0]),name:m[0],i:m.index};
 let h=COLORS[m[2].toLowerCase()];const mod=(m[1]||'').toLowerCase();if(/light|pale|pastel/.test(mod))h=mix(h,'#ffffff',.45);if(/dark|deep/.test(mod))h=mix(h,'#000000',.35);
 return{hex:H6(h),name:m[0].toLowerCase(),i:m.index}})}
const SHAPE_WORDS=[[/\brounded (square|rect\w*|box)|\bpill\b|\bbutton\b|\bcard\b/,'roundRect'],[/\b(star ?burst|badge|seal|burst|sticker)\b/,'burst'],[/\bstars?\b/,'star'],
 [/\bhearts?\b|\blove\b/,'heart'],[/\b(speech|bubble|callout|chat|comment)\b/,'bubble'],[/\bclouds?\b/,'cloud'],[/\b(lightning|bolt|flash|zap)\b/,'bolt'],[/\barrows?\b/,'arrow'],
 [/\bchevrons?\b/,'chevron'],[/\b(ring|donut|doughnut)\b/,'ring'],[/\b(plus|cross)\b/,'plus'],[/\bhexagons?\b/,'hexagon'],[/\bpentagons?\b/,'pentagon'],[/\b(octagons?|stop sign)\b/,'octagon'],
 [/\btriangles?\b/,'triangle'],[/\b(diamond|rhombus)\b/,'diamond'],[/\bparallelograms?\b/,'para'],[/\b(blob|organic|splash)\b/,'blob'],[/\b(circle|oval|dot|ellipse|round)\b/,'ellipse'],
 [/\b(square|rectangle|box|rect|banner)\b/,'rect']];
const shapeKey=l=>(SHAPE_WORDS.find(([r])=>r.test(String(l).toLowerCase()))||[])[1]||null;

/* ---------- state & parser ---------- */
const DEFAULT={s:'star',fill:'#6366f1',fill2:'#ec4899',grad:false,dir:'d',ln:'#111111',lw:0,shadow:false,gloss:false,nofill:false,text:'',tc:'#ffffff',ratio:1,size:1024};
let S={...DEFAULT};
function parse(text,base=S){const raw=String(text||''),o={...base};let l=raw.toLowerCase();
 const k=shapeKey(l);if(k)o.s=k;
 let m=raw.match(/["“]([^"”]{1,30})["”]/)||raw.match(/\b(?:says|saying|reads|reading|label(?:l)?ed|with (?:the )?(?:text|word))\s+([A-Za-z0-9!?&%$#.+\- ]{1,24}?)(?=\s+(?:with|and|in|on|that)\b|[,.;]|$)/i);
 o.text=m?m[1].trim():'';if(m)l=l.replace(m[0].toLowerCase(),' ');
 let tcm=l.match(new RegExp(`\\b(${CALT})\\s+(?:text|label|letters|font)\\b`));if(tcm){o.tc=colorsIn(tcm[1])[0].hex;l=l.replace(tcm[0],' ')}
 let olm=l.match(new RegExp(`\\b((?:light |dark )?(?:${CALT}))\\s+(?:outline|border|stroke)\\b`)),olc=null;if(olm){olc=colorsIn(olm[1])[0].hex;l=l.replace(olm[0],' outline ')}
 const cols=colorsIn(l);
 if(cols[0])o.fill=cols[0].hex;
 if(cols[1]||/\b(gradient|ombre|ombré|fade)\b/.test(l)){o.grad=true;o.fill2=cols[1]?cols[1].hex:H6(mix(o.fill,'#000000',.4))}else if(raw.trim())o.grad=false;
 o.dir=/\bvertical\b/.test(l)?'v':/\bhorizontal\b/.test(l)?'h':/\bradial\b/.test(l)?'r':o.grad?(o.dir||'d'):'d';
 o.nofill=/\b(outline only|hollow|line art|no fill|outlined)\b/.test(l);
 if(/\b(outline|border|stroke|outlined)\b/.test(l)||o.nofill){o.lw=o.nofill?16:Math.max(o.lw||0,10);o.ln=olc||(o.nofill?o.fill:(lum(o.fill)>.55?'#111111':'#ffffff'))}else if(raw.trim())o.lw=0;
 o.shadow=/\b(shadow|3d|floating|drop|depth)\b/.test(l);
 o.gloss=/\b(gloss\w*|shiny|shine|glass\w*|3d|glossy)\b/.test(l);
 o.ratio=/\b(wide|banner|landscape|horizontal banner)\b/.test(l)?2:/\b(tall|portrait)\b/.test(l)?.5:/^(arrow|chevron|para)$/.test(o.s)?1.6:1;
 o.size=/\b(2048|4k|high[- ]?res|hd|large)\b/.test(l)?2048:/\b(512|small|tiny|icon)\b/.test(l)?512:1024;
 if(o.text&&!tcm)o.tc=o.nofill?o.fill:(lum(o.grad?mix(o.fill,o.fill2,.5):o.fill)>.62?'#111111':'#ffffff');
 return o}

/* ---------- rendering ---------- */
const fit=o=>{const r=+o.ratio||1;return{bw:r>=1?400:400*r,bh:r>=1?400/r:400}};
function labelSize(o,bw,bh){const maxW={triangle:.5,star:.42,heart:.6,diamond:.55,burst:.66,bolt:.38,ring:.45}[o.s]||.8;return o.text?Math.min(bh*.28,bw*maxW*1.67/Math.max(2,o.text.length)):0}
function svg(o=S){const{bw,bh}=fit(o),pad=Math.ceil((o.shadow?36:4)+(o.lw||0)/2),vw=bw+pad*2,vh=bh+pad*2,sh=SHAPES[o.s]||SHAPES.star,d=D.shapeD(o.s,bw,bh),eo=sh.eo?' fill-rule="evenodd"':'';
 const stops=`<stop offset="0" stop-color="${o.fill}"/><stop offset="1" stop-color="${o.fill2}"/>`;
 const g=o.dir==='r'?`<radialGradient id="g" cx="40%" cy="35%" r="75%">${stops}</radialGradient>`:`<linearGradient id="g" x1="0" y1="0" x2="${o.dir==='v'?0:1}" y2="${o.dir==='h'?0:1}">${stops}</linearGradient>`;
 const fill=o.nofill?'none':o.grad?'url(#g)':o.fill,ty={bubble:.37,heart:.42,triangle:.64,cloud:.6,pentagon:.56}[o.s]||.5,fs=labelSize(o,bw,bh);
 return`<svg xmlns="http://www.w3.org/2000/svg" width="${vw}" height="${vh}" viewBox="0 0 ${vw} ${vh}"><defs>${g}<linearGradient id="gl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".6"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/></linearGradient><filter id="sh" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="10" stdDeviation="12" flood-color="#000" flood-opacity=".35"/></filter></defs><g transform="translate(${pad} ${pad})"><path d="${d}" fill="${fill}"${eo} stroke="${o.lw>0?o.ln:'none'}" stroke-width="${o.lw||0}" stroke-linejoin="round"${o.shadow?' filter="url(#sh)"':''}/>${o.gloss&&!o.nofill?`<path d="${d}" fill="url(#gl)"${eo}/>`:''}${o.text?`<text x="${bw/2}" y="${bh*ty}" text-anchor="middle" dominant-baseline="central" font-family="Arial, Helvetica, sans-serif" font-weight="700" font-size="${fs.toFixed(1)}" fill="${o.tc}">${esc(o.text)}</text>`:''}</g></svg>`}
async function png(o=S,size=o.size){const im=await D.loadImg('data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg(o)));
 const vw=im.naturalWidth||im.width,vh=im.naturalHeight||im.height,k=size/Math.max(vw,vh),c=document.createElement('canvas');
 c.width=Math.round(vw*k);c.height=Math.round(vh*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);return c}
const toBlob=c=>new Promise(r=>c.toBlob(r,'image/png'));
const fname=()=>D.safeName((S.text?S.text+' ':'')+SHAPES[S.s].n).toLowerCase().replace(/\s+/g,'-');

/* ---------- modal UI ---------- */
let M=null;const $$=id=>document.getElementById('ss-'+id);
function build(){M=document.createElement('div');M.className='modal';M.hidden=true;
 M.innerHTML=`<div class="mbox"><div class="mh"><b>⬟ Shape Studio</b><span class="mut">Single shapes → transparent PNG for Google Slides</span><span class="sp"></span><button id="ss-close" title="Close (Esc)">✕</button></div>
 <div class="mb"><div>
  <div class="row"><input id="ss-prompt" style="flex:1" placeholder='e.g. gold badge that says "NEW" with shadow'><button id="ss-gen" class="pri">Generate</button><button id="ss-rand" title="Surprise me">🎲</button></div>
  <div class="sgrid" id="ss-grid">${Object.entries(SHAPES).map(([k,v])=>`<button data-s="${k}" title="${v.n}"><svg viewBox="-4 -4 108 108"><path d="${v.d}" fill="currentColor"${v.eo?' fill-rule="evenodd"':''}/></svg></button>`).join('')}</div>
  <div class="row"><label>Fill</label><input type="color" id="ss-fill"><label class="ss-ck"><input type="checkbox" id="ss-grad">Gradient</label><input type="color" id="ss-fill2"><select id="ss-dir"><option value="d">↘ Diagonal</option><option value="v">↓ Vertical</option><option value="h">→ Horizontal</option><option value="r">◎ Radial</option></select></div>
  <div class="row"><label>Outline</label><input type="color" id="ss-ln"><input type="range" id="ss-lw" min="0" max="30" style="flex:1"></div>
  <div class="row"><label>Effects</label><label class="ss-ck"><input type="checkbox" id="ss-shadow">Shadow</label><label class="ss-ck"><input type="checkbox" id="ss-gloss">Gloss</label><label class="ss-ck"><input type="checkbox" id="ss-nofill">No fill</label></div>
  <div class="row"><label>Label</label><input id="ss-text" style="flex:1" placeholder="optional text"><input type="color" id="ss-tc" title="Label color"></div>
  <div class="row"><label>Format</label><select id="ss-ratio"><option value="1">Square</option><option value="1.6">Landscape</option><option value="2">Wide</option><option value="0.5">Tall</option></select><select id="ss-size"><option value="512">512 px</option><option value="1024">1024 px</option><option value="2048">2048 px</option></select><button id="ss-theme" title="Use the current project's accent colors">🎨 Theme colors</button></div>
 </div><div>
  <div id="ss-prev" class="checker"></div>
  <div class="row"><button id="ss-png" class="pri">⇩ PNG</button><button id="ss-svg">⇩ SVG</button><button id="ss-copy">📋 Copy PNG</button></div>
  <div class="row"><button id="ss-add">＋ Add to slide (image)</button><button id="ss-vec" title="Editable shape, solid colors only">＋ Add editable shape</button></div>
  <div id="ss-sum"></div><div class="mut" style="font-size:11px;margin-top:4px">Tip: “Copy PNG”, then Ctrl+V in Google Slides.</div>
 </div></div></div>`;
 document.body.appendChild(M);
 M.addEventListener('mousedown',e=>{if(e.target===M)close()});
 M.addEventListener('keydown',e=>{if(e.key==='Escape')close();e.stopPropagation()});
 $$('close').onclick=close;
 $$('gen').onclick=()=>{S=parse($$('prompt').value);toUI();render()};
 $$('prompt').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$$('gen').click()}};
 $$('rand').onclick=surprise;
 $$('grid').onclick=e=>{const b=e.target.closest('[data-s]');if(!b)return;S.s=b.dataset.s;toUI();render()};
 M.querySelectorAll('input,select').forEach(i=>{if(i.id!=='ss-prompt')i.addEventListener('input',()=>{fromUI();render()})});
 $$('theme').onclick=()=>{const t=D.P?.theme;if(!t)return D.toast('Open a project first');S.fill=H6(t.accent);S.fill2=H6(t.accent2);S.tc=lum(t.accent)>.62?'#111111':'#ffffff';toUI();render()};
 $$('png').onclick=async()=>{D.download(await toBlob(await png(S,+S.size)),fname()+'.png')};
 $$('svg').onclick=()=>D.download(new Blob([svg(S)],{type:'image/svg+xml'}),fname()+'.svg');
 $$('copy').onclick=async()=>{try{const b=await toBlob(await png(S,Math.min(+S.size,1024)));await navigator.clipboard.write([new ClipboardItem({'image/png':b})]);D.toast('Copied! Paste into Google Slides')}
  catch(e){D.toast('Clipboard blocked here. Use ⇩ PNG instead')}};
 $$('add').onclick=async()=>{if(D.P?.type!=='slides')return D.toast('Open a slides project first');const c=await png(S,800);D.addImageEl(c.toDataURL('image/png'),c.width,c.height,260);close()};
 $$('vec').onclick=addVector}
function toUI(){const v=(id,x)=>{const el=$$(id);if(el.type==='checkbox')el.checked=!!x;else el.value=x};
 v('fill',H6(S.fill));v('grad',S.grad);v('fill2',H6(S.fill2));v('dir',S.dir);v('ln',H6(S.ln));v('lw',S.lw);v('shadow',S.shadow);v('gloss',S.gloss);v('nofill',S.nofill);
 v('text',S.text);v('tc',H6(S.tc));v('ratio',String(S.ratio));v('size',String(S.size));
 M.querySelectorAll('#ss-grid button').forEach(b=>b.classList.toggle('on',b.dataset.s===S.s))}
function fromUI(){const g=id=>$$(id),c=id=>g(id).checked;
 Object.assign(S,{fill:g('fill').value,grad:c('grad'),fill2:g('fill2').value,dir:g('dir').value,ln:g('ln').value,lw:+g('lw').value,shadow:c('shadow'),gloss:c('gloss'),nofill:c('nofill'),
  text:g('text').value,tc:g('tc').value,ratio:+g('ratio').value,size:+g('size').value})}
function render(){$$('prev').innerHTML=svg(S);
 $$('sum').textContent=`${SHAPES[S.s].n} · ${S.nofill?'no fill':S.grad?'gradient':'solid'}${S.lw?' · outline':''}${S.shadow?' · shadow':''}${S.gloss?' · gloss':''}${S.text?` · “${S.text}”`:''} · ${S.size}px transparent PNG`}
function surprise(){const keys=Object.keys(SHAPES).filter(k=>k!=='rect'),pal=[['#f97316','#db2777'],['#6366f1','#22d3ee'],['#10b981','#3b82f6'],['#facc15','#f97316'],['#a855f7','#ec4899'],['#0ea5e9','#1e3a8a'],['#f43f5e','#fb923c'],['#84cc16','#14b8a6']],
 p=pal[Math.random()*pal.length|0],r=Math.random;S={...S,s:keys[r()*keys.length|0],fill:p[0],fill2:p[1],grad:r()>.35,dir:['d','v','r'][r()*3|0],shadow:r()>.4,gloss:r()>.6,nofill:false,lw:r()>.75?8:0,ln:'#ffffff',text:'',ratio:1};toUI();render()}
function addVector(){if(D.P?.type!=='slides')return D.toast('Open a slides project first');const{bw,bh}=fit(S),k=220/Math.max(bw,bh),w=Math.round(bw*k),h=Math.round(bh*k);
 const e=D.S_(S.s,Math.round((D.W-w)/2),Math.round((D.H-h)/2),w,h,S.nofill?null:S.fill,{ln:S.lw>0?S.ln:null,lw:S.lw>0?Math.max(1,Math.round(S.lw*k)):0});
 if(S.text)Object.assign(e,{text:S.text,sz:Math.max(8,Math.round(labelSize(S,bw,bh)*k)),c:S.tc,b:1,al:'c',va:'m',f:'head'});
 D.P.slides[D.cs].els.push(e);D.sel=e.id;D.commit();if(S.grad||S.shadow||S.gloss)D.toast('Added. Editable shapes use solid colors (gradient, shadow and gloss are PNG-only)');close()}
function open(prompt){if(!M)build();if(prompt){$$('prompt').value=prompt;S=parse(prompt)}toUI();render();M.hidden=false;setTimeout(()=>$$('prompt').focus(),30)}
function close(){if(M)M.hidden=true}

/* ---------- register ---------- */
D.shapes={open,close,parse,svg,png,get state(){return S}};
Object.assign(D,{shapeKey,colorsIn,COLORS});
})();
