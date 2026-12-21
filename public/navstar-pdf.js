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
 const o=options||{},days=o.days||[],periods=o.periods||[],breaks=o.breaks||[],items=o.items||[];
 const popup=o.popup||null;
 const title=String(o.title||"Weekly Timetable"),school=String(o.schoolName||""),teacherName=String(o.teacherName||o.staffName||"").trim(),heading=String(o.heading||(teacherName?"TEACHER "+teacherName.toLocaleUpperCase():"WEEKLY CLASS TIMETABLE")).toLocaleUpperCase();
 const classLabel=String(o.classLabel||o.classStream||o.className||title);
 const dayLabel=d=>String(d.label||d.name||"");
 const cols=[],breaksByPeriod=new Map();
 breaks.forEach(br=>{const n=Number(br.after_period)||0;if(!breaksByPeriod.has(n))breaksByPeriod.set(n,[]);breaksByPeriod.get(n).push(br)});
 (breaksByPeriod.get(0)||[]).forEach(item=>cols.push({type:"break",item}));
 periods.forEach(p=>{cols.push({type:"period",period:p});(breaksByPeriod.get(Number(p.number))||[]).forEach(item=>cols.push({type:"break",item}))});
 const entriesAt=(day,period)=>items.filter(x=>Number(x.weekday)===Number(day)&&Number(x.period)===Number(period));
 const lessonKey=x=>String(x.lesson_session_id||"");
 const periodColumnIndex=periodNumber=>cols.findIndex(c=>c.type==="period"&&Number(c.period.number)===Number(periodNumber));
 const timeMinutes=value=>{const parts=String(value||"").split(":").map(Number);return parts.length>=2&&parts.every(Number.isFinite)?parts[0]*60+parts[1]:NaN;};
 const sessionParts=(left,right,leftPart,rightPart)=>{
  if(!left.length||left.length!==right.length)return false;
  const rightBySession=new Map(right.map(item=>[lessonKey(item),item]));
  if(rightBySession.size!==right.length)return false;
  return left.every(item=>{
   const key=lessonKey(item),match=key?rightBySession.get(key):null;
   const continuous=timeMinutes(item.end_time)===timeMinutes(match?.start_time);
   return !!match&&continuous&&Number(item.lesson_length)===2&&Number(match.lesson_length)===2&&Number(item.lesson_part)===leftPart&&Number(match.lesson_part)===rightPart&&String(item.learning_area_id||item.learning_area_code||item.learning_area||"")===String(match.learning_area_id||match.learning_area_code||match.learning_area||"");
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
 const headers='<th class="day-head">DAY</th>'+cols.map(c=>c.type==="period"?'<th class="period-head"><b>'+esc(c.period.number)+'</b><span>'+esc(c.period.start)+' – '+esc(c.period.end)+'</span></th>':'<th class="break-head"><b>'+esc(c.item.label||"BREAK")+'</b><span>'+esc(c.item.start||"")+' – '+esc(c.item.end||"")+'</span></th>').join("");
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
    const label=String(c.item.label||"BREAK").trim().toUpperCase();
    const stacked=Array.from(label.replace(/\\s+/g,"")).map(ch=>'<span>'+esc(ch)+'</span>').join("");
    cells+='<td class="break-cell" rowspan="'+days.length+'" aria-label="'+esc(label)+'"><div class="break-letters">'+stacked+'</div></td>';
   }
  }
  return '<tr>'+cells+'</tr>';
 }).join("");
 const html='<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc(title)+'</title><style>'+
 '@page{size:A4 landscape;margin:7mm}*{box-sizing:border-box}body{margin:0;background:#fff;color:#172b45;font-family:Arial,Helvetica,sans-serif}.toolbar{position:sticky;top:0;display:flex;justify-content:space-between;align-items:center;padding:12px 18px;background:#173b6d;color:#fff;z-index:5}.toolbar button{border:0;border-radius:6px;background:#fff;color:#173b6d;padding:10px 16px;font-weight:700;cursor:pointer}.page{width:100%;max-width:none;margin:12px auto;background:#fff;padding:14px;box-shadow:none}.heading{text-align:center;border-bottom:2px solid #173b6d;padding:0 0 9px;margin-bottom:12px}.heading .school{font-size:20px;font-weight:800;letter-spacing:.3px;color:#173b6d;text-transform:uppercase}.heading .class-stream{font-size:14px;font-weight:700;color:#263d5b;margin-top:5px}.heading .title{font-size:16px;font-weight:800;letter-spacing:.8px;margin-top:6px;color:#173b6d}.period-head,.day-head,.day-name,.break-head{background:#fff!important;color:#173b6d!important;font-weight:800}.day-head,.day-name{width:11%}.day-name{font-size:13px;letter-spacing:.5px}.period-head b{display:block;font-size:17px;line-height:1;text-align:center}.break-head b{display:block;font-size:14px;line-height:1.15;font-weight:900}.period-head span,.break-head span{display:block;font-size:10px;font-weight:600;margin-top:4px}.timetable{width:100%;border-collapse:collapse;table-layout:fixed;background:#fff}.timetable th,.timetable td{border:1px solid #aeb8c5;text-align:center;vertical-align:middle;padding:6px 4px;background:#fff}.break-cell{width:5%;background:#fff!important;padding:0!important;vertical-align:stretch!important;height:100%}.break-letters{height:100%;min-height:100%;display:flex;flex-direction:column;align-items:center;justify-content:space-evenly;padding:12px 0;gap:5px}.break-letters span{display:block;font-size:clamp(19px,2vw,27px);line-height:1.3;font-weight:900;color:#173b6d;letter-spacing:1px}.lesson{height:96px;background:#fff!important;padding:6px!important}.lesson[data-double-session="true"]{background:#fff!important}.parallel-lesson{min-width:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;padding:4px 2px;background:#fff!important}.parallel-lesson+.parallel-lesson{border-top:1px solid #c5ccd5}.subject{display:block;max-width:100%;font-size:clamp(14px,1.45vw,20px);font-weight:900;line-height:1.15;letter-spacing:.35px;white-space:normal;overflow-wrap:anywhere;padding:2px 3px;border-radius:0;background:transparent!important;color:#173b6d}.teacher{font-size:clamp(9px,.9vw,12px);line-height:1.15;color:#39485a;margin-top:2px;overflow-wrap:anywhere;background:transparent!important}.parallel-cell .parallel-lesson{flex:1 1 50%;min-height:0}.parallel-cell .subject{font-size:clamp(12px,1.25vw,17px)}.footer{display:flex;justify-content:space-between;border-top:1px solid #d7e0eb;margin-top:10px;padding-top:7px;color:#64748b;font-size:8px}@media print{body{background:#fff}.toolbar{display:none}.page{max-width:none;margin:0;padding:0;box-shadow:none}.lesson{height:96px;break-inside:avoid}.timetable{break-inside:avoid}.heading{break-after:avoid}.break-letters{min-height:100%}}'+
 '</style></head><body><div class="toolbar"><span>Timetable preview · print-ready PDF</span><button onclick="window.print()">Print / Save as PDF</button></div><main class="page"><header class="heading"><div class="school">'+esc(school||"Institution Name")+'</div><div class="class-stream">'+esc(classLabel)+'</div><div class="title">'+esc(heading)+'</div></header>'+(days.length&&periods.length?'<table class="timetable"><thead><tr>'+headers+'</tr></thead><tbody>'+rows+'</tbody></table>':'<div class="empty-note">No timetable periods were supplied for this class.</div>')+'<footer class="footer"><span>'+esc(o.footerNote||"Navstar Systems")+'</span><span>Generated '+esc(new Date().toLocaleString())+'</span></footer></main></body></html>';
 try{
  await loadPdfLibrary("https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js",()=>typeof window.html2pdf==="function");
  if(typeof window.html2pdf!=="function")throw new Error("PDF download is unavailable. Please check your internet connection and try again.");
  const parsed=new DOMParser().parseFromString(html,"text/html"),page=parsed.querySelector("main.page");
  if(!page)throw new Error("The timetable page could not be prepared.");
  const holder=document.createElement("div");
  holder.style.cssText="position:fixed;left:-12000px;top:0;width:283mm;background:#fff;z-index:-1";
  const style=document.createElement("style");style.textContent=parsed.querySelector("style")?.textContent||"";
  holder.appendChild(style);holder.appendChild(page);document.body.appendChild(holder);
  const slug=(teacherName?"Teacher "+teacherName:classLabel+" timetable").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")||"navstar-timetable";
  try{
   await window.html2pdf().set({
    margin:[7,7,7,7],
    filename:slug+".pdf",
    image:{type:"jpeg",quality:0.99},
    html2canvas:{scale:2,useCORS:true,backgroundColor:"#ffffff",logging:false,scrollX:0,scrollY:0,windowWidth:holder.scrollWidth},
    jsPDF:{unit:"mm",format:"a4",orientation:"landscape",compress:true},
    pagebreak:{mode:["css","legacy"],avoid:["tr","th","td",".heading"]}
   }).from(page).save();
  }finally{holder.remove();if(popup&&!popup.closed)popup.close();}
  return{pages:1,format:"A4 landscape PDF",downloaded:true};
 }catch(error){if(popup&&!popup.closed)popup.close();throw error}
}


