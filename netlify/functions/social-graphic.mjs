import { getStore } from "@netlify/blobs";
import sharp from "sharp";

const BASE = "https://youthopp.yifoss.org";
const themes = {
  scholarship: { bg:"#071A2B", panel:"#0E2A43", accent:"#D7A93D", soft:"#EAF4FF", label:"SCHOLARSHIP", motif:"academic" },
  fellowship:  { bg:"#24123D", panel:"#3A205D", accent:"#FFB84D", soft:"#FFF1D8", label:"FELLOWSHIP", motif:"network" },
  internship:  { bg:"#10251C", panel:"#19382A", accent:"#78D6A0", soft:"#E9F9DF", label:"INTERNSHIP", motif:"career" },
  job:         { bg:"#142033", panel:"#213653", accent:"#66B7FF", soft:"#E5F3FF", label:"CAREER", motif:"career" },
  grant:       { bg:"#29151D", panel:"#48242F", accent:"#F58AA4", soft:"#FFE9EF", label:"GRANT / FUNDING", motif:"funding" },
  competition: { bg:"#17183A", panel:"#27295A", accent:"#9D91FF", soft:"#ECEAFF", label:"COMPETITION", motif:"award" },
  conference:  { bg:"#10233A", panel:"#193654", accent:"#53D5C3", soft:"#E1FFFA", label:"CONFERENCE / SUMMIT", motif:"event" },
  training:    { bg:"#30210D", panel:"#503717", accent:"#FFC861", soft:"#FFF3D8", label:"TRAINING", motif:"learning" },
  opportunity: { bg:"#101B36", panel:"#182A51", accent:"#69A7FF", soft:"#E2EEFF", label:"OPPORTUNITY", motif:"general" }
};

function chooseTheme(category="", title="") {
  const s=(category+" "+title).toLowerCase();
  if (/scholarship|studentship|academic merit/.test(s)) return themes.scholarship;
  if (/fellowship|fellow/.test(s)) return themes.fellowship;
  if (/internship|intern|trainee/.test(s)) return themes.internship;
  if (/\bjob\b|vacancy|career|employment|young professional/.test(s)) return themes.job;
  if (/grant|fund|funding|prize|award/.test(s)) return themes.grant;
  if (/competition|challenge|contest|hackathon/.test(s)) return themes.competition;
  if (/conference|summit|forum|congress/.test(s)) return themes.conference;
  if (/training|course|academy|bootcamp|workshop/.test(s)) return themes.training;
  return themes.opportunity;
}

function motifSvg(theme,id) {
  const variant=Number(id)%4;
  if (theme.motif==="academic") return `<path d="M690 180 L850 105 L1010 180 L850 255 Z" fill="${theme.accent}" opacity=".16"/><path d="M745 235 Q850 305 955 235" fill="none" stroke="${theme.accent}" stroke-width="10" opacity=".14"/>`;
  if (theme.motif==="network") return `<g fill="${theme.accent}" opacity=".16"><circle cx="790" cy="130" r="28"/><circle cx="970" cy="215" r="34"/><circle cx="845" cy="315" r="24"/></g><g stroke="${theme.accent}" stroke-width="7" opacity=".13"><line x1="790" y1="130" x2="970" y2="215"/><line x1="970" y1="215" x2="845" y2="315"/><line x1="845" y1="315" x2="790" y2="130"/></g>`;
  if (theme.motif==="career") return `<rect x="760" y="120" width="230" height="160" rx="28" fill="none" stroke="${theme.accent}" stroke-width="12" opacity=".13"/><path d="M820 120 V85 H930 V120" fill="none" stroke="${theme.accent}" stroke-width="12" opacity=".13"/>`;
  if (theme.motif==="funding") return `<circle cx="880" cy="190" r="115" fill="none" stroke="${theme.accent}" stroke-width="18" opacity=".13"/><path d="M880 110 V270 M830 150 H905 Q950 150 950 190 Q950 230 905 230 H825" fill="none" stroke="${theme.accent}" stroke-width="12" opacity=".13"/>`;
  if (theme.motif==="award") return `<path d="M875 90 L910 155 L985 165 L930 218 L944 292 L875 257 L806 292 L820 218 L765 165 L840 155 Z" fill="${theme.accent}" opacity=".14"/>`;
  if (theme.motif==="event") return `<g stroke="${theme.accent}" stroke-width="11" opacity=".13" fill="none"><path d="M760 115 H990 V310 H760 Z"/><path d="M760 175 H990"/><path d="M815 80 V145 M935 80 V145"/></g>`;
  if (theme.motif==="learning") return `<path d="M760 135 Q850 95 940 135 V300 Q850 260 760 300 Z" fill="none" stroke="${theme.accent}" stroke-width="12" opacity=".14"/><path d="M850 115 V280" stroke="${theme.accent}" stroke-width="10" opacity=".14"/>`;
  return variant%2 ? `<circle cx="910" cy="160" r="170" fill="${theme.accent}" opacity=".10"/>` : `<path d="M760 80 L1040 80 L1040 360 Z" fill="${theme.accent}" opacity=".09"/>`;
}

