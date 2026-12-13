import {chromium} from "playwright";
import {writeFileSync} from "node:fs";
const browser=await chromium.launch({headless:true,args:["--autoplay-policy=no-user-gesture-required"]});
try{
 const page=await browser.newPage();await page.goto("http://127.0.0.1:8080/",{waitUntil:"domcontentloaded"});
 const report=await page.evaluate(async()=>{
  const {commonsSearch,authorizedStream}=await import("./open-audio-v7.js");
  const {audiusRequest}=await import("./provider-v6.js");
  const evidence={environment:navigator.userAgent,scope:"Live provider search and actual HTMLAudioElement playback; no generated audio"};
  async function play(src){const a=new Audio();a.preload="auto";a.src=src;try{
   await Promise.race([a.play(),new Promise((_,reject)=>setTimeout(()=>reject(Error("Playback start timed out")),10000))]);
   const start=performance.now();while(a.currentTime<.45&&performance.now()-start<7000)await new Promise(r=>setTimeout(r,100));
   if(a.currentTime<.45)throw Error("Audio clock did not advance");
   const duration=a.duration,initial=a.currentTime;
   if(!Number.isFinite(duration)||duration<3)throw Error("No seekable full recording");
   a.currentTime=Math.min(2,duration/2);await new Promise(r=>setTimeout(r,350));if(a.currentTime<1)throw Error("Seek not verified");
   return {durationSeconds:duration,initialPosition:initial,positionAfterSeek:a.currentTime};
  }finally{a.pause();a.removeAttribute("src");a.load()}}
  async function probe(name,search,source){const result={search:"Not run",playback:[],verified:false};evidence[name]=result;try{const rows=await search();result.search="Returned "+rows.length+" eligible recordings";for(const t of rows.slice(0,4)){try{result.playback.push({id:t.id,title:t.title,...await play(source(t)),status:"Played and seeked"});if(result.playback.filter(x=>x.status==="Played and seeked").length===2)break}catch(e){result.playback.push({id:t.id,title:t.title,status:"Failed",error:String(e.message).slice(0,150)})}}result.verified=result.playback.filter(x=>x.status==="Played and seeked").length>=2}catch(e){result.search="Failed: "+String(e.message).slice(0,160)}}
  await probe("Commons",()=>commonsSearch("classical piano"),authorizedStream);
  await probe("Audius",async()=>{const rows=await audiusRequest("/tracks/search",{query:"classical",limit:15});return rows.filter(t=>/^[A-Za-z0-9_-]+$/.test(t.id)&&t.is_streamable!==false&&t.is_streamable!=="false"&&!t.is_stream_gated&&t.access?.stream!==false&&t.is_available!==false)},t=>"https://api.audius.co/v1/tracks/"+encodeURIComponent(t.id)+"/stream?app_name=MahawiPlay");
  return evidence;
 });writeFileSync("/tmp/mahawi-live-audio.json",JSON.stringify(report,null,2));console.log("V8 live audio evidence:",JSON.stringify(report));
}finally{await browser.close()}
