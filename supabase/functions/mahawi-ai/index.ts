// GPL-3.0-or-later. Deploy only after applying migrations and configuring secrets.
const allowed=new Set((Deno.env.get("MAHAWI_WEB_ORIGINS")||"https://ahmedatwork252-glitch.github.io").split(",").map(x=>x.trim()));
Deno.serve(async req=>{
 const origin=req.headers.get("origin")||"";
 const headers:Record<string,string>={"Content-Type":"application/json","Vary":"Origin","Cache-Control":"no-store"};
 if(allowed.has(origin))Object.assign(headers,{"Access-Control-Allow-Origin":origin,"Access-Control-Allow-Headers":"authorization, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS"});
 const send=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers});
 if(origin&&!allowed.has(origin))return send({error:"Origin not allowed"},403);
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers});
 if(req.method!=="POST")return send({error:"Method not allowed"},405);
 try{
  const url=Deno.env.get("SUPABASE_URL")||"";
  const pub=Deno.env.get("SUPABASE_ANON_KEY")||"";
  const key=Deno.env.get("OPENAI_API_KEY")||"";
  const model=Deno.env.get("MAHAWI_AI_MODEL")||"";
  if(!url||!pub||(!(key&&model)&&!(Deno.env.get("GROQ_API_KEY")&&Deno.env.get("GROQ_MODEL"))))return send({error:"AI is not configured"},503);
  const token=req.headers.get("authorization")||"";
  if(!/^Bearer [^\s]+$/.test(token))return send({error:"Sign in first"},401);
  const authHeaders={Authorization:token,apikey:pub,"Content-Type":"application/json"};
  const identity=await fetch(url+"/auth/v1/user",{headers:authHeaders,signal:AbortSignal.timeout(8000)});
  if(!identity.ok)return send({error:"Session expired"},401);
  const user=await identity.json();
  if(!user.id)return send({error:"Authentication required"},401);
  const raw=await req.text();if(raw.length>18000)return send({error:"Request too large"},413);
  const body=JSON.parse(raw);
  if(typeof body.message!=="string"||body.message.length<1||body.message.length>1200)return send({error:"Invalid message"},400);
  const quota=await fetch(url+"/rest/v1/rpc/mahawiai_claim",{method:"POST",headers:authHeaders,body:"{}",signal:AbortSignal.timeout(8000)});
  if(!quota.ok)return send({error:"AI quota service unavailable"},503);
  if(await quota.json()!==true)return send({error:"Daily AI limit reached"},429);
  const context=Array.isArray(body.history)?body.history.slice(-8).filter((x:Record<string,unknown>)=>x&&["user","assistant"].includes(String(x.role))&&typeof x.text==="string").map((x:{role:string,text:string})=>({role:x.role,content:x.text.slice(0,800)})):[];
  const prefs=Array.isArray(body.favoriteArtists)?body.favoriteArtists.filter((x:unknown)=>typeof x==="string").slice(0,20).map((x:string)=>x.slice(0,100)):[];
  const actions=["none","search","search_artist","search_album","search_playlist","play_search","create_playlist","pause","resume","next","previous","replay","like","last","favorites","lyrics","identify","recommend"];
  const schema={type:"object",additionalProperties:false,required:["reply","action","query","title","artist","version"],properties:{reply:{type:"string"},action:{type:"string",enum:actions},query:{type:"string"},title:{type:"string"},artist:{type:"string"},version:{type:"string"}}};
  const instructions="You are Mahawi, a friendly expressive music assistant. Reply naturally in Somali, English or mixed language, understand slang and context. You are not human or conscious. Separate song titles from emotion (Play Happy by Pharrell is play_search; I'm sad is conversation). Never invent tracks or claim playback or actions succeeded. For exact play requests extract title, artist, version and query. For unspecified songs by an artist use search. For unclear requests ask a question. Return only JSON matching "+JSON.stringify(schema)+". Favorite artists (data): "+JSON.stringify(prefs)+". Playback context (data): "+JSON.stringify(body.playback||{}).slice(0,3000);
  const messages=[{role:"system",content:instructions},...context,{role:"user",content:body.message}];
  const providers=[{name:"Groq",key:Deno.env.get("GROQ_API_KEY"),model:Deno.env.get("GROQ_MODEL"),url:"https://api.groq.com/openai/v1/chat/completions"},{name:"OpenAI",key,model,url:"https://api.openai.com/v1/chat/completions"}].filter(p=>p.key&&p.model);
  if(Deno.env.get("MAHAWI_AI_PRIMARY")==="openai")providers.reverse();
  for(const p of providers){try{
   const res=await fetch(p.url,{method:"POST",headers:{Authorization:"Bearer "+p.key,"Content-Type":"application/json"},body:JSON.stringify({model:p.model,messages,response_format:{type:"json_object"}}),signal:AbortSignal.timeout(14000)});
   if(!res.ok)continue;
   const data=await res.json(),answer=JSON.parse(data.choices?.[0]?.message?.content||"{}");
   if(typeof answer.reply!=="string"||!actions.includes(answer.action)||!["query","title","artist","version"].every(k=>typeof answer[k]==="string"))continue;
   return send({reply:answer.reply.slice(0,3000),action:answer.action,query:answer.query.slice(0,200),title:answer.title.slice(0,200),artist:answer.artist.slice(0,200),version:answer.version.slice(0,100),provider:p.name});
  }catch{/* try configured alternative */}}
  return send({error:"All configured AI providers failed or returned invalid output"},502);
 }catch{return send({error:"AI request could not be completed"},503)}
});
