/* Original lightweight artwork palette extraction; no remote service. GPL-3.0-or-later. */
export const DEFAULT_PALETTE={base:"#2b1625",top:"#43283d"};
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
const hex=rgb=>"#"+rgb.map(x=>Math.round(clamp(x,0,255)).toString(16).padStart(2,"0")).join("");
export function luminance(rgb){const c=rgb.map(n=>{n=n/255;return n<=.04045?n/12.92:((n+.055)/1.055)**2.4});return c[0]*.2126+c[1]*.7152+c[2]*.0722}
export function paletteFromPixels(data){
 const bins=new Map();
 for(let i=0;i+3<data.length;i+=4){
  if(data[i+3]<180)continue;const rgb=[data[i],data[i+1],data[i+2]],max=Math.max(...rgb),min=Math.min(...rgb);
  if(max<13||min>245)continue;
  const key=rgb.map(n=>n>>5).join(","),b=bins.get(key)||{sum:[0,0,0],n:0,weight:0};b.n++;rgb.forEach((n,j)=>b.sum[j]+=n);
  b.weight+=.65+(max-min)/Math.max(1,max)*.65;bins.set(key,b)
 }
 const b=[...bins.values()].sort((a,b)=>b.weight-a.weight)[0];
 if(!b)return data.length?{base:"#18181b",top:"#242429"}:DEFAULT_PALETTE;
 const rgb=b.sum.map(n=>n/b.n),peak=Math.max(...rgb),color=rgb.map(n=>peak>0?n/peak:0);
 // Cap lightness for readable white text; keep neutral artwork neutral.
 const top=color.map(n=>14+n*76),base=color.map(n=>9+n*53);
 return {base:hex(base),top:hex(top)}
}
export function createArtworkTheme(root){
 let generation=0,last=null;const cache=new Map();
 const apply=p=>{root.style.setProperty("--lyric-bg",p.base);root.style.setProperty("--lyric-bg-top",p.top)};
 return async function theme(url){
  if(url===last)return;last=url;const g=++generation;
  if(!url){apply(DEFAULT_PALETTE);return}
  if(cache.has(url)){apply(cache.get(url));return}
  apply(DEFAULT_PALETTE);
  try{
   const p=await new Promise((resolve,reject)=>{const img=new Image();img.crossOrigin="anonymous";img.referrerPolicy="no-referrer";const timer=setTimeout(()=>{img.onload=img.onerror=null;img.src="";reject(Error("Artwork timeout"))},4500);
    img.onerror=()=>{clearTimeout(timer);reject(Error("Artwork unavailable"))};img.onload=()=>{clearTimeout(timer);try{const c=document.createElement("canvas");c.width=c.height=40;const ctx=c.getContext("2d",{willReadFrequently:true});ctx.drawImage(img,0,0,40,40);resolve(paletteFromPixels(ctx.getImageData(0,0,40,40).data))}catch(e){reject(e)}};img.src=url});
   cache.set(url,p);if(cache.size>60)cache.delete(cache.keys().next().value);if(g===generation)apply(p)
  }catch{if(g===generation)apply(DEFAULT_PALETTE)}
 }
}
export function seekTime(timestamp,offsetMs,duration){return Math.max(0,Math.min(Number.isFinite(duration)?duration:Infinity,timestamp-offsetMs/1000))}
export function timingKind(rows){return rows.some(l=>l.words?.length)?rows.every(l=>!l.text.trim()||l.words?.length)?"Word timing":"Mixed word and line timing":rows.length?"Line timing":"Unsynchronized lyrics"}
