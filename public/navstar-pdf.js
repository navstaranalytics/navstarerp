(function(){
"use strict";
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const safeUrl=v=>{try{const u=new URL(String(v||""),location.origin);return ["http:","https:"].includes(u.protocol)?u.href:""}catch{return ""}};
function safeRichHtml(raw){
 const parsed=new DOMParser().parseFromString("<body>"+String(raw||"")+"</body>","text/html"),allowed=new Set(["P","BR","STRONG","B","EM","I","U","UL","OL","LI","H3","H4","BLOCKQUOTE","A","IMG","DIV","SPAN"]);
 function cleanNode(node){if(node.nodeType===Node.TEXT_NODE)return esc(node.nodeValue);if(node.nodeType!==Node.ELEMENT_NODE)return "";const tag=node.tagName;if(!allowed.has(tag))return Array.from(node.childNodes).map(cleanNode).join("");let attrs="";if(tag==="A"){const href=safeUrl(node.getAttribute("href"));if(href)attrs+=' href="'+esc(href)+'" target="_blank" rel="noopener noreferrer"'}if(tag==="IMG"){const src=safeUrl(node.getAttribute("src"));if(!src)return "";attrs+=' src="'+esc(src)+'" alt="'+esc(node.getAttribute("alt")||"Guide image")+'" loading="eager"'}const body=Array.from(node.childNodes).map(cleanNode).join("");return "<"+tag.toLowerCase()+attrs+">"+(tag==="IMG"||tag==="BR"?"":body+"</"+tag.toLowerCase()+">")}return Array.from(parsed.body.childNodes).map(cleanNode).join("");
}
function sectionHtml(s){let out='<section class="doc-section">';if(s.heading)out+='<h2>'+esc(s.heading)+'</h2>';if(s.html)out+=safeRichHtml(s.html);else if(s.paragraphs)out+=s.paragraphs.filter(x=>x!==null&&x!==undefined&&String(x)!=="").map(x=>'<p>'+esc(x)+'</p>').join("");if(s.bullets?.length)out+='<ul>'+s.bullets.map(x=>'<li>'+esc(x)+'</li>').join("")+'</ul>';if(s.rows?.length){out+='<table'+(s.header?' class="with-head"':'')+'>';s.rows.forEach((r,i)=>{out+='<tr>'+r.map(v=>i===0&&s.header?'<th>'+esc(v)+'</th>':'<td>'+esc(v)+'</td>').join("")+'</tr>'});out+='</table>'}return out+'</section>'}
async function download(options){
 const o=options||{},basePageFormat=({"A4":"A4","Letter":"Letter","Legal":"Legal"}[o.pageSize]||"A4"),pageFormat=o.orientation==="landscape"?basePageFormat+" landscape":basePageFormat,popup=window.open("","_blank");
 if(!popup)throw new Error("Your browser blocked the document preview. Allow pop-ups for Navstar and try again.");
 try{
  const brand=await fetch("/api/branding",{credentials:"same-origin"}).then(r=>r.ok?r.json():null).catch(()=>null),b=brand?.branding||{};
  const platformLogo=safeUrl(o.platformLogoUrl||b.logoUrl||"/api/branding/logo"),schoolLogo=safeUrl(o.schoolLogoUrl),learnerPhoto=safeUrl(o.learnerPhotoUrl);
  const accent=/^#[0-9a-fA-F]{6}$/.test(o.accentColor||"")?o.accentColor:"#173b6d",school=o.schoolName||b.name||"Navstar Analytics",contact=[o.schoolContact,b.address,b.city,b.county,b.phone,b.supportEmail,b.website].filter(Boolean).join(" · ");
  const profile=o.learnerProfile?'<div class="profile"><div class="photo">'+(learnerPhoto?'<img src="'+esc(learnerPhoto)+'" alt="Learner profile photo">':'<span>PHOTO</span>')+'</div><div class="profile-details">'+Object.entries(o.learnerProfile).filter(([k,v])=>v!==null&&v!==undefined&&String(v)!=="").map(([k,v])=>'<div><small>'+esc(k)+'</small><b>'+esc(v)+'</b></div>').join("")+'</div></div>':"";
  const body=(o.sections||[]).map(sectionHtml).join("");
  let html='<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc(o.title||"Navstar document")+'</title><style>'+
  '@page{size:'+pageFormat+';margin:14mm 13mm 17mm}*{box-sizing:border-box}body{margin:0;color:#1b2a40;font:10pt/1.48 Arial,Helvetica,sans-serif;background:#fff}.sheet{position:relative;max-width:210mm;margin:0 auto;padding:10mm 0 14mm}.watermark{position:fixed;inset:32% 12%;display:flex;align-items:center;justify-content:center;opacity:.045;pointer-events:none;z-index:-1}.watermark img{max-width:100%;max-height:150mm;object-fit:contain}.masthead{display:flex;align-items:center;gap:16px;border-bottom:4px solid #183d70;padding:0 0 12px;margin-bottom:20px}.school-logo{width:78px;height:72px;object-fit:contain}.identity{flex:1}.identity h1{font-size:19pt;line-height:1.15;margin:0 0 4px;color:#173b6d}.identity p{margin:2px 0;color:#617086;font-size:8.5pt}.doc-title{text-align:center;margin:14px 0 18px}.doc-title h2{font-size:17pt;color:#163c70;margin:0 0 3px}.doc-title p{color:#68778c;margin:0}.doc-section{margin:16px 0;break-inside:auto}.doc-section h2{font-size:11pt;color:#173d70;border-bottom:1px solid #cdd8e7;padding:0 0 5px;margin:0 0 8px}.doc-section p{margin:5px 0;white-space:pre-wrap}.doc-section img{max-width:100%;height:auto;display:block;margin:8px auto}.doc-section ul{margin:5px 0;padding-left:20px}table{width:100%;border-collapse:collapse;margin:8px 0 12px;font-size:8.7pt;break-inside:auto}tr{break-inside:avoid}th,td{border:1px solid #d6deea;padding:7px 8px;text-align:left;vertical-align:top}th{background:#eaf0f8;color:#203b60;font-weight:700}tr:nth-child(even) td{background:#f8fafd}.profile{display:flex;gap:14px;align-items:center;border:1px solid #d6deea;border-radius:8px;padding:10px;margin:10px 0 16px;break-inside:avoid}.photo{width:82px;height:94px;border:1px solid #cbd5e1;display:flex;align-items:center;justify-content:center;background:#f7f9fc;color:#94a3b8;font-size:8pt;flex-shrink:0}.photo img{width:100%;height:100%;object-fit:cover}.profile-details{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:9px;flex:1}.profile-details div{display:flex;flex-direction:column}.profile-details small{font-size:7pt;color:#68778c;text-transform:uppercase}.profile-details b{font-size:9pt}.doc-footer{border-top:1px solid #d6deea;margin-top:24px;padding-top:7px;font-size:7.5pt;color:#718096;display:flex;justify-content:space-between}@media screen{body{background:#e9eef5}.sheet{background:#fff;box-shadow:0 4px 24px #1e293b22;padding:16mm 14mm;margin:20px auto;min-height:297mm}.toolbar{position:sticky;top:0;background:#173b6d;color:#fff;padding:12px 20px;display:flex;justify-content:space-between;align-items:center;z-index:5}.toolbar button{background:#fff;color:#173b6d;border:0;border-radius:6px;padding:9px 16px;font-weight:bold;cursor:pointer}}@media print{.toolbar{display:none}.sheet{padding:0;box-shadow:none;margin:0;max-width:none}.doc-section{orphans:3;widows:3}}'+
  (o.layout==="report-card"?'@page{size:A4 landscape;margin:6mm 7mm 7mm}.sheet.report-card{width:100%;max-width:none;min-height:0;margin:0;padding:0 0 3mm;font-size:7pt;line-height:1.2}.report-card .masthead{gap:8px;border-bottom-width:2px;padding:0 0 5px;margin-bottom:5px}.report-card .school-logo{width:38px;height:34px}.report-card .identity h1{font-size:13pt;margin-bottom:1px}.report-card .identity p{font-size:6.5pt;margin:1px 0}.report-card .doc-title{margin:4px 0 5px}.report-card .doc-title h2{font-size:11pt;margin:0}.report-card .doc-title p{font-size:6.5pt}.report-card .profile{gap:7px;border-radius:4px;padding:4px;margin:4px 0 6px}.report-card .photo{width:42px;height:48px;font-size:6pt}.report-card .profile-details{grid-template-columns:repeat(6,minmax(0,1fr));gap:4px}.report-card .profile-details small{font-size:5.4pt}.report-card .profile-details b{font-size:6.8pt}.report-card .doc-section{margin:5px 0;break-inside:avoid}.report-card .doc-section h2{font-size:7.5pt;padding-bottom:2px;margin-bottom:3px}.report-card .doc-section p{font-size:6.5pt;margin:2px 0}.report-card table{font-size:6.2pt;margin:3px 0 5px;break-inside:avoid}.report-card th,.report-card td{padding:2.2px 3.5px;line-height:1.15}.report-card th{font-size:6pt}.report-card .doc-footer{margin-top:5px;padding-top:3px;font-size:5.8pt}.report-card .watermark{inset:25% 20%}.report-card .watermark img{max-height:95mm}@media screen{.sheet.report-card{width:297mm;min-height:0;padding:8mm 8mm;margin:12px auto}.report-card .doc-section{break-inside:avoid}}@media print{.sheet.report-card{width:auto;min-height:0;padding:0}.report-card .doc-section{break-inside:avoid}.report-card tr{break-inside:avoid}}':'')+
  '</style></head><body><div class="toolbar"><span>Document preview · '+esc(school)+'</span><button onclick="window.print()">Download / Save as PDF</button></div><main class="sheet'+(o.layout==="report-card"?" report-card":"")+'"><div class="watermark">'+(platformLogo?'<img src="'+esc(platformLogo)+'" alt="">':'')+'</div><header class="masthead">'+(schoolLogo?'<img class="school-logo" src="'+esc(schoolLogo)+'" alt="School logo">':(platformLogo?'<img class="school-logo" src="'+esc(platformLogo)+'" alt="Navstar logo">':''))+'<div class="identity"><h1>'+esc(school)+'</h1><p>'+esc(o.subtitle||b.tagline||"Official school document")+'</p><p>'+esc(contact)+'</p></div></header><div class="doc-title"><h2>'+esc(o.title||"Navstar document")+'</h2><p>'+esc(o.subtitle||"")+'</p></div>'+profile+body+'<footer class="doc-footer"><span>'+esc(o.footerNote||"Generated using Navstar Analytics")+'</span><span>'+esc(new Date().toLocaleDateString())+'</span></footer></main></body></html>';
  html=html.replaceAll("#173b6d",accent).replaceAll("#163c70",accent).replaceAll("#183d70",accent);if(o.autoPrint)popup.onload=()=>{popup.focus();popup.print()};popup.document.open();popup.document.write(html);popup.document.close();popup.focus();return true;
 }catch(e){popup.close();throw e}
}

async function loadPdfLibrary(url,ready){if(ready())return;await new Promise((resolve,reject)=>{const x=document.createElement("script");x.src=url;x.onload=resolve;x.onerror=()=>reject(new Error("PDF library could not be loaded. Check your internet connection and try again."));document.head.appendChild(x)});if(!ready())throw new Error("PDF report components did not initialise correctly.")}
async function downloadLandscape(options){
 await loadPdfLibrary("https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.2/jspdf.umd.min.js",()=>!!window.jspdf?.jsPDF);
 if(!window.jspdf?.jsPDF)throw new Error("PDF generator is unavailable.");
 await loadPdfLibrary("https://cdnjs.cloudflare.com/ajax/libs/jspdf-autotable/3.8.4/jspdf.plugin.autotable.min.js",()=>!!window.jspdf?.jsPDF?.API?.autoTable);
 const o=options||{},doc=new window.jspdf.jsPDF({orientation:"landscape",unit:"mm",format:"a4",compress:true});
 const pageW=297,pageH=210,margin=13,accent=[23,59,109],school=String(o.schoolName||"School"),title=String(o.title||"School report"),subtitle=String(o.subtitle||"");
 const drawHeader=()=>{doc.setFillColor(...accent);doc.rect(0,0,pageW,29,"F");doc.setTextColor(255,255,255);doc.setFont("helvetica","bold");doc.setFontSize(17);doc.text(school,margin,12);doc.setFontSize(11);doc.text(title,margin,20);doc.setFont("helvetica","normal");doc.setFontSize(8);doc.text(subtitle.slice(0,150),margin,26);if(o.generatedAt){doc.setFontSize(7);doc.text(String(o.generatedAt),pageW-margin,12,{align:"right"})}doc.setTextColor(35,48,68)};
 drawHeader();let y=37;
 for(const section of o.sections||[]){
  if(y>pageH-24){doc.addPage();drawHeader();y=37}
  doc.setFont("helvetica","bold");doc.setFontSize(11);doc.setTextColor(...accent);doc.text(String(section.heading||"").slice(0,150),margin,y);y+=5;doc.setTextColor(35,48,68);
  for(const p of section.paragraphs||[]){doc.setFont("helvetica","normal");doc.setFontSize(9);const lines=doc.splitTextToSize(String(p),pageW-margin*2);if(y+lines.length*4.5>pageH-18){doc.addPage();drawHeader();y=37}doc.text(lines,margin,y);y+=lines.length*4.5+2}
  if(section.rows?.length){doc.autoTable({startY:y,head:section.header?[section.rows[0].map(String)]:[],body:(section.header?section.rows.slice(1):section.rows).map(row=>row.map(v=>String(v??"—"))),theme:"grid",margin:{left:margin,right:margin,bottom:17,top:35},styles:{font:"helvetica",fontSize:o.compactTimetable?5:8,cellPadding:o.compactTimetable?0.8:2.1,overflow:"linebreak",lineColor:[218,226,238],lineWidth:.15,textColor:[35,48,68]},headStyles:{fillColor:accent,textColor:[255,255,255],fontStyle:"bold",fontSize:o.compactTimetable?5:8},alternateRowStyles:{fillColor:[246,249,253]},willDrawPage:()=>{drawHeader()}});y=doc.lastAutoTable.finalY+10}
 }
 const pages=doc.internal.getNumberOfPages();for(let p=1;p<=pages;p++){doc.setPage(p);doc.setFont("helvetica","normal");doc.setFontSize(7);doc.setTextColor(105,119,139);doc.text(String(o.footerNote||"Navstar Analytics · Confidential school report"),margin,pageH-7);doc.text("Page "+p+" of "+pages,pageW-margin,pageH-7,{align:"right"})}
 const slug=title.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")||"school-report";doc.save(slug+".pdf");return{pages};
}

async function downloadTimetable(options){
 const o=options||{};
 await loadPdfLibrary("https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.2/jspdf.umd.min.js",()=>!!window.jspdf?.jsPDF);
 const doc=new window.jspdf.jsPDF({orientation:"landscape",unit:"mm",format:"a4",compress:true});
 const W=297,H=210,margin=5,days=o.days||[],periods=o.periods||[],breaks=o.breaks||[],items=o.items||[];
 const dayW=22,breakW=18,periodW=(W-margin*2-dayW-breaks.length*breakW)/Math.max(1,periods.length);
 const cols=[{type:"day",label:""}];
 periods.forEach(period=>{cols.push({type:"period",period});const br=breaks.find(x=>Number(x.after_period)===Number(period.number));if(br)cols.push({type:"break",break:br})});
 const title=String(o.title||"Weekly Timetable");
 doc.setTextColor(0,0,0);doc.setFont("helvetica","bold");doc.setFontSize(15);doc.text(title,W/2,11,{align:"center"});
 if(o.schoolName&&o.schoolName!==title){doc.setFontSize(8);doc.text(String(o.schoolName),W/2,15,{align:"center"})}
 const top=19,headH=15,bodyH=H-top-headH-margin,rowH=bodyH/Math.max(1,days.length);
 let x=margin;
 cols.forEach((col,index)=>{
  const w=col.type==="day"?dayW:col.type==="break"?breakW:periodW;
  doc.setDrawColor(0,0,0);doc.setLineWidth(.65);doc.rect(x,top,w,headH);
  doc.setFont("helvetica","bold");doc.setFontSize(col.type==="period"?7:6.5);
  let lines=[];
  if(col.type==="period")lines=[String(col.period.number),String(col.period.start)+" - "+String(col.period.end)];
  else if(col.type==="break")lines=[String(col.break.label||"Break"),String(col.break.start)+" - "+String(col.break.end)];
  lines.forEach((line,i)=>doc.text(line,x+w/2,top+6+i*5,{align:"center",maxWidth:w-1}));
  if(col.type==="break"){
   const bodyTop=top+headH;doc.rect(x,bodyTop,w,bodyH);
   doc.setFont("helvetica","bold");doc.setFontSize(8);
   doc.text(String(col.break.label||"Break"),x+w/2,bodyTop+bodyH/2,{align:"center",angle:90,maxWidth:bodyH-4});
  }
  x+=w;
 });
 days.forEach((day,di)=>{
  const y=top+headH+di*rowH;let cx=margin;
  cols.forEach(col=>{
   const w=col.type==="day"?dayW:col.type==="break"?breakW:periodW;
   if(col.type==="break"){cx+=w;return}
   if(col.type==="day"){
    doc.setDrawColor(0,0,0);doc.setLineWidth(.65);doc.rect(cx,y,w,rowH);doc.setFont("helvetica","bold");doc.setFontSize(9);doc.text(String(day.label||day.name||"").slice(0,3).toUpperCase(),cx+w/2,y+rowH/2+1,{align:"center"});
   }else{
    const periodNo=Number(col.period.number),entry=items.find(z=>Number(z.weekday)===Number(day.value)&&Number(z.period)===periodNo);
    const prev=items.find(z=>Number(z.weekday)===Number(day.value)&&Number(z.period)===periodNo-1);
    const isSecond=entry&&prev&&String(entry.learning_area_id||entry.learning_area)===String(prev.learning_area_id||prev.learning_area)&&String(entry.staff_id||"")===String(prev.staff_id||"");
    if(isSecond){cx+=w;return}
    const next=items.find(z=>Number(z.weekday)===Number(day.value)&&Number(z.period)===periodNo+1);
    const isDouble=entry&&next&&String(entry.learning_area_id||entry.learning_area)===String(next.learning_area_id||next.learning_area)&&String(entry.staff_id||"")===String(next.staff_id||"");
    const cellW=isDouble?w*2:w;
    doc.setDrawColor(0,0,0);doc.setLineWidth(.65);doc.rect(cx,y,cellW,rowH);
    if(entry){
     doc.setFont("helvetica","bold");doc.setFontSize(10);doc.setTextColor(0,0,0);
     const name=String(entry.learning_area||"—").toUpperCase();
     const nameLines=doc.splitTextToSize(name,cellW-2).slice(0,2);
     const centerY=y+rowH/2-(isDouble?2:0);
     doc.text(nameLines,cx+cellW/2,centerY,{align:"center"});
     if(entry.teacher_code){doc.setFont("helvetica","normal");doc.setFontSize(6);doc.text(String(entry.teacher_code),cx+cellW/2,centerY+nameLines.length*4,{align:"center"})}
     if(isDouble){doc.setFont("helvetica","bold");doc.setFontSize(6);doc.setTextColor(35,125,82);doc.text("Double Lesson",cx+cellW/2,y+rowH/2+9,{align:"center"});doc.setTextColor(0,0,0)}
    }
   }
   cx+=w;
  });
 });
 doc.setFont("helvetica","normal");doc.setFontSize(6);doc.setTextColor(80,80,80);
 doc.text(String(o.footerNote||"Navstar Systems"),margin,H-2);
 const slug=title.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")||"timetable";
 doc.save(slug+".pdf");return{pages:1};
}

window.NavstarPDF={download,downloadLandscape,downloadTimetable};
})();