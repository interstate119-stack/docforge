/* DocForge Part 4: AI. Built-in design engine plus optional AI writers:
   - Local model file (.gguf via wllama, runs in the tab; engine from ./engine/esm/ or jsDelivr)
   - Ollama app on this computer
   - Online model via API key (Gemini, OpenRouter, Groq, OpenAI, Anthropic, or any OpenAI-compatible URL)
   Online models get DESIGN MODE: the model invents the palette, fonts and the layout of every slide
   (as editable shapes, text and image placeholders). The app validates and auto-fits the result. */
(()=>{'use strict';
const D=window.DF;if(!D)return;
const{esc,cap,THEMES}=D;
const bot=(t,a)=>D.bot(t,a);

/* ================= Vocabulary ================= */
const DECKW=/\b(slides?|slideshow|deck|presentation|pitch|keynote|powerpoint|pptx)\b/;
const DOCW=/\b(docs?|document|report|essay|letter|memo|proposal|article|newsletter|resume|cv|handout|worksheet|guide|paper|brief|word|write-?up|notes|outline)\b/;
const IMGW=/\b(images?|pictures?|photos?|photographs?|visuals?)\b/;
const THEME_WORDS=[[/\b(dark|night|black|midnight)\b/,'dark'],[/\b(neon|tech|cyber|futuristic|gaming|sci-?fi)\b/,'neon'],[/\b(corporate|business|professional|formal|executive)\b/,'corporate'],
 [/\b(minimal|minimalist|clean|simple|monochrome)\b/,'minimal'],[/\b(elegant|luxury|classic|wedding|vintage)\b/,'elegant'],[/\b(playful|fun|kids?|colou?rful|bright)\b/,'playful'],
 [/\b(nature|green|eco|environment\w*|garden|forest)\b/,'nature'],[/\b(ocean|blue|sea|water|marine|calm)\b/,'ocean'],[/\b(sunset|warm|orange|autumn|fall)\b/,'sunset'],[/\b(modern|sleek|startup)\b/,'modern']];
const FONT_WORDS=[[/\bsans[- ]?serif\b|\bsans\b/,'Arial'],[/\bserif\b/,'Georgia'],[/\b(mono\w*|code|typewriter)\b/,'Courier New'],[/\bgeorgia\b/,'Georgia'],[/\barial\b/,'Arial'],
 [/\bverdana\b/,'Verdana'],[/\btahoma\b/,'Tahoma'],[/\btrebuchet\b/,'Trebuchet MS'],[/\btimes\b/,'Times New Roman'],[/\bcourier\b/,'Courier New']];
const themeFrom=l=>(THEME_WORDS.find(([r])=>r.test(l))||[])[1]||null;
const fontFrom=l=>(FONT_WORDS.find(([r])=>r.test(l))||[])[1]||null;
const FALLC={red:'#ef4444',orange:'#f97316',yellow:'#facc15',green:'#22c55e',teal:'#14b8a6',blue:'#3b82f6',navy:'#1e3a8a',purple:'#a855f7',pink:'#ec4899',black:'#111111',white:'#ffffff',gray:'#9ca3af',gold:'#d4a017'};
const colorsIn=s=>D.colorsIn?D.colorsIn(s):[...String(s).matchAll(new RegExp('#[0-9a-f]{6}\\b|\\b('+Object.keys(FALLC).join('|')+')\\b','gi'))].map(m=>({hex:m[0][0]==='#'?m[0]:FALLC[m[0].toLowerCase()],name:m[0].toLowerCase()}));
const shapeKey=l=>D.shapeKey?D.shapeKey(l):null;
const WORDN={one:1,two:2,three:3,four:4,five:5,six:6};
const toTitle=s=>s.replace(/\b([a-z])([a-z']*)/g,(m,a,b,o)=>o>0&&/^(a|an|the|and|or|of|for|to|in|on|at|by|with|vs)$/.test(m)?m:a.toUpperCase()+b);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const num=(v,d)=>{const n=parseFloat(v);return Number.isFinite(n)?n:d};

/* ================= Content templates ({T} = topic) ================= */
const GENRES={
 template:{k:/\btemplates?\b/,sub:'Reusable Template',s:[
  ['Introduction','[One sentence that sets up your topic and why it matters.]',['[Key point one]','[Key point two]','[Key point three]']],
  ['The Challenge','[Describe the problem or opportunity in one or two sentences.]',['[Who is affected]','[What it costs or risks]','[Why it matters now]']],
  ['Our Approach','[Summarize your solution, idea or plan.]',['[Step or feature one]','[Step or feature two]','[Step or feature three]']],
  ['Key Details','[Add the most important facts or specifics.]',['[Detail one]','[Detail two]','[Detail three]','[Detail four]']],
  ['Results','[Share outcomes, data or evidence.]',['[Result or metric one]','[Result or metric two]','[Result or metric three]']],
  ['Timeline','[Outline the plan or schedule.]',['[Phase one: dates]','[Phase two: dates]','[Phase three: dates]']],
  ['Team','[Introduce the people involved.]',['[Name, role]','[Name, role]','[Name, role]']],
  ['Next Steps','[What should the audience do next?]',['[Action one]','[Action two]','[Action three]']]]},
 pitch:{k:/\b(pitch|startup|investors?|fundrais\w*|venture|seed round)\b/,sub:'Investor Presentation',s:[
  ['The Problem','People dealing with {T} face friction that costs time, money and focus.',['Current options are slow, fragmented or costly','Users rely on workarounds','The pain grows as needs scale']],
  ['Our Solution','{T} removes that friction with a simple, focused experience.',['One streamlined workflow','Built for speed and clarity','Value from day one']],
  ['Market Opportunity','Demand for {T} is growing as people look for better alternatives.',['Large, expanding market','Clear early-adopter segment','Tailwinds from changing habits']],
  ['How It Works','A quick look at {T} in action.',['Get started in minutes','Core feature solves the main pain','Grows with the customer']],
  ['Business Model','{T} earns revenue in a way that scales with customer value.',['Subscription or usage-based pricing','Healthy margins at scale','Upsells and referrals']],
  ['Traction','Early signals show real demand for {T}.',['Growing active users','Strong retention and feedback','Partnerships in the pipeline']],
  ['Team','The people who will make {T} succeed.',['Founders with domain expertise','Proven execution record','Advisors in product and growth']],
  ['The Ask','We are raising to accelerate {T} over the next 18 months.',['Grow the team','Expand go-to-market','Hit key milestones']]]},
 lesson:{k:/\b(lesson|class|teach\w*|lecture|course|students?|school|training|workshop|tutorial|explain\w*|learn\w*|graders?)\b/,sub:'Lesson',s:[
  ['Learning Objectives','By the end of this lesson you will understand the essentials of {T}.',['Explain the core ideas of {T}','Apply them to real examples','Avoid common mistakes']],
  ['Background','Context that makes {T} easier to understand.',['Where {T} comes from','Why it matters today','Key terms to know']],
  ['Key Concepts','The building blocks of {T}.',['The foundation','How the parts connect','Putting it into practice']],
  ['Worked Example','Seeing {T} step by step.',['Set up the scenario','Walk through each step','Check the result']],
  ['Practice Activity','Try {T} on your own or with a partner.',['Complete a short exercise','Compare your approach','Share one insight']],
  ['Summary','Key takeaways about {T}.',['Recap the main ideas','Link back to the objectives','Preview what comes next']]]},
 report:{k:/\b(report|analysis|research|study|findings|review|audit|assessment|survey)\b/,sub:'Report',s:[
  ['Executive Summary','This report reviews {T}, highlights key findings and recommends next steps.',['Purpose and scope','Most important findings','Top recommendations']],
  ['Background','Why {T} was examined and the context behind it.',['Current situation','What prompted this review','Key stakeholders']],
  ['Methodology','How information about {T} was gathered and evaluated.',['Sources and data reviewed','Criteria used for analysis','Limitations to keep in mind']],
  ['Key Findings','What the analysis of {T} revealed.',['The main trend','A notable gap','An emerging opportunity']],
  ['Analysis','What the findings mean for {T}.',['Root causes','Impact on goals','Risks if nothing changes']],
  ['Recommendations','Actions to take on {T}.',['Prioritize the highest-impact changes','Assign clear owners','Measure progress regularly']],
  ['Next Steps','How to move forward with {T}.',['Agree on priorities','Set a timeline','Review results in 90 days']]]},
 marketing:{k:/\b(marketing|campaign|brand\w*|advertis\w*|social media|go-to-market|sales|launch)\b/,sub:'Marketing Plan',s:[
  ['Overview','A plan to grow awareness and demand for {T}.',['Goals for this campaign','What success looks like','Timeline at a glance']],
  ['Target Audience','Who {T} is for and what they care about.',['Primary audience','Their biggest needs','Where they spend time']],
  ['Key Message','The one idea people should remember about {T}.',['Core value proposition','Proof points','Tone of voice']],
  ['Channels','Where we will promote {T}.',['Social media','Email and community','Partnerships and PR']],
  ['Content Plan','What we will publish to support {T}.',['Hero content pieces','Weekly posting rhythm','Repurposing across channels']],
  ['Budget','How spending on {T} is allocated.',['Paid media','Content production','Tools and testing']],
  ['Measuring Success','How we will track results for {T}.',['Reach and engagement','Leads and conversions','Cost per result']]]},
 event:{k:/\b(event|wedding|party|conference|meetup|birthday|festival|gala|trip|vacation|itinerary|reunion)\b/,sub:'Event Plan',s:[
  ['Overview','Everything you need to know about {T}.',['Purpose and theme','Date and location','Who is invited']],
  ['Schedule','How the day of {T} will run.',['Arrival and welcome','Main program','Closing and farewell']],
  ['Venue & Logistics','Where {T} happens and how it works.',['Venue details','Transport and parking','Accessibility']],
  ['Guests & Invitations','Managing the guest list for {T}.',['Invitation timeline','RSVP tracking','Special requirements']],
  ['Budget','What {T} will cost.',['Venue and catering','Decor and entertainment','Contingency fund']],
  ['Checklist','Final to-dos before {T}.',['Confirm vendors','Prepare materials','Brief helpers']]]},
 plan:{k:/\b(plan|project|roadmap|strategy|proposal|initiative|okrs?|goals?)\b/,sub:'Project Plan',s:[
  ['Goals','What {T} aims to achieve.',['Primary objective','Supporting objectives','What success looks like']],
  ['Scope','What is in and out of scope for {T}.',['Included deliverables','Out of scope','Key assumptions']],
  ['Timeline','The main phases of {T}.',['Phase 1: discovery and planning','Phase 2: build and test','Phase 3: launch and review']],
  ['Team & Roles','Who is responsible for {T}.',['Project lead','Core contributors','Stakeholders and approvers']],
  ['Budget & Resources','What {T} needs to succeed.',['Estimated budget','Tools and materials','Time commitments']],
  ['Risks & Mitigation','What could go wrong with {T}, and how we respond.',['Schedule delays','Resource constraints','Changing requirements']],
  ['Success Metrics','How we will measure {T}.',['Key performance indicators','Review checkpoints','Reporting cadence']]]},
 generic:{k:/$^/,sub:'Overview',s:[
  ['Introduction','{T} is worth understanding. This covers what it is, why it matters and where it is heading.',['What {T} is','Why it matters now','What we will cover']],
  ['Why It Matters','{T} has a real impact on people and outcomes.',['Saves time and resources','Creates new opportunities','Shapes future decisions']],
  ['Key Ideas','The core ideas behind {T}, in plain language.',['The fundamentals','How the pieces fit together','Common misconceptions']],
  ['How It Works','A step-by-step look at {T}.',['Start with the basics','Apply the core idea','Review and improve']],
  ['Benefits','What you gain by getting {T} right.',['Better results','Less wasted effort','More confident decisions']],
  ['Challenges','Obstacles to expect with {T}.',['Limited time or budget','Resistance to change','Gaps in knowledge']],
  ['Examples','Real situations where {T} makes a difference.',['An everyday example','A professional example','A surprising example']],
  ['Next Steps','How to move forward with {T}.',['Pick one area to start','Set a simple goal','Review progress regularly']]]}};
const EXTRA=[['Pricing','How pricing works for {T}.',['Simple, transparent tiers','Value matched to each customer','Discounts for annual plans']],
 ['Competition','How {T} compares with the alternatives.',['Key competitors','Where {T} stands out','Gaps we can own']],
 ['Roadmap','Where {T} is heading next.',['Now: core improvements','Next: new capabilities','Later: expansion']],
 ['Timeline','Key milestones for {T}.',['How it started','Where it stands today','What comes next']],
 ['Case Study','{T} in a real-world situation.',['The challenge','The approach','The results']],
 ['FAQ','Common questions about {T}.',['What is the first step?','How long does it take?','Where can I learn more?']],
 ['Resources','Where to go deeper on {T}.',['Recommended reading','Useful tools','Communities and experts']],
 ['Summary','Key takeaways on {T}.',['Remember the core idea','Focus on what matters most','Keep learning and iterating']]];
const genreOf=l=>Object.keys(GENRES).find(k=>GENRES[k].k.test(l))||'generic';
const fillT=(s,T)=>cap(s.replace(/\{T\}/g,T));
function templateSecs(g,topic,n){const pool=[...GENRES[g].s];for(const s of GENRES.generic.s.concat(EXTRA))if(!pool.some(p=>p[0]===s[0]))pool.push(s);
 return pool.slice(0,n??GENRES[g].s.length).map(([t,p,b])=>({t:fillT(t,topic),p:fillT(p,topic),b:b.map(x=>fillT(x,topic))}))}
function topicSec(topic){const tl=topic.toLowerCase(),T=D.P?.name||topic;
 for(const s of Object.values(GENRES).flatMap(g=>g.s).concat(EXTRA))if(s[0].toLowerCase()===tl||(tl.length>3&&s[0].toLowerCase().includes(tl)))return{t:s[0],p:fillT(s[1],T),b:s[2].map(x=>fillT(x,T))};
 return{t:toTitle(topic),p:`A closer look at ${topic} and what it means for ${T}.`,b:[`What ${topic} involves`,`Why ${topic} matters`,`How we approach ${topic}`,`Next steps for ${topic}`]}}
const EXPLICIT=/\b(about|on|regarding|covering|titled|called|explaining)\s+/i;
function cleanReq(msg){const first=(String(msg).replace(/\s+/g,' ').trim().match(/^.+?[.!?](?=\s|$)/)||[msg])[0];
 return first.replace(/\b(that|which)\s+(can|could|should|will)\s+(easily\s+)?be\s+(reused|re-used|edited|customi[sz]ed)\b/gi,' ')
  .replace(/\b(with|and|has|have|having|include|including)?\s*(some\s+)?(places?|spots?|spaces?|room|slots?|areas?)\s+for\s+(images?|pictures?|photos?)\b/gi,' ').replace(/\s+/g,' ').trim()}
function topicOf(msg){let m=msg.match(/["“]([^"”]+)["”]/);if(m)return m[1].trim();let s=cleanReq(msg);
 m=s.match(/\b(?:about|on|regarding|covering|titled|called|explaining|for)\s+(.+)/i);
 if(m)s=m[1];else s=s.replace(/^(please\s+)?(can you\s+)?(make|create|build|design|generate|write|draft|give me|i need|prepare)\s+(me\s+)?/i,'').replace(/\b(\d+\s*-?\s*)?(slides?|slideshow|deck|presentation|document|doc)\b/gi,' ');
 s=s.replace(/[,;]?\s*\b(with|using|in)\s+(a|an|the)?\s*\w+(\s+\w+)?\s+(theme|style|look|colou?rs?|font)\b.*$/i,'').replace(/[,;(]\s*(dark|light|minimal|modern|corporate|elegant|playful|neon|ocean|nature|sunset|doc|document)\b.*$/i,'')
  .replace(/\b\d+\s*-?\s*(slides?|pages?|sections?)\b/gi,'').replace(/^(a|an|the|my|our)\s+/i,'').replace(/\s+(theme|style)$/i,'').replace(/[.!?\s]+$/,'').trim();
 return s||'Your Topic'}
function parseOutline(text){let title='';const secs=[];let cur=null;
 for(const raw of text.split(/\r?\n/)){const l=raw.trim();if(!l)continue;const bm=l.match(/^([-*•‣◦]|\d+[.)])\s+(.*)/),hm=l.match(/^(#{1,6})\s+(.*)/);
  if(hm){if(hm[1].length===1&&!title&&!secs.length){title=hm[2];continue}cur={t:hm[2],p:'',b:[]};secs.push(cur)}
  else if(bm){if(!cur){cur={t:title||'Overview',p:'',b:[]};secs.push(cur)}cur.b.push(bm[2])}
  else if(!title&&!secs.length)title=l;
  else if(l.length<60&&!/[.!?]$/.test(l)){cur={t:l.replace(/:$/,''),p:'',b:[]};secs.push(cur)}
  else{if(!cur){cur={t:'Overview',p:'',b:[]};secs.push(cur)}cur.p+=(cur.p?' ':'')+l}}
 return{title,secs}}

/* ================= Image placeholders & image layouts ================= */
const PHC={};
function phSrc(w,h,label){w=Math.max(8,Math.round(w));h=Math.max(8,Math.round(h));label=String(label||'').replace(/\s+/g,' ').trim().slice(0,60);
 const key=w+'x'+h+'|'+label;if(PHC[key])return PHC[key];
 const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');
 x.fillStyle='rgba(148,163,184,0.16)';x.fillRect(0,0,w,h);x.strokeStyle='#94a3b8';x.lineWidth=3;x.setLineDash([12,8]);x.strokeRect(1.5,1.5,w-3,h-3);x.setLineDash([]);
 const s=Math.min(w,h)*.24,cx=w/2,cy=h/2-s*.3;x.lineWidth=Math.max(2,s*.06);x.strokeRect(cx-s*.6,cy-s*.45,s*1.2,s*.9);x.fillStyle='#94a3b8';
 x.beginPath();x.moveTo(cx-s*.5,cy+s*.35);x.lineTo(cx-s*.15,cy-s*.05);x.lineTo(cx+s*.1,cy+s*.2);x.lineTo(cx+s*.25,cy+s*.05);x.lineTo(cx+s*.5,cy+s*.35);x.closePath();x.fill();
 x.beginPath();x.arc(cx+s*.28,cy-s*.2,s*.1,0,7);x.fill();
 const fs=Math.round(Math.max(12,Math.min(22,s*.3)));x.font=`600 ${fs}px Arial`;x.textAlign='center';x.textBaseline='top';x.fillText('Add image',cx,cy+s*.62);
 if(label&&h>110){x.font=`${Math.round(Math.max(11,Math.min(16,fs*.75)))}px Arial`;let t=label;while(t.length>4&&x.measureText(t).width>w-24)t=t.slice(0,-2);if(t!==label)t=t.replace(/.$/,'…');x.fillText(t,cx,cy+s*.62+fs+6)}
 return PHC[key]=c.toDataURL('image/png')}
const phImg=(x,y,w,h,label)=>({id:D.uid(),k:'img',x,y,w,h,src:phSrc(w,h,label),op:1,tag:'ph',...(label?{alt:String(label).slice(0,80)}:{})});
async function cropTo(src,w,h){const im=await D.loadImg(src),iw=im.naturalWidth||im.width,ih=im.naturalHeight||im.height,ar=w/h;let sw=iw,sh=iw/ar;if(sh>ih){sh=ih;sw=ih*ar}
 const ow=Math.round(Math.min(1600,Math.max(w*2,400))),oh=Math.max(1,Math.round(ow/ar)),c=document.createElement('canvas');c.width=ow;c.height=oh;
 c.getContext('2d').drawImage(im,(iw-sw)/2,(ih-sh)/2,sw,sh,0,0,ow,oh);return c.toDataURL(/^data:image\/(png|gif|webp|svg)/.test(src)?'image/png':'image/jpeg',.88)}
const hd=s=>[D.T_(s,60,40,840,64,{sz:s.length>40?28:34,b:1,f:'head',va:'m'}),D.S_('rect',60,110,56,5,'@accent')];
const short=(p,n)=>p.length>n?((p.match(/^[^.!?]+[.!?]/)||[p.slice(0,n).replace(/\s+\S*$/,'')+'…'])[0]):p;
function txtCol(s,x,w){const out=[];let y=145;const p=short(s.p||'',150);
 if(p){const lines=Math.ceil(p.length/(w/9.5)),h=Math.round(lines*18*1.35)+8;out.push(D.T_(p,x,y,w,h,{sz:18,c:'@muted',lh:1.35}));y+=h+12}
 if(s.b.length)out.push(D.T_(s.b.join('\n'),x,y,w,Math.max(120,490-y),{sz:s.b.length>4?18:20,bul:1,lh:1.4}));return out}
const LAYX={
 imgRight:(s,t)=>D.slide([...D.deco(t,'content'),...hd(s.t),...txtCol(s,60,440),phImg(530,145,370,340)]),
 imgLeft:(s,t)=>D.slide([...D.deco(t,'content'),...hd(s.t),phImg(60,145,370,340),...txtCol(s,460,440)]),
 imgGrid:(s,t)=>{const els=[...D.deco(t,'content'),...hd(s.t)];s.b.slice(0,3).forEach((b,i)=>{const x=60+i*286;els.push(phImg(x,145,268,190),D.T_(b,x,350,268,140,{sz:17,lh:1.3,tag:'item'}))});return D.slide(els)},
 imgHero:(s,t)=>D.slide([phImg(0,0,960,320),D.S_('rect',60,345,56,5,'@accent'),D.T_(s.t,60,358,840,56,{sz:32,b:1,f:'head',va:'m'}),D.T_(short(s.p||s.b.join(' · '),200),60,420,840,90,{sz:18,c:'@muted',lh:1.4})])};
const sTitleImg=(title,sub,t)=>D.slide([phImg(500,0,460,540),D.S_('rect',60,150,72,6,'@accent'),D.T_(title,60,170,410,170,{sz:title.length>28?34:44,b:1,f:'head',va:'b',lh:1.1}),D.T_(sub||'',60,352,410,70,{sz:20,c:'@muted'})]);
const IMGCYC=['imgRight','bulletsCard','imgLeft','imgGrid','cards','imgHero','twocol','split'];
function imgLayout(s,i,v){let L=IMGCYC[(i+v)%IMGCYC.length];
 if(!s.b.length)return'imgHero';
 if((L==='imgGrid'||L==='cards')&&s.b.length<3)L='imgRight';
 if(L==='bulletsCard'&&!s.p)L='imgLeft';
 if(L==='twocol'&&s.b.length<4)L='imgRight';
 if((L==='imgRight'||L==='imgLeft')&&s.b.length>5)L='twocol';
 return L}
function buildImageDeck(title,sub,secs,t,v=0,agenda=secs.length>=4){const out=[sTitleImg(title,sub,t)];if(agenda)out.push(D.sAgenda(secs,t));
 secs.forEach((s,i)=>{const L=imgLayout(s,i,v),ss=(L==='imgGrid'||L==='cards')?{...s,b:s.b.slice(0,3)}:s;out.push(LAYX[L]?LAYX[L](ss,t):D.LAY[L](ss,t))});
 out.push(D.sClose(title,t));return out}
const realPics=P=>{const pics=[];P.slides.forEach(s=>s.els.forEach(e=>{if(e.k==='img'&&e.tag!=='ph')pics.push(e.src)}));return pics};
async function placePics(slides,pics){let k=0;for(const s of slides)for(let j=0;j<s.els.length&&k<pics.length;j++){const e=s.els[j];if(e.tag==='ph'){try{s.els[j]={...e,src:await cropTo(pics[k],e.w,e.h),tag:undefined}}catch(_){}k++}}return k}
async function imageRedesign(){const P=D.P,o=D.extractSecs(P),pics=realPics(P);
 P.v=(P.v||0)+1;P.slides=buildImageDeck(o.title,o.sub,D.normSecs(o.secs),P.theme,P.v);await placePics(P.slides,pics);
 D.cs=0;D.sel=null;D.commit();return`Redesigned the deck${pics.length?' and moved your pictures into the new image boxes':''} (Ctrl+Z to undo).`}
document.getElementById('scaler').addEventListener('dblclick',ev=>{const n=ev.target.closest('.el'),P=D.P;if(!n||!P||P.type!=='slides')return;
 const e=P.slides[D.cs]?.els.find(x=>x.id===n.dataset.id);if(!e||e.k!=='img')return;
 const inp=document.createElement('input');inp.type='file';inp.accept='image/*';
 inp.onchange=async()=>{const f=inp.files[0];if(!f)return;try{e.src=await cropTo(await D.readURL(f),e.w,e.h);delete e.tag;D.commit();D.toast('Image added')}catch(_){D.toast('Couldn’t read that image')}};inp.click()});
document.getElementById('tb').addEventListener('click',e=>{if(!e.target.closest('button[data-a="redesign"]')||!D.P||D.P.type!=='slides')return;
 if(CFG.mode==='online'){e.stopImmediatePropagation();aiRedesign().then(m=>m&&bot(m))}
 else if(D.P.imgDeck){e.stopImmediatePropagation();imageRedesign().then(()=>D.toast('Redesigned. Ctrl+Z to undo'))}},true);

/* ================= Settings ================= */
const CFG=Object.assign({mode:'builtin',engine:'./engine/esm/',url:'http://localhost:11434',model:'qwen2.5:1.5b',ctx:2048,gpu:false,prov:'gemini',keys:{},models:{},customBase:''},(()=>{try{return JSON.parse(localStorage.getItem('df-ai')||'{}')}catch(e){return{}}})());
CFG.keys=CFG.keys||{};CFG.models=CFG.models||{};
const saveCfg=()=>{try{localStorage.setItem('df-ai',JSON.stringify(CFG))}catch(e){}};
const useLLM=()=>CFG.mode!=='builtin';
const KV={db:null,async open(){return this.db||(this.db=await new Promise((res,rej)=>{const r=indexedDB.open('docforge-ai',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)}))},
 async get(k){try{const db=await this.open();return await new Promise(r=>{const q=db.transaction('kv').objectStore('kv').get(k);q.onsuccess=()=>r(q.result);q.onerror=()=>r(null)})}catch(e){return null}},
 async set(k,v){try{(await this.open()).transaction('kv','readwrite').objectStore('kv').put(v,k)}catch(e){}}};

/* ================= Online providers ================= */
const PROV={
 gemini:{name:'Google Gemini',label:'Google Gemini (free tier, no card)',base:'https://generativelanguage.googleapis.com/v1beta/openai',key:'https://aistudio.google.com/apikey',api:'openai'},
 openrouter:{name:'OpenRouter',label:'OpenRouter (many models, some free)',base:'https://openrouter.ai/api/v1',key:'https://openrouter.ai/keys',api:'openai'},
 groq:{name:'Groq',label:'Groq (very fast, free tier)',base:'https://api.groq.com/openai/v1',key:'https://console.groq.com/keys',api:'openai'},
 openai:{name:'OpenAI',label:'OpenAI (paid)',base:'https://api.openai.com/v1',key:'https://platform.openai.com/api-keys',api:'openai'},
 anthropic:{name:'Anthropic',label:'Anthropic Claude (paid)',base:'https://api.anthropic.com/v1',key:'https://console.anthropic.com/settings/keys',api:'anthropic'},
 custom:{name:'Custom',label:'Custom (OpenAI-compatible URL)',base:'',key:'',api:'openai'}};
const MODELS={};
const prov=()=>PROV[CFG.prov]||PROV.gemini;
const baseURL=()=>String(CFG.prov==='custom'?CFG.customBase:prov().base).trim().replace(/\/+$/,'');
const apiKey=()=>CFG.keys[CFG.prov]||'';
const omodel=()=>String(CFG.models[CFG.prov]||'').trim().replace(/^models\//,'');
function hdrs(){const k=apiKey();return prov().api==='anthropic'
 ?{'content-type':'application/json','x-api-key':k,'anthropic-version':'2023-06-01','anthropic-dangerous-direct-browser-access':'true'}
 :{'content-type':'application/json',...(k?{authorization:'Bearer '+k}:{})}}
async function apiFetch(path,opt={}){if(!baseURL())throw new Error('Enter the provider’s base URL in 🧠 Engine.');let r;
 try{r=await fetch(baseURL()+path,{...opt,headers:hdrs()})}
 catch(e){throw new Error(`Couldn’t reach ${prov().name}. Check your internet connection. If it keeps failing, this provider may block requests from web pages; try OpenRouter instead.`)}
 if(!r.ok){let t='',msg='';try{t=await r.text()}catch(_){}
  try{const j=JSON.parse(t),x=Array.isArray(j)?j[0]:j;msg=x?.error?.message||x?.error||x?.message||''}catch(_){msg=t.slice(0,200)}
  if(typeof msg!=='string')msg=JSON.stringify(msg).slice(0,200);
  const e=new Error(r.status===401||r.status===403?`${prov().name} rejected the API key (${r.status}). Check it, or create a new one.`
   :r.status===429?`Rate limit or free quota reached (429). Wait a minute, or pick another model.${msg?' '+msg:''}`
   :r.status===404?`Not found (404). Click “Load models” and pick one from the list.${msg?' '+msg:''}`
   :`${prov().name} error ${r.status}${msg?': '+msg:''}`);e.status=r.status;e.body=t;throw e}
 return r}
async function sse(r,onData){const rd=r.body.getReader(),dec=new TextDecoder();let buf='';
 for(;;){const{done,value}=await rd.read();if(done)break;buf+=dec.decode(value,{stream:true});let i;
  while((i=buf.indexOf('\n'))>=0){const line=buf.slice(0,i).trim();buf=buf.slice(i+1);if(!line.startsWith('data:'))continue;
   const d=line.slice(5).trim();if(d==='[DONE]')return;let j;try{j=JSON.parse(d)}catch(_){continue}onData(j)}}}
async function listModels(){const r=await apiFetch('/models'+(prov().api==='anthropic'?'?limit=100':''),{method:'GET'}),j=await r.json();
 let ids=(j.data||j.models||[]).map(m=>String(m.id||m.name||'').replace(/^models\//,'')).filter(Boolean)
  .filter(id=>!/(embed|tts|whisper|dall-e|image|audio|moderation|transcri|realtime|guard|rerank|speech|veo|imagen|aqa|computer-use|native-audio|live)/i.test(id));
 const score=id=>(/:free$/.test(id)?-10:0)+(CFG.prov==='gemini'&&/flash/.test(id)&&!/lite/.test(id)?-4:0)+(/preview|exp/.test(id)?2:0);
 ids=[...new Set(ids)].sort((a,b)=>score(a)-score(b)||a.localeCompare(b));MODELS[CFG.prov]=ids;return ids}
const TOKERR=/max_tokens|max_completion_tokens|maximum|too large|exceed|output tokens/i;
async function onlineGen(messages,o){const model=omodel();
 if(!apiKey()&&CFG.prov!=='custom')throw new Error('Paste your API key in 🧠 Engine first.');
 if(!model)throw new Error('Pick a model in 🧠 Engine (click “Load models”).');
 const maxT=o.exact?o.max_tokens:Math.max(2048,(o.max_tokens||900)*3),sizes=[maxT,16000,8192,4096].filter((v,i,a)=>v<=maxT&&a.indexOf(v)===i);let s='',r;
 if(prov().api==='anthropic'){const sys=messages.filter(m=>m.role==='system').map(m=>m.content).join('\n\n'),msgs=messages.filter(m=>m.role!=='system');
  for(let i=0;i<sizes.length;i++){try{r=await apiFetch('/messages',{method:'POST',body:JSON.stringify({model,max_tokens:sizes[i],system:sys,messages:msgs,stream:true})});break}
   catch(e){if(e.status===400&&TOKERR.test(e.body||'')&&i<sizes.length-1)continue;throw e}}
  await sse(r,d=>{if(d.type==='content_block_delta'&&d.delta?.text){s+=d.delta.text;o.onToken?.(s)}else if(d.type==='error')throw new Error(d.error?.message||'Stream error')});return s}
 let mct=false;
 for(let i=0;i<sizes.length;i++){const body={model,messages,stream:true};body[mct?'max_completion_tokens':'max_tokens']=sizes[i];
  try{r=await apiFetch('/chat/completions',{method:'POST',body:JSON.stringify(body)});break}
  catch(e){const b=e.body||'';if(e.status===400&&!mct&&/max_completion_tokens|max_tokens.{0,40}(not supported|unsupported)/i.test(b)){mct=true;i--;continue}
   if(e.status===400&&TOKERR.test(b)&&i<sizes.length-1)continue;throw e}}
 await sse(r,d=>{if(d.error)throw new Error(d.error.message||'Stream error');const t=d.choices?.[0]?.delta?.content;if(typeof t==='string'&&t){s+=t;o.onToken?.(s)}});
 return s}

/* ================= Local model (wllama) and Ollama ================= */
const G={w:null,loading:null,file:null,picked:null,name:''};
const engName=()=>CFG.mode==='gguf'?(G.name||'local model').replace(/\.gguf$/i,''):CFG.mode==='ollama'?CFG.model:CFG.mode==='online'?`${omodel()||'no model'} · ${prov().name}`:'Built-in';
async function pickModel(){let f=null;
 if(window.showOpenFilePicker){try{const[h]=await showOpenFilePicker({types:[{description:'GGUF model',accept:{'application/octet-stream':['.gguf']}}]});await KV.set('model',h);f=await h.getFile()}catch(e){if(e.name==='AbortError')return}}
 if(!f)f=await new Promise(r=>{const i=document.createElement('input');i.type='file';i.accept='.gguf';i.onchange=()=>r(i.files[0]||null);i.click()});
 if(!f)return;await unload();G.picked=f;G.name=f.name;await KV.set('modelName',f.name);ui();status(`Selected ${f.name} (${(f.size/1e9).toFixed(2)} GB). It loads on first use, or click Load now.`)}
async function modelFile(){if(G.picked)return G.picked;const h=await KV.get('model');
 if(h&&h.getFile){let p=await h.queryPermission?.({mode:'read'});if(p!=='granted')p=await h.requestPermission?.({mode:'read'}).catch(()=>'denied');if(p==='granted'){G.picked=await h.getFile();G.name=G.picked.name;return G.picked}}
 throw new Error('Select your .gguf model file first (Engine ▸ Select model file).')}
async function unload(){try{await G.w?.exit?.()}catch(e){}G.w=null;G.loading=null}
const CDN='https://cdn.jsdelivr.net/npm/@wllama/wllama@4.0.0/esm/';
async function ggufEnsure(){if(G.w)return G.w;if(G.loading)return G.loading;
 G.loading=(async()=>{const file=await modelFile();
  const fromFile=location.protocol==='file:',custom=/^https?:\/\//i.test(CFG.engine);
  const tries=custom?[CFG.engine.replace(/\/?$/,'/')]:fromFile?[CDN]:[new URL(CFG.engine.replace(/\/?$/,'/'),location.href).href,CDN];
  let mod=null,base='';
  for(const b of tries){try{mod=await import(b+'index.js');base=b;break}catch(e){console.warn('Engine not at',b,e)}}
  if(!mod)throw new Error(fromFile?'Couldn’t download the AI engine. Check your internet connection and try again.':`Engine not found at ${CFG.engine}, and the online copy couldn’t be reached.`);
  let paths={default:base+'wasm/wllama.wasm'};
  if(base===CDN){try{const c=(await import(CDN+'wasm-from-cdn.js')).default;if(c)paths=c}catch(e){}}
  const where=base===CDN?' (engine from jsDelivr, model from your disk)':'',t0=Date.now();
  const tick=()=>{const s=Math.round((Date.now()-t0)/1000);status(`Loading ${file.name}${where}… ${s} s`+(s>=120?`\nThis is taking unusually long. Press Ctrl+Shift+J and look for red errors in the Console.${fromFile?' Pages opened by double-click often can’t run the engine; use the web address (GitHub Pages) instead.':''}`:''),s>=120?'err':'load')};
  tick();const wd=setInterval(tick,3000);
  try{const w=new mod.Wllama(paths,mod.LoggerWithoutDebug?{logger:mod.LoggerWithoutDebug}:{});
   await w.loadModel([file],{n_ctx:+CFG.ctx,n_gpu_layers:CFG.gpu?999:0});
   G.w=w;clearInterval(wd);status(`✓ ${file.name} ready (${Math.round((Date.now()-t0)/1000)} s)`,'ok');ui();return w}
  finally{clearInterval(wd)}})();
 try{return await G.loading}catch(e){G.loading=null;status('⚠ '+(e.message||e),'err');throw e}}
async function ggufGen(messages,o){const w=await ggufEnsure(),req={messages,max_tokens:o.max_tokens||900,temperature:.6,top_k:40,top_p:.9};
 try{const it=await w.createChatCompletion({...req,stream:true});
  if(it&&it[Symbol.asyncIterator]){let s='';for await(const ch of it){s+=ch?.choices?.[0]?.delta?.content||'';o.onToken?.(s)}return s}
  return it?.choices?.[0]?.message?.content||''}
 catch(e){const r=await w.createChatCompletion(req);return r?.choices?.[0]?.message?.content||''}}
async function ollamaGen(messages,o){let r;
 try{r=await fetch(CFG.url.replace(/\/$/,'')+'/api/chat',{method:'POST',body:JSON.stringify({model:CFG.model,messages,stream:true,options:{temperature:.6,num_ctx:+CFG.ctx,num_predict:o.max_tokens||900}})})}
 catch(e){throw new Error('Can’t reach Ollama at '+CFG.url+'. Is it running? If so, set OLLAMA_ORIGINS=* and restart it.')}
 if(!r.ok)throw new Error(`Ollama error ${r.status}${r.status===404?` (run: ollama pull ${CFG.model})`:''}`);
 const rd=r.body.getReader(),dec=new TextDecoder();let buf='',s='';
 for(;;){const{done,value}=await rd.read();if(done)break;buf+=dec.decode(value,{stream:true});let i;
  while((i=buf.indexOf('\n'))>=0){const line=buf.slice(0,i).trim();buf=buf.slice(i+1);if(line)try{s+=JSON.parse(line).message?.content||'';o.onToken?.(s)}catch(_){}}}
 return s}
async function generate(messages,o={}){if(CFG.mode==='online')return onlineGen(messages,o);if(CFG.mode==='gguf')return ggufGen(messages,o);if(CFG.mode==='ollama')return ollamaGen(messages,o);throw new Error('No model engine selected')}

/* ================= DESIGN MODE (online models design every slide) ================= */
const SYS_DESIGN=`You are DocForge's lead presentation designer. You design complete, polished slide decks on a 960×540 pixel canvas and return them as JSON.

DESIGN GOALS
- It must look professionally designed, not like a default template: strong visual hierarchy, generous whitespace, a clear grid with 48–64px margins, and deliberate alignment.
- Build a cohesive visual identity: one color palette, one heading font, one body font, and a recurring motif used on every slide (for example a colored side band, corner shapes, thin accent rules, numbered circles, overlapping cards, a bold color block, or large faded shapes).
- Vary the composition from slide to slide (split screens, card grids, big-number stats, timelines with connected dots, process steps with chevrons, quotes, image-led slides, full-color section divider slides) while keeping the same identity.
- Readability: body text 16–24px, titles 32–60px, at most about 6 bullets per slide, and high contrast between text and whatever is behind it. Text must fit its box: allow about 0.55 × font size of width per character and 1.2–1.4 × font size per line.
- Keep elements inside the canvas unless a shape deliberately bleeds off the edge. Never overlap text with other text.
- List elements back to front: background shapes first, text last.

ELEMENTS
- Text: {"type":"text","x":0,"y":0,"w":0,"h":0,"text":"…","size":20,"bold":false,"italic":false,"font":"head|body","color":"@fg","align":"left|center|right","valign":"top|middle|bottom","bullets":false,"lineHeight":1.3}. Use \\n between lines or bullets.
- Shape: {"type":"shape","shape":"rect|roundRect|ellipse|triangle|diamond|pentagon|hexagon|octagon|star|burst|heart|arrow|chevron|bubble|cloud|bolt|plus|ring|para|blob","x":0,"y":0,"w":0,"h":0,"fill":"@accent","opacity":1,"outline":null,"outlineWidth":0}. A shape may also carry "text","size","bold","color","align" to act as a label, badge, numbered circle or button.
- Image placeholder: {"type":"image","x":0,"y":0,"w":0,"h":0,"label":"short description of the ideal picture"}. The user fills these in later.

COLORS
- Prefer roles so the user can recolor the deck later: "@bg", "@surface", "@fg", "@muted", "@accent", "@accent2", "@on" (text placed on accent). Use hex like "#1a2b3c" only when a role cannot work.

FONTS
- Choose from: Arial, Verdana, Tahoma, Trebuchet MS, Georgia, Times New Roman, Courier New.

OUTPUT
Return ONLY one JSON object, with no markdown fences and no commentary:
{"title":"…","theme":{"name":"…","bg":"#…","surface":"#…","fg":"#…","muted":"#…","accent":"#…","accent2":"#…","headFont":"…","bodyFont":"…"},"slides":[{"bg":"@bg","elements":[…]}]}`;
const ROLE=/^@(bg|surface|fg|muted|accent|accent2|on)$/,HEXC=/^#([0-9a-f]{3}|[0-9a-f]{6})$/i;
function colorV(v,def){if(v===null||v===undefined)return def;v=String(v).trim();if(ROLE.test(v)||HEXC.test(v))return v;
 if(/^(bg|surface|fg|muted|accent|accent2|on)$/.test(v))return'@'+v;if(/^(none|transparent)$/i.test(v))return null;return def}
const SALIAS={circle:'ellipse',oval:'ellipse',rounded:'roundRect',roundrect:'roundRect','rounded rectangle':'roundRect',roundedrect:'roundRect',square:'rect',rectangle:'rect',line:'rect',bar:'rect',
 badge:'burst',seal:'burst',starburst:'burst',speech:'bubble',callout:'bubble','arrow-right':'arrow',rightarrow:'arrow',parallelogram:'para',donut:'ring',lightning:'bolt',cross:'plus'};
function fitText(o){const pad=(o.pad||0)*2,cw=o.b?.57:.53,w=Math.max(10,o.w-pad-(o.bul?o.sz*1.1:0)),lhm=o.lh||1.2;
 const need=sz=>{const cpl=Math.max(1,w/(sz*cw));let lines=0,paras=0;for(const p of String(o.text).split('\n')){lines+=Math.max(1,Math.ceil(p.length/cpl));paras++}return lines*sz*lhm+(o.bul?paras*sz*.35:0)+pad};
 let sz=o.sz;while(sz>11&&need(sz)>o.h)sz--;o.sz=sz;const n=need(sz);if(n>o.h)o.h=Math.round(Math.min(Math.max(o.h,540-o.y),n));return o}
function mkEl(e,t){if(!e||typeof e!=='object')return null;const type=String(e.type||'').toLowerCase();
 let x=clamp(num(e.x,60),-200,950),y=clamp(num(e.y,60),-200,530),w=clamp(num(e.w,200),2,1360),h=clamp(num(e.h,60),2,940);x=Math.round(x);y=Math.round(y);w=Math.round(w);h=Math.round(h);
 if(/^(image|img|photo|picture)$/.test(type))return phImg(clamp(x,-50,940),clamp(y,-50,520),Math.max(40,w),Math.max(30,h),e.label||e.alt||e.description);
 const txt=e.text!=null?String(e.text).replace(/\r/g,'').replace(/\\n/g,'\n').slice(0,1500):'';
 const AL={left:'l',center:'c',centre:'c',right:'r',l:'l',c:'c',r:'r'},VA={top:'t',middle:'m',center:'m',bottom:'b',t:'t',m:'m',b:'b'};
 const tp={sz:Math.round(clamp(num(e.size??e.fontSize,20),10,120)),b:e.bold?1:0,i:e.italic?1:0,al:AL[String(e.align||'').toLowerCase()]||'l',f:/^head/i.test(String(e.font||''))?'head':'body',
  bul:e.bullets?1:0,lh:clamp(num(e.lineHeight,e.bullets?1.35:1.2),.9,2.2),pad:Math.round(clamp(num(e.padding,0),0,60))};
 const va=VA[String(e.valign||'').toLowerCase()];
 if(type==='shape'){const nm=String(e.shape||'rect'),key=D.SHAPES[nm]?nm:(SALIAS[nm.toLowerCase()]||'rect');
  const fill=e.fill===null||/^(none|transparent)$/i.test(String(e.fill))?null:colorV(e.fill,'@accent'),ln=e.outline&&!/^(none|transparent)$/i.test(String(e.outline))?colorV(e.outline,'@accent'):null;
  const o=D.S_(key,x,y,w,h,fill,{op:clamp(num(e.opacity,1),0,1),ln,lw:ln?Math.round(clamp(num(e.outlineWidth,2),0,30)):0});
  if(txt.trim()){Object.assign(o,{text:txt,...tp,va:va||'m',pad:tp.pad||Math.round(Math.min(w,h)*.08),c:colorV(e.color,fill==='@accent'||fill==='@accent2'?'@on':'@fg')});fitText(o)}
  return o}
 if(!txt.trim())return null;
 return fitText(D.T_(txt,x,y,w,h,{...tp,va:va||'t',c:colorV(e.color,'@fg'),op:clamp(num(e.opacity,1),0,1)}))}
function themeFromDesign(th){if(!th||typeof th!=='object')return null;const hx=v=>HEXC.test(String(v||'').trim())?String(v).trim():null;
 const bg=hx(th.bg),accent=hx(th.accent);if(!bg||!accent)return null;const dark=D.lum(bg)<.5;
 let fg=hx(th.fg)||(dark?'#f8fafc':'#111827');if(Math.abs(D.lum(fg)-D.lum(bg))<.45)fg=dark?'#f8fafc':'#111827';
 let muted=hx(th.muted)||D.mix(fg,bg,.4);if(Math.abs(D.lum(muted)-D.lum(bg))<.22)muted=D.mix(fg,bg,.35);
 const fnt=f=>{f=String(f||'');const hit=D.FONTS.find(x=>x.toLowerCase()===f.toLowerCase());if(hit)return hit;
  return/mono|code|courier/i.test(f)?'Courier New':/trebuchet/i.test(f)?'Trebuchet MS':/verdana/i.test(f)?'Verdana':/tahoma/i.test(f)?'Tahoma':/times/i.test(f)?'Times New Roman':(/serif|garamond|playfair|merriweather|georgia|lora|baskerville/i.test(f)&&!/sans/i.test(f))?'Georgia':'Arial'};
 return{name:String(th.name||'AI Design').slice(0,24),bg,surface:hx(th.surface)||D.mix(bg,fg,.07),fg,muted,accent,accent2:hx(th.accent2)||D.mix(accent,fg,.3),head:fnt(th.headFont),font:fnt(th.bodyFont),deco:'none',key:'ai'}}
function parseJSON(s){s=String(s).replace(/^\s*```(?:json)?\s*/i,'').replace(/```\s*$/,'');const a=s.indexOf('{'),b=s.lastIndexOf('}');if(a<0||b<a)return null;const body=s.slice(a,b+1);
 for(const c of[body,body.replace(/,\s*([}\]])/g,'$1')]){try{return JSON.parse(c)}catch(_){}}
 let i=s.length;const src=s.slice(a);i=src.length;for(let k=0;k<120;k++){i=src.lastIndexOf('}',i-1);if(i<0)break;for(const tail of[']}',']}]}']){try{const o=JSON.parse(src.slice(0,i+1)+tail);if(o&&Array.isArray(o.slides)&&o.slides.length)return o}catch(_){}}}
 return null}
function buildFromDesign(d){const theme=themeFromDesign(d.theme)||{...THEMES.modern,key:'modern'};
 const slides=(Array.isArray(d.slides)?d.slides:[]).slice(0,30).map(s=>({id:D.uid(),bg:colorV(s&&s.bg,'@bg')||'@bg',els:(Array.isArray(s&&s.elements)?s.elements:[]).slice(0,45).map(e=>mkEl(e,theme)).filter(Boolean)})).filter(s=>s.els.length);
 return{title:typeof d.title==='string'?d.title.trim().slice(0,120):'',theme,slides,hasImg:slides.some(s=>s.els.some(e=>e.tag==='ph'))}}
async function aiDesign({req,n,imgs,content}){const m=bot(`🎨 Designing with ${engName()}…`),t0=Date.now(),sec=()=>Math.round((Date.now()-t0)/1000);
 const user=content
  ?`Redesign this existing deck with a fresh, cohesive, professional visual design. Keep all of its content (you may tighten wording, but keep the facts). Use exactly ${n} slides.${imgs?' The deck has photos: include image placeholders where pictures belong.':''}\n\nCONTENT:\n${content}`
  :`Request: ${req}\n\nDesign exactly ${n} slides, including a title slide${n>=6?', an overview or agenda slide':''} and a closing slide.\n${imgs?'The user wants places for pictures: include image placeholders on most slides, each with a label describing the ideal picture.':'Use image placeholders only where a picture clearly helps.'}\nIf the request asks for a template, use reusable [bracketed] placeholder text; otherwise write real, specific content.`;
 try{const out=await generate([{role:'system',content:SYS_DESIGN},{role:'user',content:user}],{max_tokens:Math.min(32000,3000+n*1500),exact:true,
   onToken:s=>{const k=(s.match(/"elements"\s*:/g)||[]).length;m.textContent=`🎨 Designing with ${engName()}… ${k?`slide ${Math.min(k,n)} of ${n}`:'planning the look'} · ${sec()} s`}});
  const d=parseJSON(out);if(!d)throw new Error('The design came back in an unreadable format.');
  const r=buildFromDesign(d);if(!r.slides.length)throw new Error('The design had no usable slides.');
  m.textContent=`🎨 ${engName()} designed ${r.slides.length} slides in ${sec()} s.`;return r}
 catch(e){m.textContent='⚠ Design mode failed: '+(e.message||e)+' Using the standard layouts instead.';return null}}
async function aiRedesign(){const P=D.P;if(!P||P.type!=='slides')return'';const o=D.extractSecs(P),pics=realPics(P);
 const content=`Title: ${o.title}\nSubtitle: ${o.sub}\n`+o.secs.map(s=>`## ${s.t}\n${s.p?s.p+'\n':''}${s.b.map(b=>'- '+b).join('\n')}`).join('\n');
 const d=await aiDesign({content,n:Math.max(3,P.slides.length),imgs:pics.length>0||!!P.imgDeck});
 if(!d){if(P.imgDeck)return imageRedesign();D.redesign();return'Used the standard redesign instead.'}
 const placed=await placePics(d.slides,pics);
 P.theme=d.theme;P.slides=d.slides;P.aiDesign=1;if(d.hasImg||pics.length)P.imgDeck=1;D.cs=0;D.sel=null;D.commit();
 return`Redesigned ${P.slides.length} slides with a new “${P.theme.name}” look${placed?`, keeping ${placed} of your pictures`:''}.${pics.length>placed?` ${pics.length-placed} picture(s) didn’t fit; Ctrl+Z brings them back.`:''} Ctrl+Z to undo.`}

/* ================= Prompting (outline modes) ================= */
const PH=/<[^>]*>|\bmax(imum)? \d+ words\b|\bunder \d+ words\b/i;
const CHATTY=/^(here|sure|okay|ok|certainly|these|the following|below|note)\b/i;
const cleanLine=s=>s.replace(/\*\*|__|`/g,'').replace(/^\s*(?:[-*•]+|\d+[.):]|#+)\s*/,'').replace(/^(title|section|summary|text|sentence|bullet)\s*\d*\s*:\s*/i,'').replace(/^["'“]+|["'”]+$/g,'').trim();
function listOf(out){const seen=new Set();return String(out).split(/\r?\n/).map(cleanLine).map(s=>s.replace(/[:.]+$/,'').trim())
 .filter(s=>s&&s.length<=60&&!PH.test(s)&&!CHATTY.test(s)&&!seen.has(s.toLowerCase())&&seen.add(s.toLowerCase()))}
function sectionOf(out,t){let p='',b=[];
 for(const raw of String(out).split(/\r?\n/)){const l=raw.trim();if(!l||PH.test(l)||/^#/.test(l))continue;
  if(/^(?:[-*•]|\d+[.)])\s+/.test(l)){const x=cleanLine(l);if(x)b.push(x)}
  else if(!CHATTY.test(l)){const x=cleanLine(l);if(x&&x.toLowerCase()!==t.toLowerCase())p+=(p?' ':'')+x}}
 b=b.slice(0,5);
 if(!b.length&&p){const ss=p.match(/[^.!?]+[.!?]+/g)||[p];if(ss.length>2){b=ss.slice(1,4).map(s=>s.trim());p=ss[0].trim()}}
 return{t,p:p.slice(0,400),b}}
function parseLLM(txt){let title='',sub='',cur=null;const secs=[],clean=s=>s.replace(/\*\*|__|`/g,'').replace(/^["']|["']$/g,'').trim();
 for(const raw of String(txt).split(/\r?\n/)){const l=raw.trim();if(!l||PH.test(l))continue;let m;
  if(m=l.match(/^\**title\**\s*:\s*(.+)/i)){title=clean(m[1]);continue}
  if(m=l.match(/^\**subtitle\**\s*:\s*(.+)/i)){sub=clean(m[1]);continue}
  if(m=l.match(/^(?:#{1,4}\s*|(?:slide|section)\s*\d+\s*[:.\-–]\s*)(.+)/i)){const t=clean(m[1]).replace(/^(?:slide|section)\s*\d+\s*[:.\-–]\s*/i,'');if(!title&&/^#\s/.test(l)){title=t;continue}cur={t,p:'',b:[]};secs.push(cur);continue}
  if(m=l.match(/^\**(?:text|summary|description)\**\s*:\s*(.+)/i)){if(cur)cur.p+=(cur.p?' ':'')+clean(m[1]);continue}
  if(m=l.match(/^(?:[-*•]|\d+[.)])\s+(.+)/)){if(!cur){cur={t:'Overview',p:'',b:[]};secs.push(cur)}cur.b.push(clean(m[1]));continue}
  if(cur&&!CHATTY.test(l)&&!/^\(repeat/i.test(l))cur.p+=(cur.p?' ':'')+clean(l)}
 secs.forEach(s=>{s.b=s.b.filter(Boolean).slice(0,6);if(s.p.length>500)s.p=s.p.slice(0,500)});
 return{title,sub,secs:secs.filter(s=>s.t&&(s.p||s.b.length))}}
const SYS_ONLINE=kind=>`You are DocForge, an expert writer of ${kind==='doc'?'documents':'slide presentations'}. Write specific, accurate, engaging content tailored to the request's audience, tone and purpose. ${kind==='doc'?'Each section has a 2-4 sentence paragraph plus 3-5 bullet points.':'Each slide has one short sentence plus 3-5 concise bullet points of under 12 words each.'}
If the request asks for a template, write reusable example content with clear [bracketed] spots the user can replace, and make each section a different, useful kind of slide.
The app handles layout, theme and image placeholders itself, so write only text.
Reply with plain text only, no markdown bold and no commentary, in exactly this layout:
TITLE: the title
SUBTITLE: one short line
## first section title
TEXT: the paragraph or sentence
- a bullet point
- a bullet point
- a bullet point
Then repeat the ## block for every remaining section.`;
async function onlineOutline(req,kind,n){const m=bot(`🌐 Writing with ${engName()}…`),t0=Date.now(),sec=()=>Math.round((Date.now()-t0)/1000);
 try{const out=await generate([{role:'system',content:SYS_ONLINE(kind)},{role:'user',content:`Request: ${req}\nWrite exactly ${n} section${n>1?'s':''}.`}],
   {max_tokens:400+n*250,onToken:s=>{m.textContent=`🌐 Writing with ${engName()}… ${sec()} s · ${s.length} characters`}});
  const o=parseLLM(out);if(!o.secs.length)throw new Error('The reply had no usable sections.');
  m.textContent=`🌐 ${engName()} wrote ${o.secs.length} section${o.secs.length>1?'s':''} in ${sec()} s.`;return o}
 catch(e){m.textContent='⚠ '+(e.message||e)+' Used the built-in engine instead.';return null}}
async function llmOutline(topic,kind,n,l,ctx){const g=genreOf(l||topic.toLowerCase()),label=kind==='doc'?'document':g==='generic'?'presentation':GENRES[g].sub.toLowerCase(),about=ctx||topic;
 const m=bot(`🧠 Planning with ${engName()}…`),t0=Date.now(),sec=()=>Math.round((Date.now()-t0)/1000);
 try{let titles=[];
  if(n>1){const out=await generate([{role:'system',content:'You make outlines. Reply with only the list: one title per line. No numbers, no extra words.'},
    {role:'user',content:`List ${n} short section titles (2 to 5 words each) for a ${label} about "${topic}"${ctx?` (part of "${ctx}")`:''}.`}],
    {max_tokens:16*n+40,onToken:()=>{m.textContent=`🧠 Planning sections… ${sec()} s`}});
   titles=listOf(out).slice(0,n)}
  else titles=[toTitle(topic)];
  if(titles.length<Math.min(2,n))titles=templateSecs(g,topic,n).map(s=>s.t);
  const secs=[];
  for(let i=0;i<titles.length;i++){const t=titles[i];m.textContent=`🧠 Writing ${i+1} of ${titles.length}: “${t}”… ${sec()} s`;
   const out=await generate([{role:'system',content:'You write clear, specific, accurate content. Reply with only the requested text. No headings, no introduction.'},
    {role:'user',content:`This is part of a ${label} about "${about}".\nSection: ${t}\nWrite ${kind==='doc'?'2 or 3 sentences':'one short sentence'} about this section. Then write 3 bullet points. Start each bullet with "- " and keep it under 12 words.`}],
    {max_tokens:kind==='doc'?260:150,onToken:()=>{m.textContent=`🧠 Writing ${i+1} of ${titles.length}: “${t}”… ${sec()} s`}});
   const s=sectionOf(out,t);if(!s.p&&!s.b.length)s.b=[`What ${t.toLowerCase()} means for ${about}`,'Key facts to know','Why it matters'];
   secs.push(s)}
  m.textContent=`🧠 ${engName()} wrote ${secs.length} section${secs.length>1?'s':''} in ${sec()} s.`;return{secs}}
 catch(e){m.textContent='⚠ '+(e.message||e)+' Used the built-in engine instead.';return null}}
function writeOutline(topic,kind,n,l,req,ctx){
 if(CFG.mode==='online')return onlineOutline(ctx?`${req} (new ${kind==='doc'?'section(s)':'slide(s)'} to add to an existing ${kind==='doc'?'document':'deck'} titled "${ctx}")`:req,kind,n);
 return llmOutline(topic,kind,n,l,ctx)}
async function chatAnswer(v){const m=bot('…');
 try{const out=await generate([{role:'system',content:'You are the assistant inside DocForge, a slides and docs designer. Answer briefly (under 120 words). If the user wants a deck or document, suggest phrasing like “make a deck about …”.'},{role:'user',content:v}],{max_tokens:300,onToken:s=>{m.textContent=s}});m.textContent=out.trim()||'(no answer)'}
 catch(e){m.textContent='⚠ '+(e.message||e)}}

/* ================= Create ================= */
async function create(v){let text=v.trim(),cmd=text;const lines=text.split('\n').filter(x=>x.trim()),multi=lines.length>=3;
 if(multi){if(/\b(make|create|turn|convert|build|design|generate|write|into|from)\b/i.test(lines[0])&&lines[0].length<140){cmd=lines[0];text=lines.slice(1).join('\n')}else cmd=''}
 const l=cmd.toLowerCase(),kind=DOCW.test(l)&&!DECKW.test(l)?'doc':'slides',tk=themeFrom(l)||(kind==='doc'?'corporate':'modern'),
  nm=l.match(/(\d+)\s*-?\s*(?:slides?|pages?|sections?|parts?)/),n=nm?Math.max(1,Math.min(30,+nm[1])):null,g=genreOf(l),
  imgs=kind==='slides'&&IMGW.test(l);
 /* Design mode: online models design the whole deck */
 if(CFG.mode==='online'&&kind==='slides'){
  const want=n||(multi?Math.min(14,Math.max(5,parseOutline(text).secs.length+2)):8);
  const d=await aiDesign({req:v,n:want,imgs});
  if(d){const guess=multi?(parseOutline(text).title||'Untitled'):toTitle(topicOf(v));const p=D.newProject('slides',d.title||guess,tk);
   p.theme=d.theme;p.slides=d.slides;p.aiDesign=1;if(d.hasImg)p.imgDeck=1;D.addProject(p);
   bot(`✅ Designed “${p.name}”: ${p.slides.length} slides with a custom “${p.theme.name}” look.`
    +(d.hasImg?'\n🖼 Double-click any gray “Add image” box to drop in a picture (its label suggests what belongs there). In Google Slides, right-click a box → Replace image.':'')
    +'\nEverything is editable: drag things, double-click text, or recolor the whole deck in the 🎨 Design tab. Click ✦ Redesign for a completely different look. AI can get facts wrong, so check the content.');return}}
 let title,sub='',secs;
 if(multi){const o=parseOutline(text);title=o.title||'Untitled';secs=o.secs}
 else{let topic=topicOf(v);
  if(g==='template'&&!EXPLICIT.test(cleanReq(v)))topic=`${themeFrom(l)?THEMES[tk].name+' ':''}${kind==='doc'?'Document':'Presentation'} Template`;
  title=toTitle(topic);const total=n||8,count=kind==='slides'?Math.max(1,total-2-(total>=7?1:0)):(n||GENRES[g].s.length);
  sub=GENRES[g].sub+(kind==='doc'?' · '+new Date().toLocaleDateString(undefined,{month:'long',day:'numeric',year:'numeric'}):'');
  if(useLLM()){const o=await writeOutline(topic,kind,count,l,v);if(o){secs=o.secs.slice(0,count);if(o.title)title=o.title;if(o.sub)sub=o.sub}}
  if(!secs)secs=templateSecs(g,topic,count)}
 if(!secs.length)secs=[{t:'Overview',p:'',b:['Add your first point']}];
 const p=D.newProject(kind,title,tk),agenda=n?n>=7:secs.length>=4;
 if(kind==='slides'){if(imgs){p.slides=buildImageDeck(title,sub,D.normSecs(secs),p.theme,0,agenda);p.imgDeck=1}else p.slides=D.buildDeck(title,sub,D.normSecs(secs),p.theme,0,agenda)}
 else p.blocks=D.buildDoc(title,sub,secs);
 D.addProject(p);
 bot(`✅ Created “${title}”: ${kind==='slides'?p.slides.length+' slides':secs.length+' sections'}, ${p.theme.name} theme.`
  +(imgs?'\n🖼 Double-click any gray “Add image” box to drop in a picture. In Google Slides, right-click a box → Replace image.':'')
  +(useLLM()?' AI can get facts wrong, so check the content.':g==='template'?' Replace the [bracketed] text with your own.':' (Template text. Pick an AI engine under 🧠 Engine for written content, or an Online model for full custom design.)')
  +`\nTry: “make it yellow”, “add some modern design elements”, “add a slide about …”, “redesign”, or Export ▸ ${kind==='slides'?'.pptx':'.docx'}.`)}

/* ================= Edits ================= */
const DECOS=['blobs','dots','bar','neon','frame','line'],DNAME={blobs:'soft blob',dots:'playful dot',bar:'side bar',neon:'neon line',frame:'elegant frame',line:'minimal line'};
function decorate(style,one,hexc){const P=D.P,t=P.theme,cur=t.deco||'none';
 if(!style||(style===cur&&style!=='none'))style=DECOS[(DECOS.indexOf(cur)+1)%DECOS.length];
 const sig=e=>[e.s,e.x,e.y,e.w,e.h].join('|'),old=new Set([...D.deco(t,'title'),...D.deco(t,'content')].map(sig)),nt={...t,deco:style},last=P.slides.length-1;
 (one?[D.cs]:P.slides.map((_,i)=>i)).forEach(i=>{const s=P.slides[i];
  s.els=s.els.filter(e=>e.tag!=='deco'&&!(e.k==='shape'&&!e.text&&old.has(sig(e))));
  const add=D.deco(nt,i===0||i===last?'title':'content').map(e=>{e.tag='deco';if(hexc){if(e.fill)e.fill=e.fill==='@accent2'?D.mix(hexc,'#ffffff',.4):hexc;if(e.ln)e.ln=hexc}return e});
  s.els.unshift(...add)});
 if(!one)t.deco=style;D.sel=null;D.commit();
 return style==='none'?`Removed the decorations${one?' from this slide':''}.`:`Added ${DNAME[style]} decorations to ${one?'this slide':'every slide'}. Say it again for a different style, or Ctrl+Z to undo.`}
async function addSections(topic,cnt,l){const P=D.P,S=P.type==='slides',t=P.theme;
 if(S){const sp=k=>{P.slides.splice(D.cs+1,0,D.makeSlide(k));D.cs=D.cs+1;D.sel=null;D.commit();return`Added a${k==='agenda'?'n':''} ${k} slide.`};
  if(/\bagenda\b/.test(l))return sp('agenda');if(/\b(thank|closing|ending|final)\b/.test(l))return sp('closing');if(/\btitle slide\b/.test(l))return sp('title');if(/\b(blank|empty)\b/.test(l))return sp('blank')}
 topic=topic||'New Section';let secs=null;
 if(useLLM()){const o=await writeOutline(topic,P.type,cnt,l,`${cnt} ${P.type==='doc'?'section':'slide'}${cnt>1?'s':''} about ${topic}`,P.name);if(o)secs=o.secs.slice(0,cnt)}
 if(!secs)secs=cnt>1?templateSecs(genreOf(topic.toLowerCase()),topic,cnt):[topicSec(topic)];
 if(S){const force=/\bquote\b/.test(l)?'quote':/\b(two[- ]col\w*|comparison|compare|versus|vs)\b/.test(l)?'twocol':/\b(cards?|steps?)\b/.test(l)?'cards':/\bsplit\b/.test(l)?'split':null,
   withImg=!force&&(P.imgDeck||IMGW.test(l));
  const news=D.normSecs(secs).map((s,i)=>{if(withImg&&s.b.length&&s.b.length<=5)return LAYX[(P.slides.length+i)%2?'imgLeft':'imgRight'](s,t);
   const L=force||D.pickLayout(s,P.slides.length+i,P.v||0);if(L==='quote'&&!s.p)s.p=s.b.join('. ');if(L==='cards'){s.b=s.b.slice(0,3);while(s.b.length<3)s.b.push('Add a point')}return D.LAY[L](s,t)});
  P.slides.splice(D.cs+1,0,...news);D.cs=D.cs+1;D.sel=null;D.commit();return`Added ${news.length} slide${news.length>1?'s':''} about “${topic}”.`}
 P.blocks.push(...D.secsToBlocks(secs));D.commit();return`Added ${secs.length} section${secs.length>1?'s':''} about “${topic}”.`}
function addFromText(v,l){const tm=v.match(/\b(?:about|on|for|called|titled|named|regarding)\s+["“]?(.+?)["”]?\s*$/i)||v.match(/:\s*(.+)$/),nm=l.match(/\b(\d+|one|two|three|four|five|six)\s+(?:more\s+|new\s+)?(?:slides|sections|pages)/);
 return addSections(tm?tm[1].replace(/[.!]+$/,''):'',nm?Math.min(10,+nm[1]||WORDN[nm[1]]):1,l)}
async function rewrite(v,l){const P=D.P;if(P.type!=='slides')return'Rewriting works on slides. In docs, edit the text directly or say “add a section about …”.';
 const sl=P.slides[D.cs],s=D.extractSecs({type:'slides',slides:[{els:[]},sl]}).secs[0];if(!s)return'This slide has no text to rewrite.';let ns=null;
 if(useLLM()){const m=bot(`${CFG.mode==='online'?'🌐':'🧠'} Rewriting slide ${D.cs+1}…`);
  try{const out=await generate([{role:'system',content:'You rewrite presentation slides. Reply with only the new text: one short sentence, then 3 to 5 bullet points. Start each bullet with "- ".'},
    {role:'user',content:`Instruction: ${v}\nDeck: ${P.name}\nSlide title: ${s.t}\nCurrent text: ${s.p}\n${s.b.map(b=>'- '+b).join('\n')}`}],{max_tokens:250});
   ns=sectionOf(out,s.t);if(!ns.p&&!ns.b.length)ns=null;m.textContent=ns?'✓ Done.':'⚠ The reply couldn’t be used.'}catch(e){m.textContent='⚠ '+(e.message||e)}}
 if(!ns&&/\b(shorten|condense|simplify|summari[sz]e|shorter|trim)\b/.test(l))ns={t:s.t,p:(s.p.match(/^[^.!?]+[.!?]/)||[s.p])[0],b:s.b.slice(0,3).map(b=>b.split(/[,;—–]/)[0].trim())};
 if(!ns)return useLLM()?'':'Rewriting needs an AI engine (🧠 Engine below). The built-in engine can still “shorten this slide”.';
 const i=D.cs,imgs=sl.els.filter(e=>e.k==='img'),n2=D.normSecs([ns])[0];P.slides[i]=D.LAY[D.pickLayout(n2,i,P.v||0)](n2,P.theme);P.slides[i].els.push(...imgs);D.sel=null;D.commit();return`Rewrote slide ${i+1}.`}
function convert(to){const P=D.P,o=D.extractSecs(P),np=D.newProject(to,`${P.name} (${to==='slides'?'slides':'doc'})`,P.theme.key);np.theme={...P.theme};
 if(to==='slides')np.slides=D.buildDeck(o.title,o.sub,D.normSecs(o.secs),np.theme);else np.blocks=D.buildDoc(o.title,o.sub,o.secs);D.addProject(np)}
function slideNumbers(on){const P=D.P;P.slides.forEach((s,i)=>{s.els=s.els.filter(e=>e.tag!=='num');if(on&&i>0)s.els.push(D.T_(String(i+1),860,500,60,24,{sz:12,c:'@muted',al:'r',tag:'num'}))});D.commit()}
function scaleText(f,titles){const P=D.P;if(P.type==='doc'){P.fs=Math.max(.7,Math.min(1.6,(P.fs||1)*f));D.commit();return}
 P.slides.forEach(s=>s.els.forEach(e=>{if((e.k==='text'||e.text)&&(!titles||e.f==='head'))e.sz=Math.max(8,Math.round((e.sz||20)*f))}));D.commit()}
async function edit(v,l){const P=D.P,S=P.type==='slides';let m;
 if(/^undo\b/.test(l)){document.getElementById('bUndo').click();return'Undone.'}
 if(/^redo\b/.test(l)){document.getElementById('bRedo').click();return'Redone.'}
 if(m=v.match(/\brename\b.*?\bto\s+["“]?(.+?)["”]?\s*$/i)){P.name=m[1];D.commit();D.renderAll();return`Renamed to “${m[1]}”.`}
 if(/\b(convert|turn|change|transform)\b.*\b(into|to)\b/.test(l)&&(DECKW.test(l)||DOCW.test(l))){const to=DECKW.test(l)?'slides':'doc';if(to===P.type)return`It’s already a ${to==='slides'?'deck':'document'}.`;convert(to);return`Converted into a new ${to==='slides'?'slide deck':'document'} (the original is kept).`}
 if(S&&/\b(present|slideshow|play)\b/.test(l)){D.present();return'Presenting. Use ← → to move, Esc to exit.'}
 if(/\b(export|download|save as)\b/.test(l)){const id=/pdf/.test(l)?'pdf':/png|image/.test(l)?'png':/html/.test(l)?'html':/markdown|\bmd\b/.test(l)?'md':S?'pptx':'docx';
  if(!D.exportAs)return'Exporting needs docforge-io.js (Part 2).';return await D.exportAs(id)?`Exporting ${id.toUpperCase()}…`:`${id.toUpperCase()} isn’t available for this project type.`}
 if(S&&/\b(redesign|re-?design|re-?layout|shuffle|new design|new look|different (layout|look|design)|remix)\b/.test(l)){if(CFG.mode==='online')return aiRedesign();if(P.imgDeck)return imageRedesign();D.redesign();return'Re-laid out every slide with a fresh design (Ctrl+Z to undo).'}
 if(/\b(rewrite|improve|polish|expand|shorten|simplify|rephrase|reword|summari[sz]e|condense|trim)\b/.test(l)&&!/\b(add|new)\b/.test(l))return rewrite(v,l);
 if(/\bslide numbers?\b/.test(l)&&S){const on=!/\b(remove|delete|hide|no)\b/.test(l);slideNumbers(on);return on?'Added slide numbers.':'Removed slide numbers.'}
 if(S&&(/\b(image|picture|photo)\s*(placeholder|slot|box|space|area|spot|frame)s?\b/.test(l)||/\b(place|spot|space|room|area)s?\s+for\s+(an?\s+)?(image|picture|photo)s?\b/.test(l))){
  P.slides[D.cs].els.push(phImg(530,145,370,340));D.commit();return'Added an image placeholder to this slide. Drag it into place, then double-click it to choose a picture.'}
 if(S&&/\b(design elements?|decorations?|decorat\w*|graphics|visual elements?|flair|ornaments?|embellish\w*|shapes)\b/.test(l)&&!shapeKey(l)){
  const one=/\b(this|current) slide\b/.test(l);
  if(/\b(remove|delete|clear|without|hide|no)\b/.test(l))return decorate('none',one);
  const tk=themeFrom(l),dc=colorsIn(l)[0];return decorate(tk?THEMES[tk].deco:null,one,dc?.hex)}
 const c=colorsIn(l)[0];
 if(c){const verb=/^(please\s+)?(make|turn|change|set|paint|switch|color|colour)\b/.test(l)&&!DECKW.test(l)&&!DOCW.test(l)&&l.split(/\s+/).length<=7;
  const role=/\b(background|bg)\b/.test(l)?'bg':/\b(secondary|second accent|accent ?2)\b/.test(l)?'accent2':/\b(text|font|title) colou?r\b/.test(l)?'fg'
   :/\b(accent|primary|highlight|main colou?r|brand colou?r|colou?r|theme)\b/.test(l)?'accent':verb?(/white/.test(c.name)?'bg':/black/.test(c.name)?null:'accent'):null;
  const e=S&&D.sel&&P.slides[D.cs].els.find(x=>x.id===D.sel);
  if(e&&/\b(this|selected)\b/.test(l)&&role!=='bg'){if(e.k==='shape'&&!/\btext\b/.test(l))e.fill=c.hex;else e.c=c.hex;D.commit();return`Changed the selected element to ${c.name}.`}
  if(role){D.setThemeColor(role,c.hex);return`Set ${({bg:'background',accent2:'secondary accent',fg:'text color',accent:'accent color'})[role]} to ${c.name}.`}}
 const f=fontFrom(l);
 if(f&&/\b(font|typeface|type|heading|body|serif|sans|mono)\b/.test(l)){if(/\b(heading|title)s?\b/.test(l))P.theme.head=f;else if(/\bbody\b/.test(l))P.theme.font=f;else P.theme.head=P.theme.font=f;D.commit();return`Font set to ${f}.`}
 const th=themeFrom(l);
 if(th&&!/\b(add|insert|about|on)\b/.test(l)&&l.split(/\s+/).length<=10){D.applyTheme(th);return`Applied the ${THEMES[th].name} theme.`}
 if(/\b(add|insert|append|create|new)\b.*?\b(slides?|sections?|pages?|chapters?|parts?)\b/.test(l))return addFromText(v,l);
 if(/\b(delete|remove)\b/.test(l)){
  if(S){if(D.sel&&/\b(this|selected|element|shape|text|image)\b/.test(l)&&!/\bslide\b/.test(l)){D.delEl();return'Deleted.'}
   m=l.match(/slide\s*(\d+)/);const i=m?+m[1]-1:/\blast\b/.test(l)?P.slides.length-1:D.cs;if(!P.slides[i])return`There’s no slide ${i+1}.`;D.delSlide(i);return`Deleted slide ${i+1}.`}
  m=l.match(/section\s*(\d+)/);const hs=P.blocks.map((b,i)=>b.t==='h1'?i:-1).filter(i=>i>=0),k=m?+m[1]-1:/\blast\b/.test(l)?hs.length-1:-1;
  if(k<0||hs[k]==null)return'Say which section, e.g. “delete section 2” or “remove the last section”.';P.blocks.splice(hs[k],(hs[k+1]??P.blocks.length)-hs[k]);D.commit();return`Deleted section ${k+1}.`}
 if(S&&(m=l.match(/\bmove slide (\d+) to (?:position |slide )?(\d+)/))){D.moveSlide(+m[1]-1,+m[2]-1);return`Moved slide ${m[1]} to position ${m[2]}.`}
 if(S&&/\b(duplicate|copy) (this |the )?slide\b|^duplicate\b/.test(l)){D.dupSlide();return`Duplicated slide ${D.cs}.`}
 if(S&&(m=l.match(/\b(?:go to|show|open) slide (\d+)/))){D.goSlide(Math.max(0,Math.min(P.slides.length-1,+m[1]-1)));return''}
 if(/\b(bigger|larger|increase|enlarge)\b/.test(l)&&/\b(text|font|titles?|headings?|everything|words)\b/.test(l)){scaleText(1.12,/\b(titles?|headings?)\b/.test(l));return'Text is bigger.'}
 if(/\b(smaller|decrease|reduce|shrink)\b/.test(l)&&/\b(text|font|titles?|headings?|everything|words)\b/.test(l)){scaleText(.9,/\b(titles?|headings?)\b/.test(l));return'Text is smaller.'}
 if(S&&/\b(add|insert|put|place)\b/.test(l)){
  if(/\b(image|picture|photo|logo)\b/.test(l)){document.getElementById('imgFile').click();return'Choose an image to add.'}
  const k=shapeKey(l);if(k&&!/\b(png|transparent|export)\b/.test(l)){D.addShapeEl(k,c?c.hex:'@accent');return'Added a shape to slide '+(D.cs+1)+'.'}
  if(/\b(text|text ?box|title|heading|caption)\b/.test(l)){const tm=v.match(/["“](.+?)["”]/);D.addTextEl(tm?tm[1]:'New text');return'Added a text box. Double-click it to edit.'}}
 return null}

/* ================= Router ================= */
const HELP=`Here’s what I can do:
• Create: “8-slide pitch deck for a coffee subscription startup, dark”
• Templates with pictures: “10 slide modern template with places for images”
• Docs: “Write a project plan document for a community garden”
• Paste notes or an outline (3+ lines) and I’ll design it
• With an Online model, decks are fully custom-designed, and ✦ Redesign creates a whole new look
• Edit: “make it yellow”, “make it elegant”, “add some modern design elements”, “add an image placeholder”, “remove decorations”, “background navy”, “font serif”, “add a slide about pricing”, “delete slide 3”, “move slide 2 to 5”, “redesign”, “bigger text”, “add slide numbers”, “convert to doc”, “rename to Q3 Review”
• Pictures: double-click any image or gray “Add image” box to choose a picture
• With an AI engine: “rewrite this slide to be more persuasive”, or ask me anything
• Shapes: “gold badge that says NEW with shadow” opens Shape Studio
• Export: “export pptx”, “export pdf”`;
async function handle(v){const l=v.toLowerCase().trim(),words=l.split(/\s+/).length;
 if(/^(help|\?|what can you do|commands)\b/.test(l))return bot(HELP);
 if(v.trim().split('\n').filter(x=>x.trim()).length>=3)return create(v);
 const makeIt=/^(please\s+)?(make|turn|set)\s+(it|this|everything|the (deck|doc|slides?|document|title|text))\b/.test(l);
 const createVerb=/^(please\s+)?(can you\s+)?(could you\s+)?(i (need|want)( you)?( to)?\s+)?(make|create|build|design|generate|write|draft|prepare|give me|produce)\s+(me\s+)?(a|an|my|the|another|new|one|some|\d+)\b/.test(l);
 const single=D.P&&/^(please\s+)?(can you\s+)?(make|create|write|build|design|give me)\s+(me\s+)?(a|an|one|another|new|\d+ more)\s+(new\s+)?(slides?|sections?|pages?)\b/.test(l)&&!/\b(deck|presentation|slideshow|template)\b/.test(l);
 if(single){bot(await addFromText(v,l));return}
 if(createVerb&&!makeIt&&(DECKW.test(l)||DOCW.test(l)||/\btemplates?\b/.test(l)||genreOf(l)!=='generic'||words>=8))return create(v);
 if(D.P){const r=await edit(v,l);if(r!=null){if(r)bot(r);return}
  const edity=/^(please\s+)?(can you\s+)?(add|insert|put|change|update|fix|remove|delete|move|edit|replace|use|give (it|this))\b/.test(l)||makeIt;
  if(edity)return bot('I didn’t recognize that edit, so nothing changed. Try: “make it yellow”, “make it elegant”, “add some design elements”, “add a slide about …”, “bigger text”, or type “help”.')}
 const creating=/^(please\s+)?(can you\s+)?(create|make|build|design|generate|write|draft|prepare|give me|i need|i want|new)\b/.test(l);
 if((DECKW.test(l)||DOCW.test(l))&&(creating||words>2))return create(v);
 if((shapeKey(l)||/\b(png|icon|transparent|sticker)\b/.test(l))&&D.shapes){D.shapes.open(v);return bot('Opened Shape Studio. Tweak it, then download a transparent PNG, copy it, or add it to your slide.')}
 if(words>=3&&(creating||genreOf(l)!=='generic'))return create(v);
 if(useLLM())return chatAnswer(v);
 bot('I’m not sure what to do with that.\n\n'+HELP)}

/* ================= Engine panel UI ================= */
const css=document.createElement('style');css.textContent=`#ai-box{padding:6px 10px 10px;border-top:1px solid var(--line);font-size:12px;max-height:55vh;overflow:auto}#ai-box summary{cursor:pointer;color:var(--mut);padding:2px 0}
#ai-box .row{margin-top:6px}#ai-box .row>label{width:58px}#ai-box a{color:var(--pri)}#ai-stat{margin-top:6px;color:var(--mut);white-space:pre-wrap}#ai-stat.ok{color:#34d399}#ai-stat.err{color:#f87171}#ai-stat.load{color:#fbbf24}
.ai-dot{display:inline-block;width:7px;height:7px;border-radius:50%;background:#666;margin-left:4px;vertical-align:middle}.ai-dot.ok{background:#34d399}.ai-dot.load{background:#fbbf24}.ai-dot.err{background:#f87171}`;
document.head.appendChild(css);
const slot=document.getElementById('aiSlot');
slot.innerHTML=`<details id="ai-box"><summary>🧠 Engine: <b id="ai-eng"></b><span class="ai-dot" id="ai-dot"></span></summary>
 <div class="row"><select id="ai-mode" style="flex:1"><option value="builtin">Built-in (instant, no model)</option><option value="gguf">Local model file (.gguf, runs in this tab)</option><option value="ollama">Ollama app (localhost)</option><option value="online">Online model (API key, full custom design)</option></select></div>
 <div id="ai-gguf"><div class="row"><button id="ai-pick" class="pri">📂 Select model file…</button><button id="ai-load">Load now</button></div><div class="row mut" id="ai-file"></div>
  <div class="row"><label>Engine</label><input id="ai-engine" style="flex:1" title="Folder (or https URL) containing wllama's index.js and wasm/wllama.wasm"></div>
  <div class="row"><label class="ck" style="width:auto;display:flex;gap:4px;align-items:center"><input type="checkbox" id="ai-gpu"> Use GPU if available (off = CPU only)</label></div>
  <div class="mut" style="margin-top:6px">For 8 GB RAM: Qwen2.5-1.5B-Instruct Q4_K_M (best) or 0.5B (fastest).</div></div>
 <div id="ai-oll"><div class="row"><input id="ai-url" style="flex:1"><input id="ai-model" style="width:118px"></div><div class="row"><button id="ai-test">Test connection</button></div></div>
 <div id="ai-onl">
  <div class="row"><select id="ai-prov" style="flex:1">${Object.entries(PROV).map(([k,p])=>`<option value="${k}">${p.label}</option>`).join('')}</select></div>
  <div class="row" id="ai-baserow"><label>Base URL</label><input id="ai-base" style="flex:1" placeholder="https://…/v1"></div>
  <div class="row"><label>API key</label><input id="ai-key" type="password" style="flex:1" autocomplete="off" spellcheck="false" placeholder="paste your key"><button id="ai-keyshow" title="Show or hide the key">👁</button></div>
  <div class="row"><a id="ai-keylink" target="_blank" rel="noopener">Get a key ↗</a><span class="sp"></span><button id="ai-forget" class="danger">Forget key</button></div>
  <div class="row"><label>Model</label><input id="ai-omodel" list="ai-mlist" style="flex:1" spellcheck="false" placeholder="click Load models"><datalist id="ai-mlist"></datalist></div>
  <div class="row"><button id="ai-lmodels">Load models</button><button id="ai-otest">Test</button></div>
  <div class="mut" style="margin-top:4px">Online mode sends your prompts and project text to the provider. Your key is saved only in this browser.</div></div>
 <div class="row" id="ai-ctxrow"><label>Context</label><select id="ai-ctx"><option>2048</option><option>4096</option><option>8192</option></select><span class="mut">tokens (lower = less RAM)</span></div>
 <div id="ai-stat"></div></details>`;
const $a=id=>document.getElementById('ai-'+id);
function status(t,cls=''){const s=$a('stat');s.textContent=t;s.className=cls;$a('dot').className='ai-dot '+cls}
function fillModelList(){const dl=$a('mlist');dl.textContent='';for(const id of MODELS[CFG.prov]||[]){const o=document.createElement('option');o.value=id;dl.appendChild(o)}}
function ui(){const md=CFG.mode;$a('mode').value=md;$a('eng').textContent=engName();
 $a('gguf').hidden=md!=='gguf';$a('oll').hidden=md!=='ollama';$a('onl').hidden=md!=='online';$a('ctxrow').hidden=md==='builtin'||md==='online';
 $a('engine').value=CFG.engine;$a('gpu').checked=!!CFG.gpu;$a('url').value=CFG.url;$a('model').value=CFG.model;$a('ctx').value=String(CFG.ctx);
 $a('file').textContent=G.name?`Model: ${G.name}${G.w?' · loaded':''}`:'No model selected yet.';
 const p=prov();$a('prov').value=CFG.prov;$a('baserow').hidden=CFG.prov!=='custom';$a('base').value=CFG.customBase||'';
 $a('key').value=apiKey();$a('keylink').hidden=!p.key;$a('keylink').href=p.key||'#';$a('keylink').textContent=`Get a ${p.name} key ↗`;
 $a('omodel').value=CFG.models[CFG.prov]||'';fillModelList()}
$a('mode').onchange=e=>{CFG.mode=e.target.value;saveCfg();ui();
 const ff=location.protocol==='file:';
 status(CFG.mode==='builtin'?'Built-in engine: instant template writing and full design and editing.'
  :CFG.mode==='gguf'?'Select your .gguf file. It stays on your disk.'+(ff?' Note: pages opened by double-click often can’t run the engine. Use the web address (GitHub Pages) or the start script.':'')
  :CFG.mode==='online'?'Pick a provider, paste your API key, click “Load models”, then “Test”. New decks will be fully custom-designed by the model.'
  :'Make sure the Ollama app is running, then Test connection.',CFG.mode==='gguf'&&ff?'err':'')};
$a('pick').onclick=pickModel;
$a('load').onclick=()=>ggufEnsure().then(ui).catch(()=>{});
$a('engine').onchange=e=>{CFG.engine=e.target.value.trim()||'./engine/esm/';saveCfg();unload()};
$a('gpu').onchange=e=>{CFG.gpu=e.target.checked;saveCfg();unload();status('Setting saved. The model reloads on next use.')};
$a('ctx').onchange=e=>{CFG.ctx=+e.target.value;saveCfg();unload()};
$a('url').onchange=e=>{CFG.url=e.target.value.trim();saveCfg()};
$a('model').onchange=e=>{CFG.model=e.target.value.trim();saveCfg();ui()};
$a('test').onclick=async()=>{status('Testing…','load');try{const r=await fetch(CFG.url.replace(/\/$/,'')+'/api/tags'),j=await r.json(),names=(j.models||[]).map(m=>m.name);
 status(names.length?`✓ Connected. Installed: ${names.join(', ')}${names.some(n=>n.startsWith(CFG.model))?'':`\n“${CFG.model}” not found: run  ollama pull ${CFG.model}`}`:`✓ Connected, but no models yet. Run: ollama pull ${CFG.model}`,'ok')}
 catch(e){status('⚠ Can’t reach Ollama. Start it, and if it’s running set OLLAMA_ORIGINS=* then restart it.','err')}};
$a('prov').onchange=e=>{CFG.prov=e.target.value;saveCfg();ui();status(apiKey()?`Using ${prov().name}. Click “Load models” if the list is empty.`:`Paste your ${prov().name} API key${prov().key?' (use the link to create one)':''}.`)};
$a('base').onchange=e=>{CFG.customBase=e.target.value.trim();saveCfg()};
$a('key').onchange=e=>{const k=e.target.value.trim();if(k)CFG.keys[CFG.prov]=k;else delete CFG.keys[CFG.prov];saveCfg();ui();if(k)status('Key saved in this browser. Now click “Load models”.')};
$a('keyshow').onclick=()=>{const k=$a('key');k.type=k.type==='password'?'text':'password'};
$a('forget').onclick=()=>{delete CFG.keys[CFG.prov];saveCfg();ui();status(`${prov().name} key removed from this browser.`)};
$a('omodel').onchange=e=>{const v=e.target.value.trim();if(v)CFG.models[CFG.prov]=v;else delete CFG.models[CFG.prov];saveCfg();ui()};
$a('lmodels').onclick=async()=>{status(`Loading ${prov().name} models…`,'load');
 try{const ids=await listModels();if(!ids.length)throw new Error('The provider returned no usable models.');
  if(!CFG.models[CFG.prov]||!ids.includes(omodel()))CFG.models[CFG.prov]=ids[0];saveCfg();ui();
  status(`Found ${ids.length} models. Selected “${omodel()}”. Click the Model box to choose another${CFG.prov==='openrouter'?' (names ending in :free cost nothing)':''}.`,'ok')}
 catch(e){status('⚠ '+(e.message||e),'err')}};
$a('otest').onclick=async()=>{status(`Testing ${engName()}…`,'load');const t0=Date.now();
 try{const out=await onlineGen([{role:'user',content:'Reply with only the word: ready'}],{max_tokens:20});
  status(`✓ ${engName()} replied “${out.trim().slice(0,40)}” in ${((Date.now()-t0)/1000).toFixed(1)} s. You’re all set.`,'ok')}
 catch(e){status('⚠ '+(e.message||e),'err')}};
(async()=>{const nm=await KV.get('modelName');if(nm)G.name=nm;ui();
 if(CFG.mode==='gguf'&&nm)status(`Remembered model: ${nm}. It reloads automatically on your next request (Chrome may ask you to allow file access).`);
 if(CFG.mode==='online')status(apiKey()&&omodel()?`Online: ${engName()}. New decks are fully custom-designed.`:'Online mode: paste an API key and pick a model.')})();

/* ================= Register ================= */
D.ai={handle,generate,create,edit,decorate,aiDesign,aiRedesign,llmOutline,onlineOutline,parseLLM,templateSecs,topicOf,buildImageDeck,phImg,get config(){return CFG}};
bot('🧠 AI module ready. Describe a deck or doc, paste notes, or type “help”. Open 🧠 Engine below to choose an AI engine.');
})();
