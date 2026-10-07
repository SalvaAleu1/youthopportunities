import { getStore } from "@netlify/blobs";
import sharp from "sharp";

const BASE = "https://youthopp.yifoss.org";

const palettes = [
  { bg:"#071A2B", panel:"#0E2A43", accent:"#35C6A3", soft:"#D9FFF5" },
  { bg:"#20113A", panel:"#34205A", accent:"#FFB84D", soft:"#FFF1D8" },
  { bg:"#10251C", panel:"#19382A", accent:"#8FD36B", soft:"#E9F9DF" },
  { bg:"#27131A", panel:"#45212D", accent:"#F06A8A", soft:"#FFE5EC" },
  { bg:"#101B36", panel:"#182A51", accent:"#69A7FF", soft:"#E2EEFF" }
];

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
  return lines.map((l,i)=>`<text x="${x}" y="${y+i*size*gap}" font-family="Arial, Helvetica, sans-serif" font-size="${size}" font-weight="${weight}" fill="${fill}">${esc(l)}</text>`).join("");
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

    const p=palettes[Number(id)%palettes.length];
    const titleLines=words(title,28,4);
    const orgLines=words(organization,42,2);
    const benefitLines=words(funding,38,2);
    const titleSize=titleLines.length>=4?61:titleLines.length===3?68:74;
    const benefitBlock=benefitLines.length ? `
      <rect x="76" y="770" width="928" height="176" rx="30" fill="${p.panel}"/>
      <text x="112" y="820" font-family="Arial, Helvetica, sans-serif" font-size="25" font-weight="700" fill="${p.accent}" letter-spacing="2">SUPPORT</text>
      ${textLines(benefitLines,112,868,35,700,"#FFFFFF",1.2)}
    ` : "";

    const svg=`<svg width="1080" height="1350" viewBox="0 0 1080 1350" xmlns="http://www.w3.org/2000/svg">
      <rect width="1080" height="1350" fill="${p.bg}"/>
      <circle cx="970" cy="100" r="250" fill="${p.accent}" opacity=".12"/>
      <circle cx="70" cy="1240" r="280" fill="${p.accent}" opacity=".08"/>
      <rect x="0" y="0" width="18" height="1350" fill="${p.accent}"/>
      <text x="76" y="105" font-family="Arial, Helvetica, sans-serif" font-size="31" font-weight="800" fill="#FFFFFF" letter-spacing="1.5">YOUTH OPPORTUNITIES</text>
      <rect x="76" y="145" width="250" height="54" rx="27" fill="${p.accent}"/>
      <text x="201" y="181" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="25" font-weight="800" fill="${p.bg}">${esc(category.toUpperCase().slice(0,22))}</text>
      ${textLines(titleLines,76,300,titleSize,800,"#FFFFFF",1.16)}
      ${textLines(orgLines,78,665,30,500,p.soft,1.25)}
      ${benefitBlock}
      <rect x="76" y="1000" width="928" height="185" rx="34" fill="#FFFFFF"/>
      <text x="112" y="1055" font-family="Arial, Helvetica, sans-serif" font-size="24" font-weight="800" fill="${p.bg}" letter-spacing="2">DEADLINE</text>
      <text x="112" y="1123" font-family="Arial, Helvetica, sans-serif" font-size="44" font-weight="800" fill="${p.bg}">${esc(deadline)}</text>
      <rect x="76" y="1232" width="928" height="2" fill="${p.accent}" opacity=".65"/>
      <text x="76" y="1288" font-family="Arial, Helvetica, sans-serif" font-size="28" font-weight="700" fill="#FFFFFF">youthopp.yifoss.org</text>
      <text x="1004" y="1288" text-anchor="end" font-family="Arial, Helvetica, sans-serif" font-size="23" font-weight="600" fill="${p.soft}">Verified opportunity details</text>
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
      renderer:"deterministic-v1"
    });
  } catch (e) {
    return Response.json({ok:false,error:e?.message||String(e)},{status:500});
  }
};

export const config={path:"/api/social-graphic"};