async function downloadWholeSchoolDaily(options){
 const o=options||{},days=o.days||[],periods=o.periods||[],breaks=o.breaks||[],items=o.items||[],classes=o.classes||[];
 if(!days.length||!periods.length||!classes.length)throw new Error("The whole-school timetable needs saved lessons, teaching days and class/stream records.");
 await loadPdfLibrary("https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js",()=>typeof window.html2pdf==="function");
 if(typeof window.html2pdf!=="function")throw new Error("PDF download is unavailable. Please check your internet connection and try again.");
 const escHtml=v=>esc(String(v??""));
 const pages=days.map((day,dayIndex)=>{
  const rows=[],breakByAfter=new Map();breaks.forEach(br=>{const n=Number(br.after_period)||0;if(!breakByAfter.has(n))breakByAfter.set(n,[]);breakByAfter.get(n).push(br)});
  const breakRow=br=>'<tr class="break-row"><th>'+escHtml(br.label||"BREAK")+'</th><td colspan="'+classes.length+'"><span>'+escHtml(br.start||"")+' – '+escHtml(br.end||"")+'</span></td></tr>';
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
 const holder=document.createElement("div");holder.style.cssText="position:absolute;left:0;top:0;width:283mm;background:#fff;z-index:2147483647;";
 const style=document.createElement("style");style.textContent=`
 @page{size:A4 landscape;margin:6mm}*{box-sizing:border-box}
 .day-page{width:283mm;height:196mm;padding:0;overflow:hidden;page-break-after:always;break-after:page;display:flex;flex-direction:column;background:#fff;font-family:Arial,Helvetica,sans-serif;color:#142b45}
 .day-page:last-child{page-break-after:auto;break-after:auto}
 header{text-align:center;border-bottom:2px solid #173b6d;padding:0 0 3mm;margin-bottom:3mm;flex:none}
 .school{font-size:14pt;font-weight:800;color:#173b6d;text-transform:uppercase}.doc-title{font-size:9pt;font-weight:800;letter-spacing:1px;margin-top:1mm}.day-title{font-size:15pt;font-weight:900;margin-top:1mm;color:#173b6d}.meta{font-size:7pt;color:#52647b;margin-top:1mm}
 table{width:100%;border-collapse:collapse;table-layout:fixed;flex:1}
 th,td{border:1px solid #aeb8c5;padding:1.2mm .7mm;text-align:center;vertical-align:middle;overflow-wrap:anywhere;background:#fff}
 thead th{font-size:clamp(5px,.55vw,8px);font-weight:800;color:#173b6d;height:13mm}
 thead th:first-child{width:18mm}.period-row th{width:18mm;font-size:8pt;color:#173b6d}.period-row th b{display:block;font-size:10pt}.period-row th small{display:block;font-size:6pt;font-weight:500;margin-top:1mm}
 .lesson-cell{padding:.7mm}.lesson{display:flex;flex-direction:column;gap:.5mm;padding:.5mm 0}.lesson+.lesson{border-top:1px solid #cbd3dd}.lesson b{font-size:clamp(7px,.75vw,10px);line-height:1.1;color:#173b6d}.lesson small{font-size:clamp(6px,.62vw,8px);line-height:1.1;color:#3f4e60}.empty-slot{color:#c1c8d1;font-size:7pt}
 .break-row th,.break-row td{height:7mm;padding:1mm;background:#fff;font-size:9pt;font-weight:900;color:#173b6d}.break-row td span{font-size:8pt;font-weight:600}
 footer{display:flex;justify-content:space-between;border-top:1px solid #d6deea;padding-top:1.5mm;margin-top:2mm;font-size:6pt;color:#63748a;flex:none}
 `;
 holder.appendChild(style);holder.insertAdjacentHTML("beforeend",pages);document.body.appendChild(holder);
 const slug=("whole-school-daily-timetable-"+String(o.academicYearLabel||"").replace(/[^a-z0-9]+/gi,"-")+"-"+String(o.termLabel||"").replace(/[^a-z0-9]+/gi,"-")).toLowerCase().replace(/^-|-$/g,"");
 try{
  // html2canvas can return a blank canvas when its source is positioned far outside the viewport.
  // Keep the export surface in the viewport and wait for its layout before capture.
  await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
  if(document.fonts?.ready)await document.fonts.ready;
  const firstPage=holder.querySelector(".day-page");
  if(!firstPage||firstPage.getBoundingClientRect().width<100||firstPage.getBoundingClientRect().height<100)throw new Error("The whole-school timetable pages could not be laid out for PDF export.");
  await window.html2pdf().set({margin:[6,7,6,7],filename:(slug||"whole-school-daily-timetable")+".pdf",image:{type:"jpeg",quality:.99},html2canvas:{scale:2,useCORS:true,backgroundColor:"#ffffff",logging:false,scrollX:0,scrollY:0,windowWidth:Math.max(holder.scrollWidth,document.documentElement.clientWidth)},jsPDF:{unit:"mm",format:"a4",orientation:"landscape",compress:true},pagebreak:{mode:["css","legacy"],avoid:["tr","th","td"]}}).from(holder).save();
 }finally{holder.remove()}
 return{pages:days.length,format:"A4 landscape PDF",downloaded:true};
}

window.NavstarPDF={download,downloadLandscape,downloadTimetable,downloadWholeSchoolDaily};
})();