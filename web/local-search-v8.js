/* Local-first search. Original GPL-3.0-or-later. */
import {fold,similarity} from "./catalog-v4.js";
export function queryScore(track,q){
 const query=fold(q).slice(0,160),tokens=query.split(" ").filter(Boolean);if(!tokens.length)return 0;
 const title=fold(track.title),artist=fold(track.artist),fields=[title,artist,fold(track.album),fold(track.genre),fold(track.mood),fold(track.language),...(Array.isArray(track.aliases)?track.aliases.map(fold):[])].filter(Boolean),words=fields.join(" ").split(" ");
 if(title===query||artist===query)return 1;
 if(fields.some(f=>f.includes(query)))return .94;
 const scores=tokens.map(t=>words.reduce((best,w)=>Math.max(best,t===w?1:w.startsWith(t)&&t.length>=3?.91:t.length<3?0:similarity(t,w)),0));
 if(scores.some(s=>s<.61))return 0;
 return scores.reduce((a,b)=>a+b,0)/scores.length*.88
}
export function searchLocal(rows,query,limit=40){
 return rows.filter(t=>t?.key).map(t=>({t,score:queryScore(t,query)})).filter(x=>x.score>=.63).sort((a,b)=>b.score-a.score||Number(!!a.t.blocked)-Number(!!b.t.blocked)).slice(0,limit).map(x=>x.t)
}
export function restoreCachedTracks(rows,now=Date.now()){
 return rows.filter(t=>t?.providerId&&t.key&&t.source!=="navidrome"&&now-Number(t.cachedAt)<30*86400000).map(({providerId,cachedAt,...t})=>({...t,id:providerId,cacheAgeMs:now-cachedAt}))
}

// Group locally available results without inserting synthetic tracks into the catalog.
export function searchCollections(tracks,lists,kind,query){
 const groups=new Map(),local=new Map(tracks.map(t=>[t.key,t]))
 function add(id,name,artist,rows,art){
  if(!name)return
  if(!groups.has(id))groups.set(id,{id,name,artist,items:[],art,source:'collection'})
  const group=groups.get(id)
  group.items.push(...rows)
  if(!group.art&&art)group.art=art
 }
 if(kind==='playlists'){
  for(const [i,p] of lists.entries()){
   const rows=p.keys.map(key=>local.get(key)||p.tracks?.find(t=>t.key===key)).filter(Boolean)
   add('list:'+i,p.name,rows.length+' tracks',rows,p.art||rows[0]?.art)
  }
 }else for(const t of tracks){
  if(t.metadataOnly||t.blocked)continue
  if(kind==='artists')add('artist:'+fold(t.artist),t.artist,'Artist',[t],t.art)
  if(kind==='albums'&&t.album)add(JSON.stringify(['album',fold(t.album),fold(t.artist)]),t.album,t.artist,[t],t.art)
 }
 return [...groups.values()].map(g=>({g,score:queryScore({title:g.name,artist:kind==='albums'?g.artist:''},query)}))
  .filter(x=>x.score>=.63).sort((a,b)=>b.score-a.score).slice(0,40).map(x=>x.g)
}
