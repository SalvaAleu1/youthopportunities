/**
 * Youth Opportunities — Testimonials API
 * Deploy as a Web App (execute as Me; access: Anyone).
 * Run setupTestimonials() once before deployment. Set SHARED_SECRET in
 * Project Settings > Script properties before deploying.
 */
const TAB_NAME = "Testimonials";
const HEADERS = [
  "ID","Submitted At","Full Name","Country","Email","Opportunity Title",
  "Provider","Opportunity Type","Acceptance Year","Discovery Source",
  "Experience","Impact","Rating","Proof URL","Publish Name","Publish Photo",
  "Publication Consent","Verification Status","Review Status","Published At"
];

function setupTestimonials() {
  const props = PropertiesService.getScriptProperties();
  let id = props.getProperty("SPREADSHEET_ID");
  let ss;
  if (id) {
    ss = SpreadsheetApp.openById(id);
  } else {
    ss = SpreadsheetApp.create("Youth Opportunities — Testimonials");
    props.setProperty("SPREADSHEET_ID", ss.getId());
  }
  let sh = ss.getSheetByName(TAB_NAME);
  if (!sh) sh = ss.insertSheet(TAB_NAME);
  if (sh.getLastRow() === 0) {
    sh.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, HEADERS.length).setFontWeight("bold").setBackground("#075f4b").setFontColor("#ffffff");
    sh.autoResizeColumns(1, HEADERS.length);
  }
  return ss.getUrl();
}

function doGet(e) {
  const p = (e && e.parameter) || {};
  if (p.action === "public") return output({ok:true,testimonials:publicTestimonials_()});
  if (p.action === "admin") {
    if (!authorized_(p.token)) return output({ok:false,error:"Unauthorized"},401);
    return output({ok:true,testimonials:allTestimonials_()});
  }
  return output({ok:true,service:"Youth Opportunities testimonials"});
}

function doPost(e) {
  try {
    const body = JSON.parse((e && e.postData && e.postData.contents) || "{}");
    if (!authorized_(body.apiSecret)) return output({ok:false,error:"Unauthorized"},401);
    if (body.action === "submit") return output(submit_(body));
    if (body.action === "review") {
      if (!authorized_(body.token)) return output({ok:false,error:"Unauthorized"},401);
      return output(review_(body));
    }
    return output({ok:false,error:"Unknown action"},400);
  } catch (err) {
    return output({ok:false,error:String(err && err.message || err)},400);
  }
}

function submit_(b) {
  const name = text_(b.name,100), country = text_(b.country,80);
  const email = text_(b.email,180), title = text_(b.opportunity,180);
  const provider = text_(b.provider,180), type = text_(b.type,60);
  const year = text_(b.year,4), source = text_(b.source,80);
  const experience = text_(b.experience,1600), impact = text_(b.impact,1000);
  const rating = Number(b.rating), proof = safeUrl_(b.proof);
  if (!name || !country || !email || !title || !provider || !type || !year || !experience || !impact) return {ok:false,error:"Please complete all required fields."};
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return {ok:false,error:"Enter a valid email address."};
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return {ok:false,error:"Choose a rating from 1 to 5."};
  if (!b.consent || !b.accurate) return {ok:false,error:"Both accuracy and publication consent must be confirmed."};
  const id = Utilities.getUuid();
  const sh = sheet_();
  sh.appendRow([id,new Date(),name,country,email,title,provider,type,year,source,experience,impact,rating,proof,b.publishName === true,b.publishPhoto === true,true,"Pending","Pending",""]);
  return {ok:true,message:"Your story has been received. It will be reviewed before publication.",id:id};
}

function review_(b) {
  const id = text_(b.id,80), status = text_(b.status,20);
  if (!id || !["Approved","Rejected","Pending"].includes(status)) return {ok:false,error:"Invalid review request."};
  const sh = sheet_(), values = sh.getDataRange().getValues();
  const row = values.findIndex((r,i)=>i>0 && String(r[0])===id);
  if (row < 1) return {ok:false,error:"Submission not found."};
  sh.getRange(row+1,19).setValue(status);
  sh.getRange(row+1,20).setValue(status === "Approved" ? new Date() : "");
  return {ok:true,message:"Review status updated."};
}

function publicTestimonials_() {
  return allTestimonials_().filter(t=>t.status==="Approved" && t.consent===true).map(t=>({
    id:t.id,name:t.publishName?t.name.split(" ").slice(0,2).join(" "):"Youth Opportunities community member",
    country:t.country,opportunity:t.opportunity,provider:t.provider,type:t.type,year:t.year,
    experience:t.experience,impact:t.impact,rating:t.rating,photo:""
  }));
}
function allTestimonials_() {
  const values=sheet_().getDataRange().getValues();
  if(values.length<2)return [];
  return values.slice(1).filter(r=>r[0]).map(r=>({
    id:String(r[0]),submitted:r[1] instanceof Date?r[1].toISOString():String(r[1]),
    name:String(r[2]),country:String(r[3]),email:String(r[4]),opportunity:String(r[5]),
    provider:String(r[6]),type:String(r[7]),year:String(r[8]),source:String(r[9]),
    experience:String(r[10]),impact:String(r[11]),rating:Number(r[12]),proof:String(r[13]),
    publishName:r[14]===true,publishPhoto:r[15]===true,consent:r[16]===true,
    verification:String(r[17]||"Pending"),status:String(r[18]||"Pending")
  })).reverse();
}
function sheet_() {
  const id=PropertiesService.getScriptProperties().getProperty("SPREADSHEET_ID");
  if(!id)throw new Error("Run setupTestimonials() first.");
  return SpreadsheetApp.openById(id).getSheetByName(TAB_NAME);
}
function authorized_(token) {
  const secret=PropertiesService.getScriptProperties().getProperty("SHARED_SECRET");
  return !!secret && String(token||"")===secret;
}
function text_(v,max) { return String(v||"").replace(/[<>]/g,"").trim().slice(0,max); }
function safeUrl_(v) { const s=text_(v,500); return /^https:\/\//i.test(s)?s:""; }
function output(data) {
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON);
}
