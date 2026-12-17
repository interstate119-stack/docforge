/* DocForge Part 2: Import/Export (.pptx .docx PDF PNG HTML Markdown). Requires docforge.html (Part 1). */
(()=>{'use strict';
const D=window.DF;if(!D)return;
const{W,H,col,hex,esc,SHAPES,shapeD,docColors,fontCSS,fontOf,download,safeName,uid}=D;
const enc=new TextEncoder(),dec=new TextDecoder();
const xesc=s=>esc(s).replace(/'/g,'&apos;').replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g,'');
const XH='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const NA='http://schemas.openxmlformats.org/drawingml/2006/main',NR='http://schemas.openxmlformats.org/officeDocument/2006/relationships',
 NP='http://schemas.openxmlformats.org/presentationml/2006/main',NW='http://schemas.openxmlformats.org/wordprocessingml/2006/main',
 PKG='http://schemas.openxmlformats.org/package/2006/relationships',CT='http://schemas.openxmlformats.org/package/2006/content-types';
const NSS=`xmlns:a="${NA}" xmlns:r="${NR}" xmlns:p="${NP}"`;
const rels=list=>XH+`<Relationships xmlns="${PKG}">${list.map(([id,type,t])=>`<Relationship Id="${id}" Type="${NR}/${type}" Target="${t}"/>`).join('')}</Relationships>`;
const ov=(part,type)=>`<Override PartName="${part}" ContentType="application/vnd.openxmlformats-officedocument.${type}+xml"/>`;
const DEF=`<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>`;

/* ================= ZIP (write: stored, read: native inflate) ================= */
const CRC=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
const crc32=u=>{let c=~0;for(let i=0;i<u.length;i++)c=CRC[(c^u[i])&255]^(c>>>8);return(~c)>>>0};
function zip(files,type='application/zip'){const parts=[],cd=[];let off=0;
 for(const f of files){const name=enc.encode(f.name),data=typeof f.data==='string'?enc.encode(f.data):f.data,crc=crc32(data);
  const l=new DataView(new ArrayBuffer(30));l.setUint32(0,0x04034b50,true);l.setUint16(4,20,true);l.setUint16(6,0x0800,true);l.setUint16(12,0x21,true);
  l.setUint32(14,crc,true);l.setUint32(18,data.length,true);l.setUint32(22,data.length,true);l.setUint16(26,name.length,true);parts.push(new Uint8Array(l.buffer),name,data);
  const c=new DataView(new ArrayBuffer(46));c.setUint32(0,0x02014b50,true);c.setUint16(4,20,true);c.setUint16(6,20,true);c.setUint16(8,0x0800,true);c.setUint16(14,0x21,true);
  c.setUint32(16,crc,true);c.setUint32(20,data.length,true);c.setUint32(24,data.length,true);c.setUint16(28,name.length,true);c.setUint32(42,off,true);cd.push(new Uint8Array(c.buffer),name);
  off+=30+name.length+data.length}
 const size=cd.reduce((a,b)=>a+b.length,0),e=new DataView(new ArrayBuffer(22));e.setUint32(0,0x06054b50,true);e.setUint16(8,files.length,true);e.setUint16(10,files.length,true);e.setUint32(12,size,true);e.setUint32(16,off,true);
 return new Blob([...parts,...cd,new Uint8Array(e.buffer)],{type})}
async function unzip(buf){const u=new Uint8Array(buf),v=new DataView(buf);let e=u.length-22;while(e>=0&&v.getUint32(e,true)!==0x06054b50)e--;
 if(e<0)throw new Error('Not a valid Office file');const n=v.getUint16(e+10,true),files={};let p=v.getUint32(e+16,true);
 for(let i=0;i<n;i++){const m=v.getUint16(p+10,true),sz=v.getUint32(p+20,true),nl=v.getUint16(p+28,true),xl=v.getUint16(p+30,true),cl=v.getUint16(p+32,true),lo=v.getUint32(p+42,true);
  const name=dec.decode(u.subarray(p+46,p+46+nl));p+=46+nl+xl+cl;const s=lo+30+v.getUint16(lo+26,true)+v.getUint16(lo+28,true);files[name]={m,data:u.subarray(s,s+sz)}}
 const bytes=async name=>{const f=files[name];if(!f)return null;if(f.m===0)return f.data;
  return new Uint8Array(await new Response(new Blob([f.data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer())};
 return{names:Object.keys(files),bytes,text:async n=>{const b=await bytes(n);return b?dec.decode(b):null}}}
function dataBytes(u){const i=u.indexOf(','),h=u.slice(0,i),b=u.slice(i+1),mime=(h.match(/data:([^;,]+)/)||[])[1]||'image/png';
 if(/;base64/.test(h)){const s=atob(b),a=new Uint8Array(s.length);for(let j=0;j<s.length;j++)a[j]=s.charCodeAt(j);return{mime,bytes:a}}return{mime,bytes:enc.encode(decodeURIComponent(b))}}

/* ================= PPTX export ================= */
const EMU=12700,E=v=>Math.round(v*EMU);
const fillX=(v,t,op)=>!v?'<a:noFill/>':`<a:solidFill><a:srgbClr val="${hex(col(v,t))}">${op!=null&&op<1?`<a:alpha val="${Math.round(op*1e5)}"/>`:''}</a:srgbClr></a:solidFill>`;
const xfrm=e=>`<a:xfrm><a:off x="${E(e.x)}" y="${E(e.y)}"/><a:ext cx="${Math.max(1,E(e.w))}" cy="${Math.max(1,E(e.h))}"/></a:xfrm>`;
const GRP='<p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>';
function txBody(e,t){const sz=e.sz||20,al={l:'l',c:'ctr',r:'r'}[e.al||'l'],an={t:'t',m:'ctr',b:'b'}[e.va||(e.k==='shape'?'m':'t')],pad=E(e.pad||0),font=xesc(fontOf(e,t)),hs=Math.round(sz*100);
 const ln=`<a:lnSpc><a:spcPct val="${Math.round((e.lh||1.2)/1.2*1e5)}"/></a:lnSpc>`,ind=e.bul?` marL="${E(sz*1.1)}" indent="-${E(sz*1.1)}"`:'';
 const bu=e.bul?`<a:spcAft><a:spcPts val="${Math.round(sz*35)}"/></a:spcAft><a:buClr><a:srgbClr val="${hex(col('@accent',t))}"/></a:buClr><a:buFont typeface="Arial"/><a:buChar char="•"/>`:'<a:buNone/>';
 const ps=String(e.text||'').split('\n').map(l=>`<a:p><a:pPr algn="${al}"${ind}>${ln}${bu}</a:pPr>${l?`<a:r><a:rPr lang="en-US" sz="${hs}"${e.b?' b="1"':''}${e.i?' i="1"':''} dirty="0">${fillX(e.c||'@fg',t)}<a:latin typeface="${font}"/></a:rPr><a:t>${xesc(l)}</a:t></a:r>`:''}<a:endParaRPr lang="en-US" sz="${hs}"/></a:p>`).join('');
 return`<p:txBody><a:bodyPr wrap="square" lIns="${pad}" tIns="${pad}" rIns="${pad}" bIns="${pad}" anchor="${an}" rtlCol="0"><a:noAutofit/></a:bodyPr><a:lstStyle/>${ps}</p:txBody>`}
function spXML(e,t,id){const isT=e.k==='text',sh=SHAPES[e.s]||SHAPES.rect,geom=isT?'rect':sh.p,av=!isT&&e.s==='roundRect'?'<a:gd name="adj" fmla="val 10000"/>':'';
 const ln=!isT&&e.ln?`<a:ln w="${E(e.lw||2)}">${fillX(e.ln,t)}</a:ln>`:'<a:ln><a:noFill/></a:ln>';
 const body=isT||e.text?txBody(e,t):'<p:txBody><a:bodyPr/><a:lstStyle/><a:p><a:endParaRPr lang="en-US"/></a:p></p:txBody>';
 return`<p:sp><p:nvSpPr><p:cNvPr id="${id}" name="${isT?'Text':'Shape'} ${id}"/><p:cNvSpPr${isT?' txBox="1"':''}/><p:nvPr/></p:nvSpPr><p:spPr>${xfrm(e)}<a:prstGeom prst="${geom}"><a:avLst>${av}</a:avLst></a:prstGeom>${isT?'<a:noFill/>':fillX(e.fill,t,e.op)}${ln}</p:spPr>${body}</p:sp>`}
const picXML=(e,id,rid)=>`<p:pic><p:nvPicPr><p:cNvPr id="${id}" name="Picture ${id}"/><p:cNvPicPr><a:picLocks noChangeAspect="1"/></p:cNvPicPr><p:nvPr/></p:nvPicPr><p:blipFill><a:blip r:embed="${rid}"/><a:stretch><a:fillRect/></a:stretch></p:blipFill><p:spPr>${xfrm(e)}<a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr></p:pic>`;
function themeXML(t){const dark=D.lum(t.bg)<.5,dk=dark?t.bg:t.fg,lt=dark?t.fg:t.bg,c=(n,v)=>`<a:${n}><a:srgbClr val="${hex(v)}"/></a:${n}>`,f=x=>`<a:latin typeface="${xesc(x)}"/><a:ea typeface=""/><a:cs typeface=""/>`;
 return XH+`<a:theme xmlns:a="${NA}" name="DocForge"><a:themeElements><a:clrScheme name="DocForge">${c('dk1',dk)}${c('lt1',lt)}${c('dk2',t.muted)}${c('lt2',t.surface)}${c('accent1',t.accent)}${c('accent2',t.accent2)}${c('accent3','#A5A5A5')}${c('accent4','#FFC000')}${c('accent5','#5B9BD5')}${c('accent6','#70AD47')}${c('hlink','#0563C1')}${c('folHlink','#954F72')}</a:clrScheme><a:fontScheme name="DocForge"><a:majorFont>${f(t.head)}</a:majorFont><a:minorFont>${f(t.font)}</a:minorFont></a:fontScheme><a:fmtScheme name="DocForge"><a:fillStyleLst>${'<a:solidFill><a:schemeClr val="phClr"/></a:solidFill>'.repeat(3)}</a:fillStyleLst><a:lnStyleLst>${'<a:ln w="6350"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln>'.repeat(3)}</a:lnStyleLst><a:effectStyleLst>${'<a:effectStyle><a:effectLst/></a:effectStyle>'.repeat(3)}</a:effectStyleLst><a:bgFillStyleLst>${'<a:solidFill><a:schemeClr val="phClr"/></a:solidFill>'.repeat(3)}</a:bgFillStyleLst></a:fmtScheme></a:themeElements></a:theme>`}
function buildPPTX(p){const t=p.theme,files=[],media=[];let mi=0;
 p.slides.forEach((sl,i)=>{const r=[['rId1','slideLayout','../slideLayouts/slideLayout1.xml']];let id=2,body='';
  for(const e of sl.els){if(e.k==='img'){if(!e.src)continue;const{mime,bytes}=dataBytes(e.src),ext=mime==='image/jpeg'?'jpeg':'png',nm=`image${++mi}.${ext}`,rid='rId'+(r.length+1);
    media.push({name:'ppt/media/'+nm,data:bytes});r.push([rid,'image','../media/'+nm]);body+=picXML(e,id++,rid)}else body+=spXML(e,t,id++)}
  files.push({name:`ppt/slides/slide${i+1}.xml`,data:XH+`<p:sld ${NSS}><p:cSld><p:bg><p:bgPr>${fillX(sl.bg||'@bg',t)}<a:effectLst/></p:bgPr></p:bg><p:spTree>${GRP}${body}</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sld>`},
   {name:`ppt/slides/_rels/slide${i+1}.xml.rels`,data:rels(r)})});
 return zip([
  {name:'[Content_Types].xml',data:XH+`<Types xmlns="${CT}">${DEF}<Default Extension="png" ContentType="image/png"/><Default Extension="jpeg" ContentType="image/jpeg"/>${ov('/ppt/presentation.xml','presentationml.presentation.main')}${ov('/ppt/slideMasters/slideMaster1.xml','presentationml.slideMaster')}${ov('/ppt/slideLayouts/slideLayout1.xml','presentationml.slideLayout')}${ov('/ppt/theme/theme1.xml','theme')}${p.slides.map((_,i)=>ov(`/ppt/slides/slide${i+1}.xml`,'presentationml.slide')).join('')}</Types>`},
  {name:'_rels/.rels',data:XH+`<Relationships xmlns="${PKG}"><Relationship Id="rId1" Type="${NR}/officeDocument" Target="ppt/presentation.xml"/></Relationships>`},
  {name:'ppt/presentation.xml',data:XH+`<p:presentation ${NSS}><p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst><p:sldIdLst>${p.slides.map((_,i)=>`<p:sldId id="${256+i}" r:id="rId${i+3}"/>`).join('')}</p:sldIdLst><p:sldSz cx="12192000" cy="6858000"/><p:notesSz cx="6858000" cy="9144000"/></p:presentation>`},
  {name:'ppt/_rels/presentation.xml.rels',data:rels([['rId1','slideMaster','slideMasters/slideMaster1.xml'],['rId2','theme','theme/theme1.xml'],...p.slides.map((_,i)=>['rId'+(i+3),'slide',`slides/slide${i+1}.xml`])])},
  {name:'ppt/slideMasters/slideMaster1.xml',data:XH+`<p:sldMaster ${NSS}><p:cSld><p:spTree>${GRP}</p:spTree></p:cSld><p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/><p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst><p:txStyles><p:titleStyle><a:lvl1pPr><a:defRPr sz="4400"/></a:lvl1pPr></p:titleStyle><p:bodyStyle><a:lvl1pPr><a:defRPr sz="2000"/></a:lvl1pPr></p:bodyStyle><p:otherStyle><a:lvl1pPr><a:defRPr sz="1800"/></a:lvl1pPr></p:otherStyle></p:txStyles></p:sldMaster>`},
  {name:'ppt/slideMasters/_rels/slideMaster1.xml.rels',data:rels([['rId1','slideLayout','../slideLayouts/slideLayout1.xml'],['rId2','theme','../theme/theme1.xml']])},
  {name:'ppt/slideLayouts/slideLayout1.xml',data:XH+`<p:sldLayout ${NSS} type="blank" preserve="1"><p:cSld name="Blank"><p:spTree>${GRP}</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sldLayout>`},
  {name:'ppt/slideLayouts/_rels/slideLayout1.xml.rels',data:rels([['rId1','slideMaster','../slideMasters/slideMaster1.xml']])},
  {name:'ppt/theme/theme1.xml',data:themeXML(t)},...files,...media],'application/vnd.openxmlformats-officedocument.presentationml.presentation')}

/* ================= DOCX export ================= */
function runsXML(html){const root=new DOMParser().parseFromString(`<body>${html||''}</body>`,'text/html').body;let o='';
 const walk=(n,f)=>{for(const c of n.childNodes){if(c.nodeType===3){if(c.nodeValue)o+=`<w:r>${f.b||f.i||f.u?`<w:rPr>${f.b?'<w:b/>':''}${f.i?'<w:i/>':''}${f.u?'<w:u w:val="single"/>':''}</w:rPr>`:''}<w:t xml:space="preserve">${xesc(c.nodeValue)}</w:t></w:r>`}
  else if(c.nodeType===1){const g=c.tagName;if(g==='BR'){o+='<w:r><w:br/></w:r>';continue}walk(c,{b:f.b||g==='B'||g==='STRONG',i:f.i||g==='I'||g==='EM',u:f.u||g==='U'})}}};
 walk(root,{});return o}
function buildDOCX(p){const c=docColors(p.theme),A=hex(c.a),FG=hex(c.fg),MU=hex(c.mu),SF=hex(c.sf),hf=xesc(p.theme.head),bf=xesc(p.theme.font),k=p.fs||1,hp=v=>Math.round(v*k);
 const PS={title:'<w:pStyle w:val="Title"/>',sub:'<w:pStyle w:val="Subtitle"/>',h1:'<w:pStyle w:val="Heading1"/>',h2:'<w:pStyle w:val="Heading2"/>',quote:'<w:pStyle w:val="Callout"/>',
  li:'<w:pStyle w:val="ListParagraph"/><w:numPr><w:ilvl w:val="0"/><w:numId w:val="1"/></w:numPr>'};
 const body=p.blocks.map(b=>`<w:p>${PS[b.t]?`<w:pPr>${PS[b.t]}</w:pPr>`:''}${runsXML(b.h)}</w:p>`).join('');
 const font=f=>`<w:rFonts w:ascii="${f}" w:hAnsi="${f}" w:cs="${f}"/>`;
 const st=(id,name,pPr,rPr)=>`<w:style w:type="paragraph" w:styleId="${id}"><w:name w:val="${name}"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr>${pPr}</w:pPr><w:rPr>${rPr}</w:rPr></w:style>`;
 const styles=XH+`<w:styles xmlns:w="${NW}"><w:docDefaults><w:rPrDefault><w:rPr>${font(bf)}<w:color w:val="${FG}"/><w:sz w:val="${hp(22)}"/><w:szCs w:val="${hp(22)}"/><w:lang w:val="en-US"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="160" w:line="300" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>`
  +st('Title','Title',`<w:pBdr><w:bottom w:val="single" w:sz="24" w:space="8" w:color="${A}"/></w:pBdr><w:spacing w:after="120"/>`,`${font(hf)}<w:b/><w:color w:val="${FG}"/><w:sz w:val="${hp(56)}"/>`)
  +st('Subtitle','Subtitle','<w:spacing w:after="360"/>',`<w:color w:val="${MU}"/><w:sz w:val="${hp(28)}"/>`)
  +st('Heading1','heading 1','<w:keepNext/><w:spacing w:before="360" w:after="120"/><w:outlineLvl w:val="0"/>',`${font(hf)}<w:b/><w:color w:val="${A}"/><w:sz w:val="${hp(36)}"/>`)
  +st('Heading2','heading 2','<w:keepNext/><w:spacing w:before="240" w:after="80"/><w:outlineLvl w:val="1"/>',`${font(hf)}<w:b/><w:color w:val="${FG}"/><w:sz w:val="${hp(28)}"/>`)
  +st('ListParagraph','List Paragraph','<w:spacing w:after="60"/><w:ind w:left="720"/>','')
  +st('Callout','Callout',`<w:pBdr><w:left w:val="single" w:sz="36" w:space="12" w:color="${A}"/></w:pBdr><w:shd w:val="clear" w:color="auto" w:fill="${SF}"/><w:spacing w:before="200" w:after="200"/><w:ind w:left="240" w:right="240"/>`,'<w:i/>')+'</w:styles>';
 const numbering=XH+`<w:numbering xmlns:w="${NW}"><w:abstractNum w:abstractNumId="0"><w:multiLevelType w:val="hybridMultilevel"/><w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="bullet"/><w:lvlText w:val="•"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="720" w:hanging="360"/></w:pPr><w:rPr><w:color w:val="${A}"/></w:rPr></w:lvl></w:abstractNum><w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num></w:numbering>`;
 return zip([
  {name:'[Content_Types].xml',data:XH+`<Types xmlns="${CT}">${DEF}${ov('/word/document.xml','wordprocessingml.document.main')}${ov('/word/styles.xml','wordprocessingml.styles')}${ov('/word/numbering.xml','wordprocessingml.numbering')}</Types>`},
  {name:'_rels/.rels',data:XH+`<Relationships xmlns="${PKG}"><Relationship Id="rId1" Type="${NR}/officeDocument" Target="word/document.xml"/></Relationships>`},
  {name:'word/document.xml',data:XH+`<w:document xmlns:w="${NW}" xmlns:r="${NR}"><w:body>${body}<w:sectPr><w:pgSz w:w="12240" w:h="15840"/><w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440" w:header="720" w:footer="720" w:gutter="0"/></w:sectPr></w:body></w:document>`},
  {name:'word/_rels/document.xml.rels',data:rels([['rId1','styles','styles.xml'],['rId2','numbering','numbering.xml']])},
  {name:'word/styles.xml',data:styles},{name:'word/numbering.xml',data:numbering}],'application/vnd.openxmlformats-officedocument.wordprocessingml.document')}

/* ================= HTML / Markdown / clipboard ================= */
function docInlineHTML(p){const c=docColors(p.theme),hf=fontCSS(p.theme.head),bf=fontCSS(p.theme.font),k=p.fs||1,pt=v=>(v*k).toFixed(1)+'pt';
 const S={title:`font-family:${hf};font-size:${pt(28)};font-weight:700;color:${c.fg};margin:0 0 4px;padding-bottom:6px;border-bottom:3px solid ${c.a}`,
  sub:`font-family:${bf};font-size:${pt(14)};color:${c.mu};margin:0 0 18px`,h1:`font-family:${hf};font-size:${pt(18)};font-weight:700;color:${c.a};margin:20px 0 6px`,
  h2:`font-family:${hf};font-size:${pt(14)};font-weight:700;color:${c.fg};margin:14px 0 4px`,
  quote:`font-family:${bf};font-size:${pt(11)};font-style:italic;color:${c.fg};background:${c.sf};border-left:5px solid ${c.a};padding:10px 14px;margin:12px 0`,
  p:`font-family:${bf};font-size:${pt(11)};color:${c.fg};line-height:1.5;margin:0 0 10px`};
 let h='',ul=false;for(const b of p.blocks){if(b.t==='li'){if(!ul){h+='<ul style="margin:0 0 10px">';ul=true}h+=`<li style="${S.p};margin:0 0 4px">${b.h}</li>`;continue}
  if(ul){h+='</ul>';ul=false}const g={title:'h1',h1:'h2',h2:'h3'}[b.t]||'p';h+=`<${g} style="${S[b.t]||S.p}">${b.h}</${g}>`}
 return h+(ul?'</ul>':'')}
const docMarkdown=p=>p.blocks.map(b=>{const t=D.strip(String(b.h).replace(/<\/?b>/g,'**').replace(/<\/?i>/g,'*').replace(/<br>/g,'\n'));
 return{title:'# '+t,sub:'_'+t+'_',h1:'\n## '+t,h2:'\n### '+t,li:'- '+t,quote:'> '+t}[b.t]||t}).join('\n\n').replace(/\n\n- /g,'\n- ').trim()+'\n';
async function copyDoc(p){const html=docInlineHTML(p);try{await navigator.clipboard.write([new ClipboardItem({'text/html':new Blob([html],{type:'text/html'}),'text/plain':new Blob([docMarkdown(p)],{type:'text/plain'})})])}
 catch(e){const d=document.createElement('div');d.contentEditable='true';d.style.cssText='position:fixed;left:-9999px;top:0';d.innerHTML=html;document.body.appendChild(d);
  const r=document.createRange();r.selectNodeContents(d);const s=getSelection();s.removeAllRanges();s.addRange(r);document.execCommand('copy');d.remove()}
 D.toast('Copied! Paste into a Google Doc with Ctrl+V')}

/* ================= Canvas rendering (PNG) ================= */
function drawText(x,e,t){const fs=e.sz||20,lh=fs*(e.lh||1.2),pad=e.pad||0,bw=e.bul?fs*1.1:0,maxW=Math.max(1,e.w-pad*2-bw),gap=e.bul?fs*.35:0;
 x.font=`${e.i?'italic ':''}${e.b?'bold ':''}${fs}px ${fontCSS(fontOf(e,t))}`;x.fillStyle=col(e.c||'@fg',t);x.textBaseline='middle';
 const L=[];for(const para of String(e.text||'').split('\n')){let line='',first=true;for(const w of para.split(' ')){const tst=line?line+' '+w:w;
  if(line&&x.measureText(tst).width>maxW){L.push({s:line,b:first});line=w;first=false}else line=tst}L.push({s:line,b:first,end:1})}
 const total=L.length*lh+L.filter(l=>l.end).length*gap,va=e.va||(e.k==='shape'?'m':'t');
 let y=e.y+pad+(va==='m'?(e.h-pad*2-total)/2:va==='b'?e.h-pad*2-total:0);
 for(const l of L){const w=x.measureText(l.s).width,lx=e.x+pad+bw,tx=e.al==='c'?lx+(maxW-w)/2:e.al==='r'?lx+maxW-w:lx,cy=y+lh/2;x.fillText(l.s,tx,cy);
  if(e.bul&&l.b){x.save();x.fillStyle=col('@accent',t);x.beginPath();x.arc(e.x+pad+fs*.32,cy,fs*.2,0,7);x.fill();x.restore()}y+=lh+(l.end?gap:0)}}
async function slideCanvas(sl,t,k=2){const c=document.createElement('canvas');c.width=W*k;c.height=H*k;const x=c.getContext('2d');x.scale(k,k);x.fillStyle=col(sl.bg||'@bg',t);x.fillRect(0,0,W,H);
 for(const e of sl.els){x.save();
  if(e.k==='img'){try{const im=await D.loadImg(e.src);x.globalAlpha=e.op??1;x.drawImage(im,e.x,e.y,e.w,e.h)}catch(_){}}
  else{if(e.k==='shape'){const p=new Path2D(shapeD(e.s,e.w,e.h));x.translate(e.x,e.y);
    if(e.fill){x.globalAlpha=e.op??1;x.fillStyle=col(e.fill,t);x.fill(p,SHAPES[e.s]?.eo?'evenodd':'nonzero')}
    x.globalAlpha=1;if(e.ln){x.strokeStyle=col(e.ln,t);x.lineWidth=e.lw||2;x.lineJoin='round';x.stroke(p)}x.translate(-e.x,-e.y)}
   if(e.k==='text'||e.text){x.globalAlpha=e.k==='text'?(e.op??1):1;drawText(x,e,t)}}
  x.restore()}return c}
const toBlob=c=>new Promise(r=>c.toBlob(r,'image/png'));

/* ================= PDF via print ================= */
async function printIt(p){const pr=document.getElementById('print');pr.innerHTML='';let st=document.getElementById('df-page');
 if(!st){st=document.createElement('style');st.id='df-page';document.head.appendChild(st)}
 if(p.type==='slides'){st.textContent='@page{size:960px 540px;margin:0}';p.slides.forEach(sl=>{const w=document.createElement('div');w.className='pslide';w.appendChild(D.slideEl(sl,p.theme));pr.appendChild(w)})}
 else{st.textContent='@page{size:letter;margin:.75in}';pr.innerHTML=docInlineHTML(p)}
 await Promise.all([...pr.querySelectorAll('img')].map(i=>i.decode?i.decode().catch(()=>{}):0));
 D.toast('Choose “Save as PDF” in the print dialog');setTimeout(()=>{window.print();setTimeout(()=>{pr.innerHTML=''},1500)},60)}

/* ================= Import helpers ================= */
const X=s=>new DOMParser().parseFromString(s,'application/xml');
const tags=(n,t)=>n?[...n.getElementsByTagName(t)]:[];
const kid=(n,t)=>n?[...n.children].find(c=>c.tagName===t):null;
function resolve(base,tg){if(tg.startsWith('/'))return tg.slice(1);const p=base.split('/');p.pop();for(const s of tg.split('/')){if(s==='..')p.pop();else if(s!=='.')p.push(s)}return p.join('/')}
async function relMap(z,path){const s=await z.text(path.replace(/([^/]+)$/,'_rels/$1.rels')),m={};
 tags(s&&X(s),'Relationship').forEach(r=>{if(r.getAttribute('TargetMode')!=='External')m[r.getAttribute('Id')]=resolve(path,r.getAttribute('Target'))});return m}
const MIME={png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',gif:'image/gif',svg:'image/svg+xml',webp:'image/webp',bmp:'image/bmp'};
const blobURL=(b,mime)=>new Promise(r=>{const f=new FileReader();f.onload=()=>r(f.result);f.readAsDataURL(new Blob([b],{type:mime}))});
async function webImage(b,mime){const u=await blobURL(b,mime);if(/png|jpeg/.test(mime))return u;const im=await D.loadImg(u),c=document.createElement('canvas');
 c.width=im.naturalWidth||400;c.height=im.naturalHeight||300;c.getContext('2d').drawImage(im,0,0,c.width,c.height);return c.toDataURL('image/png')}
const PRST2={};for(const k in SHAPES)if(!PRST2[SHAPES[k].p])PRST2[SHAPES[k].p]=k;
Object.assign(PRST2,{flowChartAlternateProcess:'roundRect',snipRoundRect:'roundRect',round2SameRect:'roundRect',star4:'star',star6:'star',star7:'star',star8:'burst',star10:'burst',star16:'burst',star24:'burst',star32:'burst',leftArrow:'arrow',wedgeRectCallout:'bubble',wedgeEllipseCallout:'bubble',rtTriangle:'triangle',homePlate:'chevron',flowChartConnector:'ellipse'});
function grp(n,b){let p=n.parentNode;while(p&&p.tagName!=='p:spTree'){if(p.tagName==='p:grpSp'){const x=kid(kid(p,'p:grpSpPr'),'a:xfrm'),g=a=>kid(x,a);
  if(x&&g('a:off')&&g('a:ext')&&g('a:chOff')&&g('a:chExt')){const o=g('a:off'),e=g('a:ext'),co=g('a:chOff'),ce=g('a:chExt'),
   sx=+e.getAttribute('cx')/(+ce.getAttribute('cx')||1),sy=+e.getAttribute('cy')/(+ce.getAttribute('cy')||1);
   b={x:+o.getAttribute('x')+(b.x-co.getAttribute('x'))*sx,y:+o.getAttribute('y')+(b.y-co.getAttribute('y'))*sy,w:b.w*sx,h:b.h*sy}}}p=p.parentNode}return b}

/* ================= PPTX import ================= */
async function importPPTX(file){const z=await unzip(await file.arrayBuffer()),ps=await z.text('ppt/presentation.xml');if(!ps)throw new Error('Not a PowerPoint file');
 const pres=X(ps),sz=tags(pres,'p:sldSz')[0],cx=+(sz?.getAttribute('cx')||12192000),cy=+(sz?.getAttribute('cy')||6858000),k=Math.min(W/cx,H/cy),ox=(W-cx*k)/2,oy=(H-cy*k)/2;
 const prel=await relMap(z,'ppt/presentation.xml'),scheme={},th=await z.text('ppt/theme/theme1.xml');
 if(th){const cs=tags(X(th),'a:clrScheme')[0];if(cs)for(const n of cs.children){const v=tags(n,'a:srgbClr')[0]?.getAttribute('val')||tags(n,'a:sysClr')[0]?.getAttribute('lastClr');if(v)scheme[n.localName]='#'+v}}
 const MAP={tx1:'dk1',bg1:'lt1',tx2:'dk2',bg2:'lt2'};
 const colorIn=n=>{if(!n)return null;const s=tags(n,'a:srgbClr')[0];if(s)return'#'+s.getAttribute('val');const c=tags(n,'a:schemeClr')[0];return c?scheme[MAP[c.getAttribute('val')]||c.getAttribute('val')]||null:null};
 const p=D.newProject('slides',file.name.replace(/\.[^.]+$/,''));if(scheme.accent1){p.theme.accent=scheme.accent1;if(scheme.accent2)p.theme.accent2=scheme.accent2}
 for(const sid of tags(pres,'p:sldId')){const path=prel[sid.getAttribute('r:id')],s=path&&await z.text(path);if(!s)continue;
  const d=X(s),srel=await relMap(z,path),sl={id:uid(),bg:colorIn(tags(d,'p:bg')[0])||'#ffffff',els:[]};
  for(const n of tags(tags(d,'p:spTree')[0],'*')){if(n.tagName!=='p:sp'&&n.tagName!=='p:pic')continue;
   const spPr=kid(n,'p:spPr'),xf=kid(spPr,'a:xfrm'),ph=tags(n,'p:ph')[0],pht=ph?(ph.getAttribute('type')||'body'):'';let b;
   if(xf&&kid(xf,'a:off')&&kid(xf,'a:ext')){const o=kid(xf,'a:off'),x=kid(xf,'a:ext');b=grp(n,{x:+o.getAttribute('x'),y:+o.getAttribute('y'),w:+x.getAttribute('cx'),h:+x.getAttribute('cy')});b={x:ox+b.x*k,y:oy+b.y*k,w:b.w*k,h:b.h*k}}
   else b={title:{x:60,y:40,w:840,h:80},ctrTitle:{x:80,y:170,w:800,h:130},subTitle:{x:80,y:310,w:800,h:70}}[pht]||{x:60,y:140,w:840,h:360};
   b={x:Math.round(b.x),y:Math.round(b.y),w:Math.max(4,Math.round(b.w)),h:Math.max(4,Math.round(b.h))};
   if(n.tagName==='p:pic'){const rid=tags(n,'a:blip')[0]?.getAttribute('r:embed'),mp=rid&&srel[rid],mime=mp&&MIME[mp.split('.').pop().toLowerCase()];if(!mime)continue;
    const bytes=await z.bytes(mp);if(bytes)try{sl.els.push({id:uid(),k:'img',...b,src:await webImage(bytes,mime),op:1})}catch(_){}continue}
   const paras=tags(n,'a:p'),text=paras.map(q=>tags(q,'a:t').map(t=>t.textContent).join('')).join('\n').replace(/\n+$/,'');
   const rPr=tags(n,'a:rPr')[0]||tags(n,'a:defRPr')[0],szA=rPr?.getAttribute('sz'),isT=/title/i.test(pht);
   const geom=tags(spPr,'a:prstGeom')[0]?.getAttribute('prst')||'rect',fN=kid(spPr,'a:solidFill'),lN=kid(spPr,'a:ln'),lnC=lN&&!kid(lN,'a:noFill')?colorIn(lN):null;
   const algn=tags(paras[0],'a:pPr')[0]?.getAttribute('algn'),anc=tags(n,'a:bodyPr')[0]?.getAttribute('anchor');
   const base={id:uid(),...b,text,sz:Math.max(6,Math.round(szA?szA/100*EMU*k:isT?36:18)),b:rPr?.getAttribute('b')==='1'?1:0,i:rPr?.getAttribute('i')==='1'?1:0,
    c:colorIn(rPr)||'@fg',al:algn==='ctr'?'c':algn==='r'?'r':'l',bul:paras.length>1&&(tags(n,'a:buChar').length>0||pht==='body')?1:0,f:isT?'head':'body',op:1};
   const shp=PRST2[geom];
   if(fN||lnC||(geom!=='rect'&&shp))sl.els.push({...base,k:'shape',s:shp||'rect',fill:fN?colorIn(fN):null,ln:lnC,lw:lnC?Math.max(1,Math.round((+lN.getAttribute('w')||12700)*k)):0,va:anc==='t'?'t':anc==='b'?'b':'m'});
   else if(text.trim())sl.els.push({...base,k:'text',va:anc==='ctr'?'m':anc==='b'?'b':'t'})}
  p.slides.push(sl)}
 if(!p.slides.length)p.slides.push(D.slide([]));
 D.addProject(p,`✅ Imported ${file.name}: ${p.slides.length} slides. Edit freely, then Export ▸ .pptx.`)}

/* ================= DOCX import ================= */
async function importDOCX(file){const z=await unzip(await file.arrayBuffer()),s=await z.text('word/document.xml');if(!s)throw new Error('Not a Word file');
 const body=tags(X(s),'w:body')[0],blocks=[];
 const on=(rp,t)=>{const x=kid(rp,t);return x&&!/^(0|false)$/.test(x.getAttribute('w:val')||'')};
 const para=n=>{const st=(tags(n,'w:pStyle')[0]?.getAttribute('w:val')||'').toLowerCase(),li=tags(n,'w:numPr').length>0||/list/.test(st);let h='';
  for(const r of tags(n,'w:r')){const rp=kid(r,'w:rPr');let t='';for(const c of r.children){if(c.tagName==='w:t')t+=esc(c.textContent);else if(c.tagName==='w:tab')t+=' ';else if(c.tagName==='w:br')t+='<br>'}
   if(!t)continue;if(on(rp,'w:b'))t=`<b>${t}</b>`;if(on(rp,'w:i'))t=`<i>${t}</i>`;if(on(rp,'w:u'))t=`<u>${t}</u>`;h+=t}
  if(!D.strip(h).trim())return;
  blocks.push({t:st==='title'?'title':/^subtitle/.test(st)?'sub':/^heading ?1$/.test(st)?'h1':/^heading ?[2-9]$/.test(st)?'h2':/quote|callout/.test(st)?'quote':li?'li':'p',h})};
 for(const n of body?.children||[]){if(n.tagName==='w:p')para(n);else if(n.tagName==='w:sdt')tags(n,'w:p').forEach(para);
  else if(n.tagName==='w:tbl')tags(n,'w:tr').forEach(tr=>{const cells=tags(tr,'w:tc').map(tc=>tags(tc,'w:t').map(t=>t.textContent).join(''));if(cells.join('').trim())blocks.push({t:'p',h:esc(cells.join('  |  '))})})}
 const p=D.newProject('doc',file.name.replace(/\.[^.]+$/,''),'corporate');p.blocks=blocks.length?blocks:[{t:'p',h:''}];
 D.addProject(p,`✅ Imported ${file.name}: ${blocks.length} paragraphs.`)}

/* ================= HTML import ================= */
async function importHTML(file){const doc=new DOMParser().parseFromString(await file.text(),'text/html'),SEL='h1,h2,h3,h4,h5,h6,p,li,blockquote,pre',out=[];
 for(const n of doc.body.querySelectorAll(SEL)){if(n.parentElement.closest(SEL))continue;const h=D.cleanInline(n).trim();if(!D.strip(h).trim())continue;const g=n.tagName;
  out.push({t:g==='H1'?(out.some(b=>b.t==='title')?'h1':'title'):g==='H2'?'h1':/^H/.test(g)?'h2':g==='LI'?'li':g==='BLOCKQUOTE'?'quote':'p',h})}
 const p=D.newProject('doc',doc.title||file.name.replace(/\.[^.]+$/,''),'corporate');p.blocks=out.length?out:D.mdToBlocks(doc.body.textContent||'');
 D.addProject(p,`✅ Imported ${file.name}.`)}

/* ================= Register ================= */
const base=p=>safeName(p.name);
D.exporters.push(
 {id:'pptx',label:'PowerPoint .pptx (open in Google Slides)',types:['slides'],run:p=>download(buildPPTX(p),base(p)+'.pptx')},
 {id:'docx',label:'Word .docx (open in Google Docs)',types:['doc'],run:p=>download(buildDOCX(p),base(p)+'.docx')},
 {id:'copy',label:'Copy formatted (paste into Google Docs)',types:['doc'],run:copyDoc},
 {id:'png',label:'Current slide .png',types:['slides'],run:async p=>download(await toBlob(await slideCanvas(p.slides[D.cs],p.theme,2)),`${base(p)}-slide-${D.cs+1}.png`)},
 {id:'pngs',label:'All slides .png (zip)',types:['slides'],run:async p=>{const f=[];for(let i=0;i<p.slides.length;i++){const b=await toBlob(await slideCanvas(p.slides[i],p.theme,2));
  f.push({name:`slide-${String(i+1).padStart(2,'0')}.png`,data:new Uint8Array(await b.arrayBuffer())})}download(zip(f),base(p)+'-slides.zip')}},
 {id:'pdf',label:'PDF (print → Save as PDF)',types:['slides','doc'],run:printIt},
 {id:'html',label:'Web page .html',types:['doc'],run:p=>download(new Blob([`<!DOCTYPE html><html><head><meta charset="utf-8"><title>${esc(p.name)}</title></head><body style="max-width:760px;margin:40px auto;padding:0 20px">${docInlineHTML(p)}</body></html>`],{type:'text/html'}),base(p)+'.html')},
 {id:'md',label:'Markdown .md',types:['doc'],run:p=>download(new Blob([docMarkdown(p)],{type:'text/markdown'}),base(p)+'.md')});
D.importers.push({test:f=>/\.pptx$/i.test(f.name),run:importPPTX},{test:f=>/\.docx$/i.test(f.name),run:importDOCX},{test:f=>/\.html?$/i.test(f.name),run:importHTML});
D.exportAs=async id=>{const x=D.exporters.find(x=>x.id===id&&D.P&&x.types.includes(D.P.type));if(!x)return false;await D.saveNow();await x.run(D.P);return true};
Object.assign(D,{zip,unzip,dataBytes,slideCanvas,buildPPTX,buildDOCX,docInlineHTML,docMarkdown});
})();
