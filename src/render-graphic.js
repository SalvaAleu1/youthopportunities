import { BRAND_LOGO } from "./generated-logo.js";
import { Resvg, initWasm } from "@resvg/resvg-wasm";
import wasm from "@resvg/resvg-wasm/index_bg.wasm";
let initialized;
let fontPromise;
const FONT_URL="https://raw.githubusercontent.com/google/fonts/main/ofl/roboto/Roboto%5Bwdth%2Cwght%5D.ttf";
async function loadFont(){
 if(!fontPromise)fontPromise=(async()=>{
  const response=await fetch(FONT_URL);
  if(!response.ok)throw new Error("Font download failed: HTTP "+response.status);
  const font=new Uint8Array(await response.arrayBuffer());
  if(font.byteLength<10000)throw new Error("Downloaded font is unexpectedly small");
  return font;
 })().catch(error=>{fontPromise=null;throw error;});
 return fontPromise;
}
const escapeXml = value => String(value ?? "").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");
const colors = {Fellowship:["#201938","#f4b95e"],Scholarship:["#0a253a","#e5bd67"],Internship:["#14382d","#b0d58e"],Conference:["#173d52","#80d7cf"],Grant:["#432334","#f4b2c1"],Training:["#473416","#f4c879"],Job:["#142c40","#7bc4e8"],Competition:["#312348","#eab9ff"],Climate:["#103e36","#8ee0ac"],Agriculture:["#284027","#d8cf83"],Technology:["#172c4d","#8ab6ff"],Health:["#183c46","#8fdcda"]};
function lines(text,limit,count){const words=String(text||"").trim().split(/\s+/);const result=[];let current="";for(const word of words){if((current+" "+word).trim().length>limit&&current){result.push(current);current=word;}else current=(current+" "+word).trim();}if(current)result.push(current);if(result.length>count){result.length=count;result[count-1]=result[count-1].slice(0,Math.max(0,limit-2))+"…";}return result;}
function textLines(text,x,y,size,color,weight,limit,count,leading=1.2){return lines(text,limit,count).map((s,i)=>'<text x="'+x+'" y="'+(y+i*size*leading)+'" font-size="'+size+'" font-weight="'+weight+'" fill="'+color+'">'+escapeXml(s)+'</text>').join("");}
function symbolFor(kind,x,y,accent){
 const group=(inner)=>'<g transform="translate('+x+' '+y+')" fill="none" stroke="'+accent+'" stroke-width="13" stroke-linecap="round" stroke-linejoin="round" opacity=".85">'+inner+'</g>';
 const circle=(cx,cy,r)=>'<circle cx="'+cx+'" cy="'+cy+'" r="'+r+'"/>';
 const path=d=>'<path d="'+d+'"/>';
 const symbols={
 fellowship:circle(-90,-50,26)+circle(0,-80,32)+circle(90,-50,26)+path('M-145 90 V25 Q-145 -5 -110 -5 H-70 Q-40 -5 -40 25 V90 M-55 100 V5 Q-55 -30 -20 -30 H20 Q55 -30 55 5 V100 M40 90 V25 Q40 -5 70 -5 H110 Q145 -5 145 25 V90'),
 scholarship:path('M-150 -45 L0 -125 L150 -45 L0 35 Z M-95 10 V90 Q0 160 95 90 V10 M150 -45 V115'),
 technology:path('M-120 -105 H120 V105 H-120 Z M-65 -150 V-105 M0 -150 V-105 M65 -150 V-105 M-65 105 V150 M0 105 V150 M65 105 V150')+circle(0,0,48),
 climate:circle(0,0,130)+path('M-130 0 H130 M0 -130 Q-110 0 0 130 M0 -130 Q110 0 0 130 M-85 -95 Q0 -30 85 95'),
 agriculture:path('M-130 125 L-80 10 L-15 90 L65 -25 L130 125 M0 110 V-125 M0 -70 Q-85 -115 -100 -70 Q-85 -15 0 -25 M0 -35 Q85 -100 105 -40 Q85 15 0 5'),
 health:path('M-50 -135 H50 V-50 H135 V50 H50 V135 H-50 V50 H-135 V-50 H-50 Z'),
 conference:path('M-145 -120 H145 V70 H-145 Z M0 70 V130 M-75 130 H75')+circle(0,-30,35),
 grant:circle(0,0,128)+path('M55 -75 Q-60 -120 -65 -40 Q-65 0 5 0 Q85 5 55 70 Q20 115 -70 80 M0 -125 V125'),
 competition:path('M0 -135 L35 -35 L140 -35 L55 30 L90 130 L0 70 L-90 130 L-55 30 L-140 -35 L-35 -35 Z'),
 job:path('M-145 -65 H145 V105 H-145 Z M-65 -65 V-120 H65 V-65 M-145 10 H145'),
 internship:path('M-145 -65 H145 V105 H-145 Z M-65 -65 V-120 H65 V-65 M-145 10 H145'),
 training:path('M-135 -110 H135 V85 H-135 Z M-85 -50 H85 M-85 0 H45 M-65 130 H65 M0 85 V130')
 };
 return group(symbols[kind]||symbols.training);
}
function inferSymbol(title,category){const t=(title+" "+category).toLowerCase();if(/farm|agri|food|crop|soil/.test(t))return"agriculture";if(/climat|environment|green|sustainab|energy/.test(t))return"climate";if(/\bai\b|digital|tech|software|coding|cyber|data|innovation/.test(t))return"technology";if(/health|medical|nurs|hospital/.test(t))return"health";if(/scholarship|university|student|education/.test(t))return"scholarship";if(/fellowship|leadership|exchange|mentor/.test(t))return"fellowship";if(/conference|summit|forum/.test(t))return"conference";if(/grant|fund|entrepreneur|startup/.test(t))return"grant";if(/competition|contest|challenge/.test(t))return"competition";if(/intern|job|career/.test(t))return"job";return category.toLowerCase();}
function svgFor(d,logo){
 const category=String(d.category||"Opportunity").trim();
 const [bg,accent]=colors[category]||["#183d38","#a3e2c0"];
 const title=String(d.title||"").trim(),org=String(d.organization||"").trim();
 const variant=Number(d.id)%8,kind=inferSymbol(title,category);
 const light=variant%4===2;
 const titleLines=lines(title,32,4);
 const titleSize=titleLines.length>3?49:titleLines.length>2?56:65;
 const titleY=645,orgY=Math.min(850,titleY+titleLines.length*titleSize*1.18+22);
 const infoY=Math.max(895,orgY+70);
 const website=String(d.websiteUrl||d.website_url||"").replace("https://","").replace("http://","");
 const deadline=String(d.deadline||"See opportunity details");
 const fg=light?"#15352c":"#ffffff";
 const top=variant%4===1?'<rect width="24" height="1350" fill="'+accent+'"/>':variant%4===2?'<rect x="48" y="260" width="984" height="910" fill="#ffffff"/>':variant%4===3?'<rect y="280" width="1080" height="8" fill="'+accent+'" opacity=".6"/>':'<rect x="65" y="246" width="950" height="5" fill="'+accent+'"/>';
 const image=logo?'<image href="'+logo+'" x="72" y="64" width="104" height="104" preserveAspectRatio="xMidYMid meet"/>':'<circle cx="124" cy="116" r="52" fill="'+accent+'"/><text x="100" y="128" fill="'+bg+'" font-size="34" font-weight="800">YO</text>';
 const info=(label,value,y)=>value&&y<1015?'<text x="85" y="'+y+'" font-size="22" fill="'+accent+'" font-weight="800">'+label+'</text>'+textLines(value,85,y+36,24,fg,500,58,2,1.2):'';
 const mark='<circle cx="825" cy="416" r="155" fill="'+accent+'" opacity=".12"/><g transform="translate(825 416) scale(.72) translate(-825 -416)">'+symbolFor(kind,825,416,accent)+'</g>';
 return '<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350"><rect width="1080" height="1350" fill="'+bg+'"/>'+top+'<rect width="1080" height="18" fill="'+accent+'"/><g font-family="Roboto,Arial,sans-serif">'+image+'<text x="196" y="124" font-size="31" font-weight="800" fill="#ffffff">YOUTH OPPORTUNITIES</text>'+mark+'<text x="85" y="335" font-size="31" font-weight="800" fill="'+accent+'">'+escapeXml(category.toUpperCase())+'</text>'+textLines(title,85,titleY,titleSize,fg,800,32,4,1.18)+textLines(org,85,orgY,30,fg,600,54,2,1.24)+info("ELIGIBILITY",d.eligibility,infoY)+info("BENEFITS",d.benefits,infoY+95)+'<rect x="65" y="1050" width="950" height="125" fill="'+(light?bg:"#ffffff")+'"/><text x="93" y="1093" font-size="23" font-weight="800" fill="'+(light?"#ffffff":bg)+'">APPLICATION DEADLINE</text>'+textLines(deadline,93,1146,36,light?"#ffffff":bg,800,45,1)+'<rect y="1195" width="1080" height="155" fill="#092c25"/><rect y="1195" width="1080" height="7" fill="'+accent+'"/><text x="68" y="1244" font-size="30" fill="#ffffff" font-weight="800">youthopp.yifoss.org</text><text x="68" y="1281" font-size="19" fill="#ffffff" font-weight="700">OPPORTUNITY DETAILS</text>'+textLines(website,68,1311,19,"#ffffff",500,91,2,1.14)+'</g></svg>';
}
function base64(bytes){let s="";for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(s);}
async function fetchLogo(env,request){
 const urls=[
  "https://raw.githubusercontent.com/SalvaAleu1/youthopportunities/main/logo.png",
  new URL("/logo.png",request.url).href
 ];
 for(let i=0;i<urls.length;i++){
  try{
   const response=i===0?await fetch(urls[i]):await env.ASSETS.fetch(new Request(urls[i]));
   if(!response.ok)continue;
   const bytes=new Uint8Array(await response.arrayBuffer());
   if(bytes.length<100||bytes.length>2_000_000)continue;
   if(bytes[0]===137&&bytes[1]===80&&bytes[2]===78&&bytes[3]===71)return "data:image/png;base64,"+base64(bytes);
   if(bytes[0]===255&&bytes[1]===216)return "data:image/jpeg;base64,"+base64(bytes);
   if(bytes[0]===82&&bytes[1]===73&&bytes[2]===70&&bytes[3]===70)return "data:image/webp;base64,"+base64(bytes);
  }catch(e){console.warn("Logo fetch failed",e.message);}
 }
 throw new Error("Youth Opportunities logo unavailable or invalid; refusing to publish an unbranded graphic");
}
export async function renderOpportunity(d,env,request){if(!initialized)initialized=initWasm(wasm);await initialized;const logo=BRAND_LOGO;const svg=svgFor(d,logo);const font=await loadFont();const resvg=new Resvg(svg,{fitTo:{mode:"original"},font:{fontBuffers:[font],defaultFontFamily:"Roboto",loadSystemFonts:false}});try{return resvg.render().asPng();}finally{resvg.free();}}
