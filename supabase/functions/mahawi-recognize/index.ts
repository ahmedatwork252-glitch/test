// Authenticated AudD adapter. Short clips only, never stored by MahawiPlay.
const origins=new Set((Deno.env.get("MAHAWI_WEB_ORIGINS")||"https://ahmedatwork252-glitch.github.io").split(",").map(s=>s.trim()));
Deno.serve(async req=>{
 const origin=req.headers.get("origin")||"";
 const headers:Record<string,string>={"Content-Type":"application/json","Cache-Control":"no-store","Vary":"Origin"};
 if(origins.has(origin))Object.assign(headers,{"Access-Control-Allow-Origin":origin,"Access-Control-Allow-Headers":"authorization, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS"});
 const send=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers});
 if(origin&&!origins.has(origin))return send({error:"Origin not allowed"},403);
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers});
 if(req.method!=="POST")return send({error:"Method not allowed"},405);
 const url=Deno.env.get("SUPABASE_URL"),pub=Deno.env.get("SUPABASE_ANON_KEY"),token=Deno.env.get("AUDD_API_TOKEN");
 if(!url||!pub||!token)return send({error:"Music recognition is not configured"},503);
 try{
 const auth=req.headers.get("authorization")||"";
 if(!/^Bearer [^\s]+$/.test(auth))return send({error:"Sign in first"},401);
 const ah={Authorization:auth,apikey:pub,"Content-Type":"application/json"};
 const identity=await fetch(url+"/auth/v1/user",{headers:ah,signal:AbortSignal.timeout(8000)});
 if(!identity.ok)return send({error:"Session expired"},401);
 const len=Number(req.headers.get("content-length")||0);
 if(len>3_000_000)return send({error:"Audio sample too large"},413);
 const form=await req.formData(),file=form.get("file");
 if(!(file instanceof File)||!file.size||file.size>2_500_000||!/^audio\/|^video\/webm/.test(file.type))return send({error:"Invalid audio clip"},400);
 const quota=await fetch(url+"/rest/v1/rpc/mahawiai_claim",{method:"POST",headers:ah,body:"{}",signal:AbortSignal.timeout(8000)});
 if(!quota.ok)return send({error:"Quota service unavailable"},503);
 if(await quota.json()!==true)return send({error:"Daily service limit reached"},429);
 const input=new FormData();input.append("api_token",token);input.append("file",file,file.name);input.append("return","spotify,apple_music");
 const res=await fetch("https://api.audd.io/",{method:"POST",body:input,signal:AbortSignal.timeout(25000)});
 if(!res.ok)return send({error:"Recognition provider unavailable"},502);
 const out=await res.json();
 if(out.status!=="success")return send({error:"Recognition provider could not process the clip"},502);
 const t=out.result;
 if(!t)return send({result:null});
 if(typeof t.title!=="string"||typeof t.artist!=="string")return send({error:"Invalid provider result"},502);
 return send({result:{title:t.title.slice(0,400),artist:t.artist.slice(0,400),album:String(t.album||"").slice(0,400),art:t.spotify?.album?.images?.[0]?.url||"",link:t.song_link||"",provider:"AudD"}});
 }catch{return send({error:"Recognition request could not complete"},503)}
});
