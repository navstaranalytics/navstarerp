(function(){
"use strict";
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function compactTimetableClassLabel(value){const raw=String(value||"").trim(),grade=raw.match(/(Form|F|Grade|G)\s*(\d+)/i);if(!grade)return raw;const prefix=/^(Form|F)$/i.test(grade[1])?"F":"G",tail=raw.slice(grade.index+grade[0].length).replace(/K\s*\d+/gi," ").replace(/\b(?:G|F)\s*\d+\b/gi," ").replace(/\b(?:stream|class)\b/gi," ").replace(/[^A-Za-z]+/g," ").trim(),direction=tail.match(/\b(north|south|east|west)\b/i),trailing=tail.match(/(?:^|\s)([NSEW])\s*$/i),stream=direction?direction[1][0].toUpperCase():(trailing?trailing[1].toUpperCase():(tail.split(/\s+/).filter(Boolean).slice(-1)[0]||"").slice(0,1).toUpperCase());return prefix+grade[2]+stream;}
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
 const o=options||{},days=o.days||[],periods=o.periods||[],breaks=o.breaks||[],items=o.items||[];
 const popup=o.popup||null;
 const title=String(o.title||"Weekly Timetable"),school=String(o.schoolName||"").toLocaleUpperCase(),teacherName=String(o.teacherName||o.staffName||"").trim(),heading=String(o.heading||(teacherName?"TEACHER "+teacherName.toLocaleUpperCase():"WEEKLY CLASS TIMETABLE")).toLocaleUpperCase();
 const rawClassLabel=String(o.classLabel||o.classStream||o.className||title),classLabel=o.teacherTimetable?rawClassLabel:compactTimetableClassLabel(rawClassLabel);
 const dayLabel=d=>String(d.label||d.name||"");
 const cols=[],breaksByPeriod=new Map();
 breaks.forEach(br=>{const n=Number(br.after_period)||0;if(!breaksByPeriod.has(n))breaksByPeriod.set(n,[]);breaksByPeriod.get(n).push(br)});
 (breaksByPeriod.get(0)||[]).forEach(item=>cols.push({type:"break",item}));
 periods.forEach(p=>{cols.push({type:"period",period:p});(breaksByPeriod.get(Number(p.number))||[]).forEach(item=>cols.push({type:"break",item}))});
 const entriesAt=(day,period)=>items.filter(x=>Number(x.weekday)===Number(day)&&Number(x.period)===Number(period));
 const lessonKey=x=>String(x.lesson_session_id||"");
 const periodColumnIndex=periodNumber=>cols.findIndex(c=>c.type==="period"&&Number(c.period.number)===Number(periodNumber));
 const timeMinutes=value=>{const parts=String(value||"").split(":").map(Number);return parts.length>=2&&parts.every(Number.isFinite)?parts[0]*60+parts[1]:NaN;};
 const isScienceLearningArea=item=>{
  const name=String(item.learning_area_name||item.learning_area||item.subject_name||"").trim().toLowerCase();
  const code=String(item.learning_area_code||item.catalogue_code||item.code||"").trim().toUpperCase().replace(/[^A-Z0-9]/g,"");
  const department=String(item.department||item.department_name||item.learning_area_department||"").trim().toLowerCase();
  if(/language|humanities|social sciences?|computer science/.test(department+" "+name))return false;
  return /\\b(biology|chemistry|physics|integrated science|general science|agricultural science|science)\\b/.test(name)||/science/.test(department)||/^(BIO|BIOLOGY|CHEM|CHEMISTRY|PHY|PHYSICS|SCI|INTSCI|INTEGRATEDSCIENCE|GENSCI|GENERALSCIENCE|AGRSCI|AGRICULTURALSCIENCE)$/.test(code);
 };
 const sessionParts=(left,right,leftPart,rightPart)=>{
  if(!left.length||left.length!==right.length)return false;
  const rightBySession=new Map(right.map(item=>[lessonKey(item),item]));
  if(rightBySession.size!==right.length)return false;
  return left.every(item=>{
   const key=lessonKey(item),match=key?rightBySession.get(key):null;
   const continuous=timeMinutes(item.end_time)===timeMinutes(match?.start_time);
   return !!match&&continuous&&(item.allow_period_merge===true||item.allow_period_merge===1||isScienceLearningArea(item))&&(match.allow_period_merge===true||match.allow_period_merge===1||isScienceLearningArea(match))&&Number(item.lesson_length)===2&&Number(match.lesson_length)===2&&Number(item.lesson_part)===leftPart&&Number(match.lesson_part)===rightPart&&String(item.learning_area_id||item.learning_area_code||item.learning_area||"")===String(match.learning_area_id||match.learning_area_code||match.learning_area||"");
  });
 };
 const cellHtml=(day,p)=>{
  const entries=entriesAt(day,p.number),previous=entriesAt(day,Number(p.number)-1),next=entriesAt(day,Number(p.number)+1);
  const prevColumn=periodColumnIndex(Number(p.number)-1),thisColumn=periodColumnIndex(p.number),nextColumn=periodColumnIndex(Number(p.number)+1);
  const previousCanMerge=prevColumn>=0&&sessionParts(previous,entries,1,2);
  if(entries.length&&previousCanMerge)return "";
  const nextPeriod=periods.find(period=>Number(period.number)===Number(p.number)+1);
  const periodContinuous=!!nextPeriod&&timeMinutes(p.end)===timeMinutes(nextPeriod.start);
  const isDouble=!!(entries.length&&periodContinuous&&Number(next[0]?.period)===Number(p.number)+1&&sessionParts(entries,next,1,2));
  const doubleColspan=isDouble?2:1;
  const lessonCards=entries.map(entry=>{
   const areaCode=String(entry.learning_area_code||entry.catalogue_code||entry.code||String(entry.learning_area||"").trim().split(/\\s+/).map(w=>w[0]).join("").slice(0,5)).toUpperCase();
   const teacher=String(entry.teacher_code||entry.teacher||"Unassigned");
   if(o.teacherTimetable){const subjectCode=String(entry.learning_area_code||entry.catalogue_code||entry.code||areaCode||"—").toUpperCase(),className=String(entry.teacher_class_label||entry.class_label||entry.grade_name||"Class");return '<div class="parallel-lesson teacher-lesson"><div class="subject">'+esc(subjectCode)+'</div><div class="teacher">'+esc(className)+'</div></div>';}
   return '<div class="parallel-lesson"><div class="subject">'+(areaCode?esc(areaCode):'&nbsp;')+'</div><div class="teacher">'+esc(teacher)+'</div></div>';
  }).join("");
  return '<td class="lesson'+(entries.length>1?' parallel-cell':'')+'"'+(isDouble?' colspan="'+doubleColspan+'" data-double-session="true"':'')+'>'+(lessonCards||'<div class="subject">&nbsp;</div>')+'</td>';
 };
 const headers='<th class="day-head">DAY</th>'+cols.map(c=>c.type==="period"?'<th class="period-head"><b>'+esc(c.period.number)+'</b><span>'+esc(c.period.start)+' – '+esc(c.period.end)+'</span></th>':'<th class="break-head"><b>'+esc(String(c.item.label||c.item.type||c.item.name||"BREAK").toUpperCase())+'</b><span>'+esc(c.item.start||"")+' – '+esc(c.item.end||"")+'</span></th>').join("");
 const rows=days.map((day,dayIndex)=>{
  let cells='<th class="day-name">'+esc(dayLabel(day).trim().slice(0,3).toUpperCase())+'</th>';
  for(let colIndex=0;colIndex<cols.length;colIndex++){
   const c=cols[colIndex];
   if(c.type==="period"){
    const cell=cellHtml(day.value,c.period);cells+=cell;
    const match=cell.match(/colspan="(\\d+)"/);
    if(match)colIndex+=Number(match[1])-1;
   }else{
    if(dayIndex>0)continue;
    const label=String(c.item.label||c.item.type||c.item.name||"BREAK").toUpperCase();
    const stacked=Array.from(label.replace(/\\s+/g,"")).map(ch=>'<span>'+esc(ch)+'</span>').join("");
    cells+='<td class="break-cell" rowspan="'+days.length+'" aria-label="'+esc(label)+'"><div class="break-letters">'+stacked+'</div></td>';
   }
  }
  return '<tr>'+cells+'</tr>';
 }).join("");
 const html='<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc(title)+'</title><style>'+
 '@page{size:A4 landscape;margin:5mm}*{box-sizing:border-box}html,body{margin:0;padding:0;background:#fff;color:#172b45;font-family:"Arial Narrow","Roboto Condensed","Liberation Sans Narrow",Arial,sans-serif}.toolbar{position:sticky;top:0;display:flex;justify-content:space-between;align-items:center;padding:12px 18px;background:#173b6d;color:#fff;z-index:5}.toolbar button{border:0;border-radius:6px;background:#fff;color:#173b6d;padding:10px 16px;font-weight:700;cursor:pointer}.page{width:287mm;height:200mm;max-height:200mm;overflow:hidden;margin:0 auto;background:#fff;padding:0;box-shadow:none;display:flex;flex-direction:column;break-after:page;page-break-after:always}.heading{text-align:center;border-bottom:2px solid #173b6d;padding:0 0 3mm;margin:0 0 3mm;flex:none}.heading .school{font-size:21pt;font-weight:900;letter-spacing:.3px;color:#173b6d;text-transform:uppercase}.heading .class-stream{font-size:15pt;font-weight:800;color:#263d5b;margin-top:1mm}.heading .title{font-size:18pt;font-weight:900;letter-spacing:.8px;margin-top:1mm;color:#173b6d}.period-head,.day-head,.day-name,.break-head{background:#fff!important;color:#173b6d!important;font-weight:900}.day-head,.day-name{width:10%}.day-name{font-size:18pt;letter-spacing:.5px}.period-head b{display:block;font-size:19pt;line-height:1;text-align:center}.break-head b{display:block;font-size:17pt;line-height:1.05;font-weight:900}.period-head span,.break-head span{display:block;font-size:11pt;font-weight:700;margin-top:1mm}.timetable{width:100%;height:100%;flex:1 1 auto;border-collapse:collapse;table-layout:fixed;background:#fff}.timetable thead{height:15mm}.timetable tbody tr{height:calc((100% - 15mm)/5)}.timetable th,.timetable td{border:1px solid #8997a8;text-align:center;vertical-align:middle;padding:1.5mm 1mm;background:#fff;overflow:hidden}.break-cell{width:5%;background:#fff!important;padding:0!important;vertical-align:stretch!important;height:100%}.break-letters{height:100%;min-height:100%;display:flex;flex-direction:column;align-items:center;justify-content:space-evenly;padding:1mm 0;gap:1mm}.break-letters span{display:block;font-size:clamp(27px,2.8vw,38px);line-height:1.05;font-weight:900;color:#173b6d;letter-spacing:1px}.lesson{height:100%;background:#fff!important;padding:1mm!important}.lesson[data-double-session="true"]{background:#fff!important}.parallel-lesson{min-width:0;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1mm;padding:1mm .5mm;background:#fff!important}.parallel-lesson+.parallel-lesson{border-top:1px solid #aeb8c5}.subject{display:block;max-width:100%;font-size:clamp(23px,2.25vw,32px);font-weight:900;line-height:1.02;letter-spacing:0;white-space:normal;overflow-wrap:anywhere;word-break:normal;padding:0;border-radius:0;background:transparent!important;color:#173b6d}.teacher{font-size:clamp(14px,1.25vw,18px);font-weight:800;line-height:1.05;color:#26384e;margin-top:1mm;overflow-wrap:anywhere;background:transparent!important}.parallel-cell .parallel-lesson{flex:1 1 50%;min-height:0}.parallel-cell .subject{font-size:clamp(20px,1.95vw,27px)}.parallel-cell .teacher{font-size:clamp(12px,1.05vw,15px)}.footer{display:flex;justify-content:space-between;border-top:1px solid #d7e0eb;margin-top:1mm;padding-top:1mm;color:#64748b;font-size:8pt;flex:none}@media print{html,body{width:287mm;height:200mm;overflow:hidden;background:#fff}.toolbar{display:none}.page{width:287mm;height:200mm;max-height:200mm;margin:0;padding:0;overflow:hidden;box-shadow:none;break-after:page;page-break-after:always;break-inside:avoid;page-break-inside:avoid}.page:last-of-type{break-after:auto;page-break-after:auto}.lesson{height:100%;break-inside:avoid}.timetable{height:100%;break-inside:avoid;page-break-inside:avoid}.timetable tr{break-inside:avoid;page-break-inside:avoid}.heading{break-after:avoid;page-break-after:avoid}.break-letters{min-height:100%}}'+
 '</style></head><body><div class="toolbar"><span>Timetable preview · print-ready PDF</span><button onclick="window.print()">Print / Save as PDF</button></div><main class="page"><header class="heading"><div class="school">'+esc(school||"Institution Name")+'</div><div class="class-stream">'+esc(classLabel)+'</div><div class="title">'+esc(heading)+'</div></header>'+(days.length&&periods.length?'<table class="timetable"><thead><tr>'+headers+'</tr></thead><tbody>'+rows+'</tbody></table>':'<div class="empty-note">No timetable periods were supplied for this class.</div>')+'<footer class="footer"><span>'+esc(o.footerNote||"Navstar Systems")+'</span><span>Page '+esc(o.pageNumber||1)+' of '+esc(o.pageTotal||1)+' · Generated '+esc(new Date().toLocaleDateString())+'</span></footer></main></body></html>';
 try{
  // Use the browser's native HTML print pipeline. This preserves selectable,
  // searchable text and vector borders instead of rasterising the timetable
  // into a screenshot. The exact same HTML/CSS is shown in preview and printed.
  const parsed=new DOMParser().parseFromString(html,"text/html"),page=parsed.querySelector("main.page");
  if(!page)throw new Error("The timetable page could not be prepared.");
  if(!popup||popup.closed)throw new Error("The timetable preview window is no longer available. Allow pop-ups and try again.");
  if(o.append&&popup.document.body.querySelector("main.page")){
   const extra=popup.document.importNode(page,true);
   extra.style.pageBreakBefore="always";
   extra.style.breakBefore="page";
   popup.document.body.appendChild(extra);
  }else{
   popup.document.open();
   popup.document.write(html);
   popup.document.close();
  }
  popup.__navstarTimetablePages=popup.__navstarTimetablePages||[];
  popup.__navstarTimetablePages.push({...o,popup:undefined});
  popup.document.title=title;
  popup.focus();
  return{pages:1,format:"A4 landscape HTML print-to-PDF",previewReady:true};
 }catch(error){if(popup&&!popup.closed)popup.close();throw error}
}



async function registerTimetableFonts(doc){
 const load=async path=>{const response=await fetch(path,{cache:"force-cache",credentials:"same-origin"});if(!response.ok)throw new Error("Unable to load the embedded timetable font: "+path);return new Uint8Array(await response.arrayBuffer())};
 const toBase64=bytes=>{let binary="";for(let i=0;i<bytes.length;i+=0x8000)binary+=String.fromCharCode(...bytes.subarray(i,i+0x8000));return btoa(binary)};
 const [regular,bold]=await Promise.all([load("/fonts/tinos/Tinos-Regular.ttf"),load("/fonts/tinos/Tinos-Bold.ttf")]);
 doc.addFileToVFS("Tinos-Regular.ttf",toBase64(regular));
 doc.addFileToVFS("Tinos-Bold.ttf",toBase64(bold));
 doc.addFont("Tinos-Regular.ttf","Tinos","normal");
 doc.addFont("Tinos-Bold.ttf","Tinos","bold");
}
async function downloadTimetableVector(source,filename,mode){
 const popup=source&&source.closed!==undefined?source:null;
 await loadPdfLibrary("https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.2/jspdf.umd.min.js",()=>!!window.jspdf?.jsPDF);
 await loadPdfLibrary("https://cdnjs.cloudflare.com/ajax/libs/jspdf-autotable/3.8.4/jspdf.plugin.autotable.min.js",()=>!!window.jspdf?.jsPDF?.API?.autoTable);
 const doc=new window.jspdf.jsPDF({orientation:"landscape",unit:"mm",format:"a4",compress:true,putOnlyUsedFonts:false,precision:4,floatPrecision:16}),W=297,H=210,M=6,navy=[23,59,109],ink=[31,45,65],muted=[95,110,130];
 await registerTimetableFonts(doc);
 const pages=mode==="whole-school"?(popup?[popup.__navstarWholeSchoolData].filter(Boolean):[source].filter(Boolean)):(popup?(popup.__navstarTimetablePages||[]):(Array.isArray(source)?source:(source?.pages||[source]).filter(Boolean)));
 if(!pages.length)throw new Error("No timetable data was found for the PDF export.");
 const header=(school,sub,heading,footer,pn,total,subSize=14)=>{doc.setFont("Tinos","bold");doc.setTextColor(...navy);doc.setFontSize(21);doc.text(String(school||"School").toLocaleUpperCase(),W/2,14,{align:"center",maxWidth:W-2*M});doc.setFontSize(subSize);doc.text(String(sub||""),W/2,21,{align:"center",maxWidth:W-2*M});doc.setFontSize(18);doc.text(String(heading||"TIMETABLE").toUpperCase(),W/2,29,{align:"center",maxWidth:W-2*M});doc.setDrawColor(...navy);doc.setLineWidth(.9);doc.line(M,34,W-M,34);doc.setFont("Tinos","normal");doc.setFontSize(8);doc.setTextColor(...muted);doc.text(String(footer||"Navstar Analytics"),M,H-5);doc.text("Page "+pn+" of "+total,W-M,H-5,{align:"right"})};
 if(mode==="whole-school"){
  const o=pages[0],days=o.days||[],periods=o.periods||[],breaks=o.breaks||[],classes=o.classes||[],items=o.items||[],breaksByAfter=new Map();
  breaks.forEach(br=>{const n=Number(br.after_period)||0;if(!breaksByAfter.has(n))breaksByAfter.set(n,[]);breaksByAfter.get(n).push(br)});
  const timeline=[];(breaksByAfter.get(0)||[]).forEach(br=>timeline.push({break:br}));periods.forEach(p=>{timeline.push({period:p});(breaksByAfter.get(Number(p.number))||[]).forEach(br=>timeline.push({break:br}))});
  const shortClassStream=c=>{const source=[c.stage_code,c.grade_code,c.grade_label,c.grade_name,c.class_name].filter(Boolean).join(" "),curriculum=String(c.curriculum||"").toLowerCase(),formMatch=source.match(/(?:Form|F)\\s*(\\d+)/i),gradeMatch=source.match(/(?:Grade|G)\\s*(\\d+)/i)||source.match(/\\b(\\d{1,2})\\b/),is844=/8\\s*[-–]?\\s*4\\s*[-–]?\\s*4|844|8-4-4/.test(curriculum)||!!formMatch,isCbe=/cbe|competency|grade/.test(curriculum)||/grade/i.test(source),number=formMatch?.[1]||gradeMatch?.[1]||gradeMatch?.[2]||"",base=(is844||(!isCbe&&formMatch)?"F":"G")+(number||""),stream=String(c.stream_label||c.stream_name||"").trim(),direction=stream.match(/north|south|east|west/i),suffix=direction?direction[0][0].toUpperCase():stream.replace(/[^A-Za-z]/g,"").slice(0,1).toUpperCase();return base+suffix};
  const availableHeight=H-39,compactRowHeight=Math.max(3.8,Math.min(11,availableHeight/Math.max(1,classes.length))),subjectFont=Math.max(5.8,Math.min(10,compactRowHeight*1.05)),teacherFont=Math.max(5.2,subjectFont-1);
  const navy=[20,43,75],ink=[15,15,15];
  // Clean white cover with a vector-drawn Navstar monogram; no raster image or color blocks.
  doc.setFillColor(255,255,255);doc.rect(0,0,W,H,"F");doc.setDrawColor(...navy);doc.setTextColor(...navy);doc.setLineWidth(1.2);
  doc.circle(W/2,H/2-34,19,"S");doc.setLineWidth(2.1);doc.line(W/2-10,H/2-25,W/2-10,H/2-43);doc.line(W/2-10,H/2-43,W/2+10,H/2-25);doc.line(W/2+10,H/2-25,W/2+10,H/2-43);
  doc.setLineWidth(1);doc.line(W/2-29,H/2-34,W/2-19,H/2-34);doc.line(W/2+19,H/2-34,W/2+29,H/2-34);doc.line(W/2-25,H/2-39,W/2-19,H/2-34);doc.line(W/2-25,H/2-29,W/2-19,H/2-34);doc.line(W/2+25,H/2-39,W/2+19,H/2-34);doc.line(W/2+25,H/2-29,W/2+19,H/2-34);
  doc.setFont("Tinos","bold");doc.setFontSize(17);doc.text("NAVSTAR ANALYTICS",W/2,H/2+2,{align:"center"});doc.setLineWidth(.6);doc.line(W/2-43,H/2+9,W/2+43,H/2+9);
  doc.setFontSize(25);doc.text("MASTER TIMETABLE",W/2,H/2+29,{align:"center"});doc.setFont("Tinos","normal");doc.setFontSize(14);doc.text(String(o.schoolName||"School").toLocaleUpperCase(),W/2,H/2+43,{align:"center",maxWidth:W-40});
  doc.setFontSize(11);doc.text([o.academicYearLabel,o.termLabel].filter(Boolean).join(" · ").toLocaleUpperCase(),W/2,H/2+56,{align:"center",maxWidth:W-40});
  doc.setFontSize(8);doc.text("Prepared by Navstar Analytics",W/2,H-15,{align:"center"});
  days.forEach((day,dayIndex)=>{
   doc.addPage("a4","landscape");doc.setFillColor(255,255,255);doc.rect(0,0,W,H,"F");
   doc.setFont("Tinos","bold");doc.setTextColor(...navy);doc.setFontSize(17);doc.text(String(day.label||day.name||"DAY").toUpperCase(),W/2,15,{align:"center"});
   doc.setDrawColor(...navy);doc.setLineWidth(.45);doc.line(M,19,W-M,19);
   const rows=classes.map((c,classIndex)=>{
    const row=[{content:shortClassStream(c),styles:{fontStyle:"bold",fontSize:Math.max(6,subjectFont),textColor:ink,halign:"center"}}];
    timeline.forEach(slot=>{
     if(slot.break){
      if(classIndex>0)return;
      const br=slot.break,label=String(br.label||br.type||"BREAK").toUpperCase().replace(/\\s+/g,""),mins=Number(br.duration_minutes||0);
      row.push({content:Array.from(label).join("\\n")+(mins?"\\n"+mins+"\\nMIN":""),rowSpan:classes.length,styles:{fontStyle:"bold",fontSize:Math.max(5.2,Math.min(7,subjectFont-.5)),fillColor:[255,255,255],textColor:ink,halign:"center",valign:"middle",cellPadding:.25}});
      return;
     }
     const p=slot.period,found=items.filter(x=>Number(x.weekday)===Number(day.value)&&Number(x.period)===Number(p.number)&&String(x._class_key||"")===String(c.key));
     if(!found.length){row.push({content:"",styles:{fillColor:[255,255,255]}});return}
     const cellParts=[],seenSimultaneous=new Set();
     found.forEach(x=>{
      const group=String(x.simultaneous_group||"");
      if(group){
       if(seenSimultaneous.has(group))return;seenSimultaneous.add(group);
       const members=found.filter(y=>String(y.simultaneous_group||"")===group),teacherCode=[...new Set(members.map(y=>String(y.teacher_code||"").trim()).filter(Boolean))][0]||"",areaCode=[...new Set(members.map(y=>String(y.learning_area_code||y.code||y.learning_area||"").trim()).filter(Boolean))][0]||"—";
       cellParts.push({area:areaCode,teacher:teacherCode});
      }else cellParts.push({area:String(x.learning_area_code||x.code||x.learning_area||"Learning area"),teacher:String(x.teacher_code||x.teacher||x.teacher_name||"")});
     });
     const content=cellParts.map(part=>[part.area,part.teacher].filter(Boolean).join("\\n")).join("\\n");
     row.push({content,styles:{fontSize:subjectFont,fontStyle:"bold",textColor:ink,halign:"center",valign:"middle",cellPadding:.25}});
    });
    return row;
   });
   const head=[{content:"CLASS",styles:{halign:"center",fontStyle:"bold",fillColor:[255,255,255],textColor:ink}},...timeline.map(slot=>slot.break?{content:"",styles:{fillColor:[255,255,255],textColor:ink}}:{content:"P"+String(slot.period.number)+"\\n"+String(slot.period.start||"")+"–"+String(slot.period.end||""),styles:{fontStyle:"bold",halign:"center",fillColor:[255,255,255],textColor:ink}})];
   const breakCount=timeline.filter(x=>x.break).length,periodCount=timeline.length-breakCount,classWidth=18,breakWidth=breakCount?Math.min(9,Math.max(5,28/breakCount)):0,periodWidth=(W-2*M-classWidth-breakWidth*breakCount)/Math.max(1,periodCount);
   doc.autoTable({startY:24,head:[head],body:rows,theme:"grid",margin:{left:M,right:M,top:24,bottom:7},tableWidth:W-2*M,pageBreak:"avoid",rowPageBreak:"avoid",showHead:"firstPage",styles:{font:"Tinos",fontSize:subjectFont,cellPadding:.25,overflow:"linebreak",valign:"middle",halign:"center",textColor:ink,lineColor:[70,70,70],lineWidth:.25,minCellHeight:compactRowHeight,fillColor:[255,255,255]},headStyles:{fillColor:[255,255,255],textColor:ink,fontStyle:"bold",fontSize:Math.max(6,Math.min(8,subjectFont)),cellPadding:.45,lineColor:[35,35,35],lineWidth:.35},columnStyles:{0:{cellWidth:classWidth,fontStyle:"bold"},...Object.fromEntries(timeline.map((slot,i)=>[i+1,{cellWidth:slot.break?breakWidth:periodWidth,fontStyle:"bold"}]))},didParseCell:data=>{data.cell.styles.fillColor=[255,255,255];data.cell.styles.textColor=ink}});
   doc.setFont("Tinos","normal");doc.setFontSize(7);doc.setTextColor(80,80,80);doc.text(String(dayIndex+2),W-M,H-4,{align:"right"});
  });

 }else{
  pages.forEach((o,idx)=>{if(idx)doc.addPage("a4","landscape");const days=o.days||[],periods=o.periods||[],breaks=o.breaks||[],items=o.items||[],cols=[],bm=new Map();breaks.forEach(b=>{const n=Number(b.after_period)||0;if(!bm.has(n))bm.set(n,[]);bm.get(n).push(b)});(bm.get(0)||[]).forEach(b=>cols.push({b}));periods.forEach(p=>{cols.push({p});(bm.get(Number(p.number))||[]).forEach(b=>cols.push({b}))});
   const teacher=!!o.teacherTimetable,body=days.map((day,dayIndex)=>{const dayLetters=Array.from(String(day.label||day.name||"").slice(0,3).toUpperCase()).join("\n");const row=[{content:dayLetters,styles:{fontSize:15,fontStyle:"bold",textColor:[55,55,55],fillColor:[232,234,238],halign:"center",valign:"middle"}}];cols.forEach(c=>{if(c.b){const label=String(c.b.label||c.b.type||c.b.name||"BREAK").replace(/\bshort\s+break\b/gi,"BREAK").toUpperCase().replace(/\s+/g,"");const letters=Array.from(label);row.push({content:letters[dayIndex]||"",styles:{fontStyle:"bold",fontSize:15,textColor:[55,55,55],fillColor:[232,234,238],valign:"middle",halign:"center",cellPadding:1.2,minCellHeight:0}});return;}const found=items.filter(x=>Number(x.weekday)===Number(day.value)&&Number(x.period)===Number(c.p.number));if(teacher){const parts=[],seen=new Set();found.forEach(item=>{const key=item.simultaneous_group||"";if(key){if(seen.has(key))return;seen.add(key);const streams=[...new Set(found.filter(x=>x.simultaneous_group===key).flatMap(x=>x.simultaneous_streams||[]))];parts.push([item.learning_area_code||item.catalogue_code||item.code||item.learning_area||"—","Simultaneous Lessons",streams.join(", ")||item.teacher_class_label||item.class_label||"Class"].join("\n"));}else parts.push([item.learning_area_code||item.catalogue_code||item.code||item.learning_area||"—",item.teacher_class_label||item.class_label||item.grade_name||"Class",item.teacher_staff_number||item.staff_number||""].filter(Boolean).join("\n"));});row.push({content:parts.join("\n\n"),__navstarParts:parts.length,styles:{fontSize:15,fontStyle:"bold",textColor:[5,5,5],halign:"center",valign:"middle"}});}else{row.push({content:found.map(x=>{const code=x.learning_area_code||x.catalogue_code||x.code||x.learning_area||"—";return x.simultaneous_lesson?code+"\nSimultaneous Lessons\n"+[...new Set(x.simultaneous_streams||[])].join(", "):code}).join("\n"),__navstarParts:found.length});}});return row;});
   const head=["D\nA\nY",...cols.map(c=>c.p?String(c.p.number)+"\n"+String(c.p.start||"")+"–"+String(c.p.end||""):"")];const fullLabel=String(o.classLabel||"").replace(/\s*[·-]\s*TERM\s*[^·-]+$/i,"").trim();if(teacher){header(fullLabel,o.schoolName,"PERSONAL TIMETABLE",o.footerNote||"Navstar Analytics",Number(o.pageNumber||idx+1),Number(o.pageTotal||pages.length),14);}else{doc.setFont("Tinos","bold");doc.setTextColor(...navy);doc.setFontSize(16);doc.text(fullLabel.toLocaleUpperCase(),W/2,14,{align:"center",maxWidth:W-2*M});doc.setFontSize(21);doc.text(String(o.schoolName||"School").toLocaleUpperCase(),W/2,22,{align:"center",maxWidth:W-2*M});doc.setFontSize(18);doc.text("CLASS TIMETABLE",W/2,30,{align:"center",maxWidth:W-2*M});doc.setDrawColor(...navy);doc.setLineWidth(.9);doc.line(M,35,W-M,35);doc.setFont("Tinos","normal");doc.setFontSize(8);doc.setTextColor(...muted);doc.text(String(o.footerNote||"Navstar Analytics"),M,H-5);doc.text("Page "+Number(o.pageNumber||idx+1)+" of "+Number(o.pageTotal||pages.length),W-M,H-5,{align:"right"});}
   const dayWidth=24,breakCols=cols.map((c,i)=>c.b?i+1:null).filter(i=>i!==null),periodCols=cols.length-breakCols.length,breakWidth=breakCols.length?Math.min(8,Math.max(4.5,34/breakCols.length)):0,periodWidth=(W-2*M-dayWidth-breakWidth*breakCols.length)/Math.max(1,periodCols),tableStart=38,tableBottom=H-9,headHeight=13,bodyRowHeight=Math.max(8,(tableBottom-tableStart-headHeight)/Math.max(1,days.length)),maxCellLines=Math.max(1,...body.flatMap(row=>row.slice(1).map(cell=>String(cell&&typeof cell==="object"?cell.content:cell||"").split("\n").length))),classFontSize=23;
   // Draw the weekly class/teacher timetable directly on one A4 landscape page.
   // Avoid AutoTable pagination: it can split a single stream into several pages
   // when a rowspan or a long cell triggers its internal page-break algorithm.
   const left=M,top=tableStart,tableWidth=W-2*M,headerHeight=12,availableHeight=tableBottom-top-headerHeight,rowHeight=availableHeight/Math.max(1,days.length);
   const widths=cols.map(c=>c.b?breakWidth:periodWidth),xPositions=[];let xCursor=left+dayWidth;widths.forEach(w=>{xPositions.push(xCursor);xCursor+=w});
   const drawCell=(x,y,w,h,fill=[255,255,255],line=[70,70,70])=>{doc.setFillColor(...fill);doc.setDrawColor(...line);doc.setLineWidth(.35);doc.rect(x,y,w,h,"FD")};
   const drawText=(value,x,y,w,h,size,bold=true,color=[5,5,5],vertical=false)=>{const lines=String(value??"").split("\n").filter(Boolean);if(!lines.length)return;doc.setFont("Tinos",bold?"bold":"normal");doc.setFontSize(size);doc.setTextColor(...color);if(vertical){const joined=lines.join("");const chars=Array.from(joined);const step=Math.min(Math.max(8,size*.48),(h-3)/Math.max(1,chars.length));const total=step*chars.length;let yy=y+(h-total)/2+step*.72;chars.forEach(ch=>{doc.text(ch,x+w/2,yy,{align:"center",baseline:"middle"});yy+=step});return;}const maxLines=Math.max(1,Math.floor((h-1.2)/(size*.42)));const shown=lines.slice(0,maxLines);const step=Math.min(size*.42,(h-1.2)/Math.max(1,shown.length));const total=step*shown.length;let yy=y+(h-total)/2+step*.78;shown.forEach(line=>{const text=String(line);doc.setFontSize(size);const measured=doc.getTextWidth(text),fitSize=measured>w-1.2?Math.max(teacher?4.5:7,size*(w-1.2)/Math.max(1,measured)):size;doc.setFontSize(fitSize);doc.text(text,x+w/2,yy,{align:"center"});yy+=step;});};
   drawCell(left,top,dayWidth,headerHeight,[232,234,238]);drawText("DAY",left,top,dayWidth,headerHeight,9,true,[55,55,55]);
   cols.forEach((c,i)=>{const xx=xPositions[i],ww=widths[i];drawCell(xx,top,ww,headerHeight,c.b?[232,234,238]:[255,255,255]);if(c.p)drawText(String(c.p.number)+"\n"+String(c.p.start||"")+"–"+String(c.p.end||""),xx,top,ww,headerHeight,Math.max(5,Math.min(7.5,periodWidth*.34)),true,[5,5,5]);});
   cols.forEach((c,i)=>{if(!c.b)return;const xx=xPositions[i],ww=widths[i],label=String(c.b.label||c.b.type||c.b.name||"BREAK").replace(/\bshort\s+break\b/gi,"BREAK").toUpperCase().replace(/\s+/g,"");drawCell(xx,top+headerHeight,ww,availableHeight,[232,234,238]);drawText(label,xx,top+headerHeight,ww,availableHeight,Math.min(20,Math.max(8,ww*1.8)),true,[35,35,35],true);});
   days.forEach((day,ri)=>{const yy=top+headerHeight+ri*rowHeight;drawCell(left,yy,dayWidth,rowHeight,[232,234,238]);drawText(String(day.label||day.name||"").trim().slice(0,3).toUpperCase(),left,yy,dayWidth,rowHeight,16,true,[35,35,35]);const values=cols.map(c=>{if(c.b)return null;const found=items.filter(item=>Number(item.weekday)===Number(day.value)&&Number(item.period)===Number(c.p.number));return teacher?found.map(item=>[item.learning_area_code||item.catalogue_code||item.code||item.learning_area||"—",item.teacher_class_label||item.class_label||item.grade_name||"Class"].join("\n")).join("\n"):found.map(item=>item.learning_area_code||item.catalogue_code||item.code||item.learning_area||"—").join("\n");});for(let ci=0;ci<cols.length;ci++){const c=cols[ci];if(c.b)continue;const value=values[ci]||"";let span=1;if(!teacher&&value&&ci+1<cols.length&&!cols[ci+1].b){const currentAssigned=items.filter(item=>Number(item.weekday)===Number(day.value)&&Number(item.period)===Number(c.p.number)),nextPeriod=cols[ci+1].p,nextAssigned=nextPeriod?items.filter(item=>Number(item.weekday)===Number(day.value)&&Number(item.period)===Number(nextPeriod.number)):[],left=currentAssigned[0],right=nextAssigned[0],sameSession=currentAssigned.length===1&&nextAssigned.length===1&&left&&right&&String(left.lesson_session_id||"")!==""&&String(left.lesson_session_id)===String(right.lesson_session_id)&&String(left.learning_area_id||"")===String(right.learning_area_id||"")&&Number(left.lesson_length)===2&&Number(right.lesson_length)===2&&Number(left.lesson_part)===1&&Number(right.lesson_part)===2&&(left.allow_period_merge===true||left.allow_period_merge===1);if(sameSession)span=2;}let ww=0;for(let k=0;k<span;k++)ww+=widths[ci+k];const xx=xPositions[ci];drawCell(xx,yy,ww,rowHeight);const fontSize=teacher?Math.max(8,Math.min(16,periodWidth*0.72)):23;const assigned=items.filter(item=>Number(item.weekday)===Number(day.value)&&Number(item.period)===Number(c.p.number));const slashCodes=!teacher&&value.includes("/")?value.split("/").map(part=>part.trim()).filter(Boolean):null;const paired=!teacher&&((assigned.length===2)||!!(slashCodes&&slashCodes.length===2));if(paired){const subjectCodes=assigned.length===2?assigned.map(item=>item.learning_area_code||item.catalogue_code||item.code||item.learning_area||"—"):slashCodes;const teacherCodes=assigned.length===2?assigned.map(item=>String(item.teacher_staff_number||item.staff_number||item.teacher_code||item.teacher||"Unassigned").trim()||"Unassigned"):(assigned.length===1?String(assigned[0].teacher_staff_number||assigned[0].staff_number||assigned[0].teacher_code||assigned[0].teacher||"Unassigned").split("/").map(code=>code.trim()||"Unassigned"):[]);doc.setDrawColor(70,70,70);doc.setLineWidth(.45);doc.line(xx+0.5,yy+rowHeight/2,xx+ww-0.5,yy+rowHeight/2);for(let part=0;part<2;part++){const halfY=yy+part*rowHeight/2,halfH=rowHeight/2;drawText(subjectCodes[part]||"—",xx,halfY+1,ww,halfH-1,fontSize,true,[5,5,5]);doc.setFont("Tinos","bold");doc.setFontSize(7.5);doc.setTextColor(45,45,45);doc.text(teacherCodes[part]||"Unassigned",xx+ww-1.2,halfY+3.2,{align:"right"});}}else{drawText(value,xx,yy,ww,rowHeight,fontSize,true,[5,5,5]);if(assigned.length){doc.setFont("Tinos","bold");doc.setFontSize(7.5);doc.setTextColor(45,45,45);assigned.forEach((item,index)=>{const code=String(item.teacher_staff_number||item.staff_number||item.teacher_code||item.teacher||"Unassigned").trim()||"Unassigned";doc.text(code,xx+ww-1.2,yy+3.2+index*3.2,{align:"right"});});}}ci+=span-1;}});

  });
 }
 const name=String(filename||"Navstar-timetable").replace(/[^a-z0-9_-]+/gi,"-");doc.save(name+".pdf");return{pages:doc.internal.getNumberOfPages(),filename:name+".pdf",format:"vector PDF"};
}
async function downloadWholeSchoolDaily(options){
 const o=options||{},days=o.days||[],periods=o.periods||[],breaks=o.breaks||[],items=o.items||[],classes=o.classes||[];
 if(!days.length||!periods.length||!classes.length)throw new Error("The whole-school timetable needs saved lessons, teaching days and class/stream records.");
 // Print the original HTML directly to PDF. No html2canvas, screenshot, raster image,
 // or html2pdf conversion is used; text and table borders remain selectable/vector.
 const escHtml=v=>esc(String(v??""));
 const pages=days.map((day,dayIndex)=>{
  const rows=[],breakByAfter=new Map();breaks.forEach(br=>{const n=Number(br.after_period)||0;if(!breakByAfter.has(n))breakByAfter.set(n,[]);breakByAfter.get(n).push(br)});
  const breakRow=br=>'<tr class="break-row"><th>'+escHtml(String(br.label||br.type||br.name||"BREAK").toUpperCase())+'</th><td colspan="'+classes.length+'"><span>'+escHtml(br.start||"")+' – '+escHtml(br.end||"")+'</span></td></tr>';
  (breakByAfter.get(0)||[]).forEach(br=>rows.push(breakRow(br)));
  periods.forEach(period=>{
   const cells=classes.map(cls=>{
    const found=items.filter(item=>Number(item.weekday)===Number(day.value)&&Number(item.period)===Number(period.number)&&String(item._class_key||"")===String(cls.key));
    const lessons=found.map(item=>'<div class="lesson"><b>'+escHtml(item.learning_area_code||item.code||item.learning_area||"Learning area")+'</b><small>'+escHtml(item.teacher_code||item.teacher||item.teacher_name||"Unassigned")+'</small></div>').join("");
    return '<td class="lesson-cell">'+(lessons||'<span class="empty-slot">—</span>')+'</td>';
   }).join("");
   rows.push('<tr class="period-row"><th><b>'+escHtml(period.number)+'</b><small>'+escHtml(period.start)+'–'+escHtml(period.end)+'</small></th>'+cells+'</tr>');
   (breakByAfter.get(Number(period.number))||[]).forEach(br=>rows.push(breakRow(br)));
  });
  return '<section class="day-page"><header><div class="school">'+escHtml(o.schoolName||"School")+'</div><div class="doc-title">WHOLE-SCHOOL DAILY TIMETABLE</div><div class="day-title">'+escHtml(day.label||day.name||"Day")+'</div><div class="meta">'+escHtml(o.termLabel||"")+' · '+escHtml(o.academicYearLabel||"")+'</div></header><table><thead><tr><th class="time-col">PERIOD / TIME</th>'+classes.map(cls=>'<th>'+escHtml(cls.label)+'</th>').join("")+'</tr></thead><tbody>'+rows.join("")+'</tbody></table><footer><span>Navstar Analytics · Whole-school timetable</span><span>'+escHtml(day.label||"Day")+' · Page '+(dayIndex+1)+' of '+days.length+'</span></footer></section>';
 }).join("");
 const popup=o.popup;
 if(!popup||popup.closed)throw new Error("The whole-school timetable preview could not be opened. Allow pop-ups for this site and try again.");
 const styleText="\n @page{size:A4 landscape;margin:6mm}html,body{margin:0;padding:0}*{box-sizing:border-box}\n .day-page{width:283mm;height:196mm;padding:0;overflow:hidden;page-break-after:always;break-after:page;display:flex;flex-direction:column;background:#fff;font-family:Times New Roman,Times,serif;color:#142b45}\n .day-page:last-child{page-break-after:auto;break-after:auto}\n header{text-align:center;border-bottom:2px solid #173b6d;padding:0 0 3mm;margin-bottom:3mm;flex:none}\n .school{font-size:14pt;font-weight:800;color:#173b6d;text-transform:uppercase}.doc-title{font-size:9pt;font-weight:800;letter-spacing:1px;margin-top:1mm}.day-title{font-size:15pt;font-weight:900;margin-top:1mm;color:#173b6d}.meta{font-size:7pt;color:#52647b;margin-top:1mm}\n table{width:100%;border-collapse:collapse;table-layout:fixed;flex:1}\n th,td{border:1px solid #aeb8c5;padding:1.2mm .7mm;text-align:center;vertical-align:middle;overflow-wrap:anywhere;background:#fff}\n thead th{font-size:clamp(5px,.55vw,8px);font-weight:800;color:#173b6d;height:13mm}\n thead th:first-child{width:18mm}.period-row th{width:18mm;font-size:8pt;color:#173b6d}.period-row th b{display:block;font-size:10pt}.period-row th small{display:block;font-size:6pt;font-weight:500;margin-top:1mm}\n .lesson-cell{padding:.7mm}.lesson{display:flex;flex-direction:column;gap:.5mm;padding:.5mm 0}.lesson+.lesson{border-top:1px solid #cbd3dd}.lesson b{font-size:clamp(7px,.75vw,10px);line-height:1.1;color:#173b6d}.lesson small{font-size:clamp(6px,.62vw,8px);line-height:1.1;color:#3f4e60}.empty-slot{color:#c1c8d1;font-size:7pt}\n .break-row th,.break-row td{height:7mm;padding:1mm;background:#fff;font-size:9pt;font-weight:900;color:#173b6d}.break-row td span{font-size:8pt;font-weight:600}\n footer{display:flex;justify-content:space-between;border-top:1px solid #d6deea;padding-top:1.5mm;margin-top:2mm;font-size:6pt;color:#63748a;flex:none}\n ";
 const html='<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+escHtml(o.schoolName||"School")+' · Whole-school timetable</title><style>'+styleText+'</style></head><body>'+pages+'</body></html>';
 popup.__navstarWholeSchoolData={...o};
 popup.document.open();popup.document.write(html);popup.document.close();popup.focus();

 return{pages:days.length,format:"A4 landscape HTML print-to-PDF",previewReady:true};
}

window.NavstarPDF={download,downloadLandscape,downloadTimetable,downloadWholeSchoolDaily,downloadTimetableVector};
})();