function esc(v="") {
  return String(v).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
}

function words(text, maxChars, maxLines) {
  const ws=String(text||"").trim().split(/\s+/).filter(Boolean);
  const lines=[]; let line="";
  for (const w of ws) {
    const next=line ? line+" "+w : w;
    if (next.length<=maxChars) line=next;
    else {
      if (line) lines.push(line);
      line=w;
      if (lines.length===maxLines-1) break;
    }
  }
  if (line && lines.length<maxLines) lines.push(line);
  const used=lines.join(" ").split(/\s+/).filter(Boolean).length;
  if (used<ws.length && lines.length) lines[lines.length-1]=lines[lines.length-1].replace(/[.,;:!?-]*$/,"")+"…";
  return lines;
}

function textLines(lines,x,y,size,weight,fill,gap=1.18) {
  return lines.map((l,i)=>`<text x="${x}" y="${y+i*size*gap}" font-family="YOInter" font-size="${size}" font-weight="${weight}" fill="${fill}">${esc(l)}</text>`).join("");
}

function prettyDate(raw) {
  if (!raw) return "Check opportunity page";
  const s=String(raw).trim();
  const m=s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return s;
  const d=new Date(Date.UTC(+m[1],+m[2]-1,+m[3]));
  return new Intl.DateTimeFormat("en-GB",{day:"numeric",month:"long",year:"numeric",timeZone:"UTC"}).format(d);
}

