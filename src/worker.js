import { renderOpportunity } from "./render-graphic.js";
const json=(data,status=200,headers={})=>new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store",...headers}});
const maxBytes=5*1024*1024;
export default {
 async fetch(request,env){
  const url=new URL(request.url);
  if(url.pathname==="/api/testimonials"){
   const scriptUrl=env.TESTIMONIALS_APPS_SCRIPT_URL;
   const sharedSecret=env.TESTIMONIALS_SHARED_SECRET;
   if(!scriptUrl||!sharedSecret)return json({ok:false,error:"Testimonials service is not configured yet."},503);
   const adminToken=env.TESTIMONIALS_ADMIN_TOKEN||"";
   const isAdmin=url.searchParams.get("action")==="admin"||request.headers.get("authorization")==="Bearer "+adminToken;
   if(isAdmin&&(!adminToken||request.headers.get("authorization")!=="Bearer "+adminToken)&&url.searchParams.get("action")==="admin"){
    // The admin dashboard sends its token as a query parameter for GET.
    if(url.searchParams.get("token")!==adminToken)return json({ok:false,error:"Unauthorized"},401);
   }
   try{
    let upstream;
    if(request.method==="GET"){
     const action=url.searchParams.get("action")==="admin"?"admin":"public";
     const token=action==="admin"?sharedSecret:"";
     upstream=await fetch(scriptUrl+"?action="+action+(token?"&token="+encodeURIComponent(token):""));
    }else if(request.method==="POST"){
     const body=await request.json();
     if(body.action==="review"&&request.headers.get("authorization")!=="Bearer "+adminToken)return json({ok:false,error:"Unauthorized"},401);
     upstream=await fetch(scriptUrl,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({...body,apiSecret:sharedSecret,token:sharedSecret})});
    }else return json({ok:false,error:"Method not allowed"},405);
    const result=await upstream.json();
    return json(result,upstream.ok?200:502);
   }catch(error){console.error("Testimonials API failed",error);return json({ok:false,error:"Testimonials service is temporarily unavailable."},502);}
  }
  if(url.pathname==="/api/graphics/health"){
   return json({ok:true,storage_configured:!!env.GRAPHICS_BUCKET,upload_auth_configured:!!env.GRAPHICS_UPLOAD_TOKEN,public_base_configured:!!env.GRAPHICS_PUBLIC_BASE});
  }
  if(url.pathname==="/api/graphics/render"){
   if(request.method!=="POST")return json({ok:false,error:"Method not allowed"},405);
   if(!env.GRAPHICS_UPLOAD_TOKEN)return json({ok:false,error:"Renderer authentication not configured"},503);
   if(request.headers.get("authorization")!=="Bearer "+env.GRAPHICS_UPLOAD_TOKEN)return json({ok:false,error:"Unauthorized"},401);
   if(!env.GRAPHICS_BUCKET||!env.GRAPHICS_PUBLIC_BASE)return json({ok:false,error:"Graphics storage not configured"},503);
   let data;
   try{data=await request.json();}catch{return json({ok:false,error:"Invalid JSON"},400);}
   const id=String(data.id||"").trim();
   if(!/^[0-9]{1,12}$/.test(id)||!String(data.title||"").trim())return json({ok:false,error:"Opportunity ID and title required"},400);
   const websiteUrl=String(data.websiteUrl||data.website_url||"").trim();
   if(!websiteUrl.startsWith("https://youthopp.yifoss.org/"))return json({ok:false,error:"Canonical opportunity URL required"},400);
   try{
    const bytes=await renderOpportunity(data,env,request);
    const key="opportunities/"+id+"/"+crypto.randomUUID()+".png";
    await env.GRAPHICS_BUCKET.put(key,bytes,{httpMetadata:{contentType:"image/png",cacheControl:"public, max-age=31536000, immutable"},customMetadata:{opportunityId:id}});
    return json({ok:true,opportunity_id:id,graphic_url:env.GRAPHICS_PUBLIC_BASE.replace(new RegExp("/+$"),"")+"/"+key,key,width:1080,height:1350});
   }catch(error){console.error("Graphic rendering failed",error);return json({ok:false,error:"Graphic rendering failed: "+String(error.message||error)},500);}
  }
  if(url.pathname==="/api/graphics/upload"){
   if(request.method!=="POST")return json({ok:false,error:"Method not allowed"},405);
   if(!env.GRAPHICS_UPLOAD_TOKEN)return json({ok:false,error:"Server upload token is not configured"},503);
   const auth=request.headers.get("authorization")||"";
   if(auth!==`Bearer ${env.GRAPHICS_UPLOAD_TOKEN}`)return json({ok:false,error:"Unauthorized"},401);
   if(!env.GRAPHICS_BUCKET||!env.GRAPHICS_PUBLIC_BASE)return json({ok:false,error:"Graphics storage is not configured"},503);
   const id=(request.headers.get("x-opportunity-id")||"").trim();
   if(!/^[0-9]{1,12}$/.test(id))return json({ok:false,error:"Valid opportunity ID required"},400);
   const mime=(request.headers.get("content-type")||"").split(";")[0].trim().toLowerCase();
   if(mime!=="image/png")return json({ok:false,error:"Only PNG images accepted"},415);
   const length=Number(request.headers.get("content-length")||0);
   if(length>maxBytes)return json({ok:false,error:"Image too large"},413);
   const bytes=await request.arrayBuffer();
   if(bytes.byteLength<100||bytes.byteLength>maxBytes)return json({ok:false,error:"Invalid image size"},400);
   const b=new Uint8Array(bytes);
   const signature=[137,80,78,71,13,10,26,10];
   if(!signature.every((v,i)=>b[i]===v))return json({ok:false,error:"Invalid PNG file"},400);
   const view=new DataView(bytes);
   const width=view.getUint32(16),height=view.getUint32(20);
   if(width!==1080||height!==1350)return json({ok:false,error:"Image must be 1080 × 1350 pixels"},422);
   // Versioned names prevent replacing existing published graphics.
   const key=`opportunities/${id}/${crypto.randomUUID()}.png`;
   await env.GRAPHICS_BUCKET.put(key,bytes,{httpMetadata:{contentType:"image/png",cacheControl:"public, max-age=31536000, immutable"},customMetadata:{opportunityId:id}});
   return json({ok:true,opportunity_id:id,graphic_url:env.GRAPHICS_PUBLIC_BASE.replace(new RegExp("/+$"),"")+"/"+key,key,width,height});
  }
  if(url.pathname.startsWith("/api/"))return json({ok:false,error:"Unknown API route"},404);
  return env.ASSETS.fetch(request);
 }
};