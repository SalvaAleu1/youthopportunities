import { getStore } from "@netlify/blobs";
import sharp from "sharp";

const BASE = "https://youthopp.yifoss.org";
const FONT_URL = "https://raw.githubusercontent.com/google/fonts/main/ofl/inter/Inter%5Bopsz,wght%5D.ttf";
let fontDataPromise;

async function getEmbeddedFont() {
  if (!fontDataPromise) {
    fontDataPromise = fetch(FONT_URL).then(async (r) => {
      if (!r.ok) throw new Error(`Font download failed: HTTP ${r.status}`);
      const buf = Buffer.from(await r.arrayBuffer());
      if (buf.length < 100000) throw new Error("Font download returned an invalid font file.");
      return buf.toString("base64");
    });
  }
  return fontDataPromise;
}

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

    // Fetch and embed the font before rendering. If this fails, return an error instead of publishing a broken graphic.\n    const fontBase64 = await getEmbeddedFont();\n\n    const p=chooseTheme(category,title);
    const titleLines=words(title,28,4);
    const orgLines=words(organization,42,2);
    const benefitLines=words(funding,38,2);
    const titleSize=titleLines.length>=4?61:titleLines.length===3?68:74;
    const benefitBlock=benefitLines.length ? `
      <rect x="76" y="770" width="928" height="176" rx="30" fill="${p.panel}"/>
      <text x="112" y="820" font-family="YOInter" font-size="25" font-weight="700" fill="${p.accent}" letter-spacing="2">SUPPORT</text>
      ${textLines(benefitLines,112,868,35,700,"#FFFFFF",1.2)}
    ` : "";

    const svg=`<svg width="1080" height="1350" viewBox="0 0 1080 1350" xmlns="http://www.w3.org/2000/svg">\n      <style>\n        @font-face {\n          font-family: "YOInter";\n          src: url("data:font/ttf;base64,${fontBase64}") format("truetype");\n          font-style: normal;\n          font-weight: 100 900;\n        }\n        text { font-family: "YOInter"; }\n      </style>
      <rect width="1080" height="1350" fill="${p.bg}"/>
      ${motifSvg(p,id)}
      <circle cx="70" cy="1240" r="280" fill="${p.accent}" opacity=".08"/>
      <rect x="0" y="0" width="18" height="1350" fill="${p.accent}"/>
      <text x="76" y="105" font-family="YOInter" font-size="31" font-weight="800" fill="#FFFFFF" letter-spacing="1.5">YOUTH OPPORTUNITIES</text>
      <rect x="76" y="145" width="250" height="54" rx="27" fill="${p.accent}"/>
      <text x="201" y="181" text-anchor="middle" font-family="YOInter" font-size="25" font-weight="800" fill="${p.bg}">${esc(p.label)}</text>
      ${textLines(titleLines,76,300,titleSize,800,"#FFFFFF",1.16)}
      ${textLines(orgLines,78,665,30,500,p.soft,1.25)}
      ${benefitBlock}
      <rect x="76" y="1000" width="928" height="185" rx="34" fill="#FFFFFF"/>
      <text x="112" y="1055" font-family="YOInter" font-size="24" font-weight="800" fill="${p.bg}" letter-spacing="2">DEADLINE</text>
      <text x="112" y="1123" font-family="YOInter" font-size="44" font-weight="800" fill="${p.bg}">${esc(deadline)}</text>
      <rect x="76" y="1232" width="928" height="2" fill="${p.accent}" opacity=".65"/>
      <text x="76" y="1288" font-family="YOInter" font-size="28" font-weight="700" fill="#FFFFFF">youthopp.yifoss.org</text>
      <text x="1004" y="1288" text-anchor="end" font-family="YOInter" font-size="23" font-weight="600" fill="${p.soft}">Verified opportunity details</text>
    </svg>`;

    let image=await sharp(Buffer.from(svg)).png({quality:95,compressionLevel:9}).toBuffer();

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
      renderer:"deterministic-v3-category-themes"
    });
  } catch (e) {
    return Response.json({ok:false,error:e?.message||String(e)},{status:500});
  }
};

export const config={path:"/api/social-graphic"};