export default async (req) => {
  if (req.method!=="POST") return new Response("Method not allowed",{status:405});
  try {
    const body=await req.json();
    const id=String(body.id||"").trim();
    const title=String(body.title||"").trim();
    const category=String(body.category||"Opportunity").trim();
    const organization=String(body.organization||"").trim();
    const funding=String(body.funding||"").trim();
    const deadline=prettyDate(body.deadline);
    if (!/^\d+$/.test(id) || !title) return Response.json({ok:false,error:"id and title are required"},{status:400});

    const p=chooseTheme(category,title);
    const safeText=(v="")=>String(v).replace(/[<>]/g,"").trim();
    const hash=[...id+"|"+title+"|"+category].reduce((a,ch)=>((a*31+ch.charCodeAt(0))>>>0),2166136261);
    const layout=hash%16;
    const titleLines=words(title, layout%4===3?22:30, layout%5===0?5:4);
    const orgLines=words(organization,40,2);
    const benefitLines=words(funding,36,2);
    const titleText=titleLines.map(safeText).join("\n");
    const orgText=orgLines.map(safeText).join("\n");
    const benefitText=benefitLines.map(safeText).join("\n");
    const titleSize=titleLines.length>=5?48:titleLines.length===4?55:titleLines.length===3?63:70;
    const W=1080,H=1350;

    let image=await sharp({create:{width:W,height:H,channels:4,background:p.bg}}).png().toBuffer();
    const overlays=[];
    const box=(l,t,w,h,b)=>overlays.push({input:{create:{width:w,height:h,channels:4,background:b}},left:l,top:t});
    const txt=(text,l,t,w,h,font,bg,align="left")=>{
      if(!text) return;
      overlays.push({input:{text:{text,font,width:w,height:h,align,rgba:true}},left:l,top:t});
    };
    const circle=async(l,t,size,bg)=>{
      const svg=Buffer.from(`<svg width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg"><circle cx="${size/2}" cy="${size/2}" r="${size/2}" fill="${bg}"/></svg>`);
      overlays.push({input:svg,left:l,top:t});
    };

    // Dynamic system: 16 base compositions + deterministic component variation.
    // Palette comes from opportunity category; composition comes from opportunity identity.
    const family=layout%8;
    const mirror=((hash>>>4)&1)===1;
    const compact=title.length>78;
    const margin=mirror?92:68;
    const titleW=compact?850:900;

    // Decorative components vary independently of the base composition.
    if((hash>>>6)%3===0){ box(0,0,18,H,p.accent); box(18,0,8,H,p.panel); }
    if((hash>>>8)%3===1){ box(0,0,W,22,p.accent); }
    if((hash>>>10)%2===0) await circle(820,80,230,p.panel);
    if((hash>>>11)%3===0) await circle(-120,1090,360,p.accent);

    if(family===0){
      box(58,55,964,1240,p.panel); box(88,155,270,58,p.accent); box(88,995,904,190,"#FFFFFF");
      txt("YOUTH OPPORTUNITIES",88,82,690,48,"800 31px sans","#FFFFFF");
      txt(p.label,108,168,230,36,"800 24px sans",p.bg,"center");
      txt(titleText,88,290,870,370,`800 ${titleSize}px sans`,"#FFFFFF");
      txt(orgText,90,680,840,88,"500 29px sans",p.soft);
      if(benefitText){box(88,795,904,145,p.bg);txt(benefitText,120,825,820,92,"700 32px sans","#FFFFFF");}
    } else if(family===1){
      box(0,0,365,H,p.panel); box(415,118,275,58,p.accent); box(415,790,595,165,p.panel); box(415,1000,595,185,"#FFFFFF");
      txt("YOUTH\nOPPORTUNITIES",58,90,255,120,"800 34px sans","#FFFFFF","center");
      txt(p.label,435,131,235,36,"800 24px sans",p.bg,"center");
      txt(titleText,415,250,595,395,`800 ${Math.max(48,titleSize-7)}px sans`,"#FFFFFF");
      txt(orgText,415,665,590,90,"500 27px sans",p.soft);
      if(benefitText)txt(benefitText,445,825,535,95,"700 30px sans","#FFFFFF");
    } else if(family===2){
      box(0,0,W,330,p.panel); box(68,370,270,58,p.accent); box(68,810,944,145,p.panel); box(68,1000,944,185,"#FFFFFF");
      txt("YOUTH OPPORTUNITIES",68,72,720,48,"800 32px sans","#FFFFFF");
      txt(p.label,88,383,230,36,"800 24px sans",p.bg,"center");
      txt(titleText,68,475,920,310,`800 ${titleSize}px sans`,"#FFFFFF");
      txt(orgText,70,735,875,75,"500 28px sans",p.soft);
      if(benefitText)txt(benefitText,105,838,820,90,"700 32px sans","#FFFFFF");
    } else if(family===3){
      box(55,55,970,1190,p.panel); box(115,150,850,4,p.accent); box(390,185,300,58,p.accent); box(115,980,850,205,"#FFFFFF");
      txt("YOUTH OPPORTUNITIES",190,82,700,48,"800 30px sans","#FFFFFF","center");
      txt(p.label,415,198,250,36,"800 24px sans",p.bg,"center");
      txt(titleText,115,320,850,360,`800 ${titleSize}px sans`,"#FFFFFF","center");
      txt(orgText,145,700,790,90,"500 29px sans",p.soft,"center");
      if(benefitText)txt(benefitText,145,825,790,100,"700 31px sans","#FFFFFF","center");
    } else if(family===4){
      box(0,0,W,210,p.accent); box(55,255,970,700,p.panel); box(55,1000,970,185,"#FFFFFF");
      txt("YOUTH OPPORTUNITIES",60,70,620,48,"800 31px sans",p.bg);
      txt(p.label,730,70,285,42,"800 24px sans",p.bg,"right");
      txt(titleText,95,325,890,365,`800 ${titleSize}px sans`,"#FFFFFF");
      txt(orgText,98,710,840,80,"500 29px sans",p.soft);
      if(benefitText){box(95,815,850,100,p.bg);txt(benefitText,120,835,800,70,"700 29px sans","#FFFFFF");}
    } else if(family===5){
      box(65,65,950,150,p.panel); box(65,255,950,690,"#FFFFFF"); box(65,1000,950,185,p.panel);
      txt("YOUTH OPPORTUNITIES",100,105,610,46,"800 31px sans","#FFFFFF");
      txt(p.label,730,105,245,40,"800 23px sans",p.accent,"right");
      txt(titleText,105,335,870,360,`800 ${titleSize}px sans`,p.bg);
      txt(orgText,108,720,820,85,"500 28px sans",p.panel);
      if(benefitText)txt(benefitText,108,830,820,90,"700 30px sans",p.bg);
    } else if(family===6){
      box(0,0,520,H,p.panel); box(565,70,445,220,p.accent); box(565,330,445,625,p.bg); box(565,1000,445,185,"#FFFFFF");
      txt("YOUTH\nOPPORTUNITIES",80,95,350,115,"800 35px sans","#FFFFFF");
      txt(p.label,600,125,375,45,"800 25px sans",p.bg,"center");
      txt(titleText,70,350,400,470,`800 ${Math.max(45,titleSize-10)}px sans`,"#FFFFFF");
      txt(orgText,70,845,405,100,"500 27px sans",p.soft);
      if(benefitText)txt(benefitText,600,430,375,150,"700 30px sans","#FFFFFF","center");
    } else {
      box(58,55,964,250,p.panel); box(58,350,964,605,p.bg); box(58,1000,964,185,"#FFFFFF");
      txt("YOUTH OPPORTUNITIES",90,95,650,48,"800 31px sans","#FFFFFF");
      txt(p.label,735,95,250,40,"800 23px sans",p.accent,"right");
      txt(titleText,95,425,890,340,`800 ${titleSize}px sans`,"#FFFFFF","center");
      txt(orgText,125,785,830,80,"500 28px sans",p.soft,"center");
      if(benefitText)txt(benefitText,125,875,830,70,"700 29px sans","#FFFFFF","center");
    }

    const deadlineLeft=family===1?445:family===6?600:105;
    const deadlineWidth=family===1?535:family===6?375:820;
    const deadlineBg=(family===5||family===6)?p.panel:p.bg;
    txt("DEADLINE",deadlineLeft,1030,250,34,"800 22px sans",deadlineBg);
    txt(safeText(deadline),deadlineLeft,1072,deadlineWidth,68,"800 41px sans",deadlineBg);
    txt("youthopp.yifoss.org",70,1260,520,42,"700 27px sans","#FFFFFF");
    txt("Verified opportunity details",690,1263,320,35,"600 21px sans",p.soft,"right");

    image=await sharp(image).composite(overlays).png({quality:95,compressionLevel:9}).toBuffer();

    // Add the real Youth Opportunities logo when available. Failure here never blocks rendering.
    try {
      const lr=await fetch(BASE+"/logo-192.png");
      if (lr.ok) {
        const logo=Buffer.from(await lr.arrayBuffer());
        const resized=await sharp(logo).resize(92,92,{fit:"contain"}).png().toBuffer();
        image=await sharp(image).composite([{input:resized,left:900,top:44}]).png().toBuffer();
      }
    } catch {}

    if (Netlify.context?.deploy?.context && Netlify.context.deploy.context !== "production") {
      return Response.json({ok:false,error:"Graphic writes are restricted to production."},{status:403});
    }

    const store=getStore("youth-opportunities-graphics");
    await store.set(`${id}.png`,image);

    return Response.json({
      ok:true,
      opportunity_id:id,
      graphic_url:`${BASE}/graphics/${id}.png`,
      renderer:"dynamic-v6-16-layout-compositions"
    });
  } catch (e) {
    return Response.json({ok:false,error:e?.message||String(e)},{status:500});
  }
};

export const config={path:"/api/social-graphic"};
