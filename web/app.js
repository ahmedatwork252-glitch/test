import {parsePlayback,audioDevice,music_control,openKaraoke} from './playback.js'
import {songFinder} from './song-view.js'
import {discovery} from './discovery.js'
import {shortlist} from "./taste.js"
import {keepsake} from './keepsake.js'
import {verses} from './verse.js'
import {sound} from './sound.js'
import {garden} from './garden.js'
import {video as selectVideo} from './video.js'
import {listen} from "./listen.js"
import {suggest,tasteRequest,daily,explain,letter,related,mixPrompt} from './taste.js'
import {backup,reorder} from './library.js'
import {language} from './language.js'
import {studio,request,reload,studioSettings,aiSettings,studioPlays} from './studio.js'
import {transport} from './transport.js'
import {readMusicTags,optimizeCover} from "./local-tags-v8.js";
import {searchLocal,restoreCachedTracks,searchCollections} from "./local-search-v8.js";
import {createArtworkTheme,seekTime,timingKind} from "./lyrics-ui-v8.js";
import {commonsRecording,commonsSearch,personalSearch,personalConnected,setPersonalServer,personalPing,disconnectPersonal,authorizedStream} from "./open-audio-v7.js";
import {localRecognition} from "./local-recognition.js";
import {createRoomSync} from "./room-v6.js";
import {audiusRequest,capabilities,health as providerHealthV6,mergeRecordings,localLyricMatch} from "./provider-v6.js";
import {metadataSearch,artistRecordings,communityChart,rankMatches,selectMatch,parseCommand,providerHealth,fold} from "./catalog-v4.js";
import {setupCompanion} from "./companion.js";
import {setupRecognition} from "./recognition.js";
import {romanize,parts,parseLRC,parseLyrics,parseTTML,validateTimedLines,wordProgress,lookupLyrics,lineAt,norm} from "./lyrics.js";
import * as cloud from "./cloud.js";
/* MahawiPlay web client. GPL-3.0-or-later. No private keys. */
// Strip the single-use fragment before rendering, sharing or navigating.
let ownerLink=location.hash.match(/^#owner=([a-f0-9]{64})$/)?.[1]
if(ownerLink)history.replaceState(null,'',location.pathname+location.search)
const $=id=>document.getElementById(id);
const API="https://api.audius.co/v1";
const read=(k,d)=>{try{return JSON.parse(localStorage.getItem("mp8:"+k))??d}catch{return d}};
const write=(k,v)=>{try{localStorage.setItem("mp8:"+k,JSON.stringify(v));return true}catch{return false}};
const state={page:"home",filter:"tracks",query:"",results:[],tracks:read("trending",[]),artists:read("artists",[]),playlists:read("editorial",[]),favorites:read("favorites",[]),liked:read("liked",[]),history:read("history",[]),events:read("events",{}),lists:read("lists",[]),hidden:read("hidden",[]),local:[],cachedCatalog:[],languages:read("languages",[]),current:null,queue:[],index:-1,shuffle:false,repeat:false,lyrics:[],lyricsRaw:null,checkins:read("checkins",true),loaded:false,loading:true,subpage:null,searchVersion:0};
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=String(text);return n};
const btn=(text,click,cls,aria)=>{const n=el("button",cls,text);n.type="button";if(aria)n.setAttribute("aria-label",aria);n.addEventListener("click",click);return n};
const notice=t=>$("notice").textContent=t;
const arr=v=>Array.isArray(v)?v:[];
const idOK=s=>typeof s==="string"&&/^[A-Za-z0-9_-]{1,80}$/.test(s);
function safeImage(s){if(typeof s==="string"&&s.length<=100000&&/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(s))return s;try{const u=new URL(s);return u.protocol==="https:"&&!u.username&&!u.password?u.href:""}catch{return ""}}
function imageBox(url,cls="cover",fallback="♫"){const x=el("div",cls,fallback);const safe=safeImage(url);if(safe){const img=el("img");img.alt="";img.loading="lazy";img.src=safe;img.referrerPolicy="no-referrer";img.onerror=()=>img.remove();x.append(img)}return x}
const imgFrom=o=>safeImage(o?.["480x480"]||o?.["150x150"]||o?.["1000x1000"]||"");
function normalizeTrack(t){if(!idOK(t?.id)||typeof t.title!=="string"||!t.title.trim())return null;return {id:t.id,key:"a:"+t.id,isrc:t.isrc||"",mbid:t.musicbrainz_id||"",title:t.title,artist:t.user?.name||"Unknown artist",artistId:t.user?.id||"",album:t.album?.playlist_name||t.album?.title||"",art:imgFrom(t.artwork),duration:Number(t.duration)||0,genre:t.genre||"",mood:t.mood||"",source:"audius",plays:Number.isFinite(t.play_count)?t.play_count:null,blocked:t.is_stream_gated===true||t.is_streamable===false||t.is_streamable==="false"||t.access?.stream===false||t.is_available===false}}
function normalizeArtist(a){if(!idOK(a?.id)||!a.name)return null;return {id:a.id,name:a.name,art:imgFrom(a.profile_picture),bio:typeof a.bio==="string"?a.bio:""}}
function normalizePlaylist(p){if(!idOK(p?.id)||!p.playlist_name)return null;return {id:p.id,name:p.playlist_name,art:imgFrom(p.artwork),artist:p.user?.name||"",kind:p.is_album===true?"album":"playlist",source:"audius"}}
function unique(a,key="key"){return [...new Map(a.filter(Boolean).map(x=>[x[key],x])).values()]}
const api=audiusRequest;
function openDB(){return new Promise((ok,bad)=>{const q=indexedDB.open("MahawiPlay8",4);q.onupgradeneeded=()=>{for(const store of ["audio","lyrics","fingerprints","catalog","diary"])if(!q.result.objectStoreNames.contains(store))q.result.createObjectStore(store,{keyPath:"id"})};q.onsuccess=()=>ok(q.result);q.onerror=()=>bad(q.error)})}
async function dbOperation(mode,fn,store="audio"){const db=await openDB();return new Promise((ok,bad)=>{const tx=db.transaction(store,mode);let req;try{req=fn(tx.objectStore(store))}catch(e){db.close();bad(e);return}tx.oncomplete=()=>{db.close();ok(req.result)};tx.onerror=()=>{db.close();bad(tx.error)};tx.onabort=()=>{db.close();bad(tx.error)}})}
async function loadLocal(){try{state.local=(await dbOperation("readonly",s=>s.getAll())).map(({blob,...t})=>t)}catch{notice("Browser audio storage is unavailable.")}}
async function loadCatalog(){try{state.cachedCatalog=restoreCachedTracks(await dbOperation("readonly",s=>s.getAll(null,2000),"catalog"))}catch{state.cachedCatalog=[]}}
function allTracks(){
 const saved=state.lists.flatMap(p=>p.tracks||[])
 const pool=unique([...saved,...state.cachedCatalog,...state.liked,...state.history,...state.tracks,...state.results.filter(t=>t.key),...(state.subpage?.tracks||[]),...state.local,...studio.songs])
 const studioKeys=new Set(studio.songs.map(t=>t.key)),localKeys=new Set(state.local.map(t=>t.key))
 return pool.filter(t=>t.source==="upload"?studioKeys.has(t.key):t.source!=="local"||localKeys.has(t.key))
}
function findTrack(k){return studio.songs.find(t=>t.key===k)||allTracks().find(t=>t.key===k)}
function saveState(){for(const k of ["favorites","liked","history","events","lists","hidden","languages","checkins"])write(k,state[k])}
function liked(t){return state.liked.some(x=>x.key===t.key)}
function toggleLike(t){state.liked=liked(t)?state.liked.filter(x=>x.key!==t.key):unique([t,...state.liked]);saveState();updatePlayer();render()}
function record(t,event){if(!t)return;const v=state.events[t.key]||{plays:0,completed:0,skips:0};v[event]=(v[event]||0)+1;state.events[t.key]=v;saveState()}
function rank(tracks){const fav=new Set(state.favorites.map(a=>a.id));const preferredGenres=new Set(read("genres",[]).map(fold));const genres=Object.create(null);for(const t of state.history){if(t.genre)genres[t.genre]=(genres[t.genre]||0)+1}const max=Math.max(1,...Object.values(genres));const scored=tracks.filter(t=>!t.blocked&&!state.hidden.includes(t.key)).map((t,i)=>({t,score:(fav.has(t.artistId)?20:0)+(liked(t)?20:0)+(preferredGenres.has(fold(t.genre))?12:0)+15*(genres[t.genre]||0)/max+10*Math.min(1,(state.events[t.key]?.completed||0)/3)+5/(i+1)+(state.events[t.key]?.plays?0:5)-8*(state.events[t.key]?.skips||0)})).sort((a,b)=>b.score-a.score);const counts=Object.create(null);return scored.filter(({t})=>{const k=t.artistId||t.artist;counts[k]=(counts[k]||0)+1;return counts[k]<=3}).map(x=>x.t)}
async function refreshHome(){state.loading=true;render();const p=await Promise.allSettled([api("/tracks/trending",{time:"week",limit:40}),api("/playlists/trending",{time:"week",limit:20})]);if(p[0].status==="fulfilled"){const data=unique(arr(p[0].value).map(normalizeTrack));if(data.length){state.tracks=data;write("trending",data);const artists=unique(arr(p[0].value).map(t=>normalizeArtist(t.user)),"id");if(artists.length){state.artists=artists;write("artists",artists)}}}if(p[1].status==="fulfilled"){const data=unique(arr(p[1].value).map(normalizePlaylist),"id");if(data.length){state.playlists=data;write("editorial",data)}}if(!state.tracks.length){try{state.tracks=await communityChart();write("trending",state.tracks)}catch{}}if(!state.tracks.some(t=>!t.blocked)){try{const open=await commonsSearch("classical music");state.tracks=unique([...state.tracks,...open]);write("trending",state.tracks)}catch{}}state.loading=false;state.loaded=true;if(state.page==="home"||state.page==="chart")render();if(p.some(x=>x.status==="rejected"))notice("Some Audius feeds could not load. Saved music and imports remain available.");}
function section(root,title,items,make,more){if(!items.length||state.page==="home"&&!journal.visible(title))return;const sec=el("section","section");const h=el("div","section-head");h.append(el("h2","",title));if(more)h.append(btn("See all ›",more));const rail=el("div","rail");items.forEach(t=>rail.append(make(t)));sec.append(h,rail);root.append(sec)}
function tile(title,sub,art,action,artist=false,selected=false){const b=btn("",action,"tile"+(selected?" selected":""));b.append(imageBox(art,artist?"portrait":"cover",artist?title.slice(0,1):"♫"),el("strong","",title),el("small","",sub));return b}
function trackTile(t,queue=state.tracks){return tile(t.title,t.artist+(t.source==="upload"?" · Studio · "+t.license:t.source==="audius"?" · Audius · Stream only":t.metadataOnly?" · Catalog only":t.source==="commons"?" · "+t.license:t.source==="navidrome"?" · Personal library":""),t.art,()=>t.metadataOnly?catalogOptions(t):playTrack(t,queue))}
function followArtist(a){state.favorites=state.favorites.some(x=>x.id===a.id)?state.favorites.filter(x=>x.id!==a.id):[...state.favorites,a];saveState()}
function artistTile(a,pick=false){
 if(pick)return tile(a.name,state.favorites.some(x=>x.id===a.id)?"Selected":"Artist",a.art,()=>{followArtist(a);preferences(false,true)},true,state.favorites.some(x=>x.id===a.id));
 const card=el("article","artist-feature");const artwork=imageBox(a.art,"artist-photo",a.name.slice(0,1));const photo=btn("",()=>openArtist(a),"artist-photo-button","Open "+a.name);photo.append(artwork);const title=btn(a.name,()=>openArtist(a),"artist-name");const follow=btn(state.favorites.some(x=>x.id===a.id)?"Following":"Follow",()=>{followArtist(a);follow.textContent=state.favorites.some(x=>x.id===a.id)?"Following":"Follow";follow.classList.toggle("following",state.favorites.some(x=>x.id===a.id))},"follow");follow.classList.toggle("following",state.favorites.some(x=>x.id===a.id));card.append(photo,title,el("span","artist-label","Artist"),follow);return card;
}
function trackRow(t,queue){const row=el("div","trackrow"+(state.current?.key===t.key?" playing":""));const meta=btn("",()=>t.metadataOnly?catalogOptions(t):playTrack(t,queue),"meta");meta.append(el("strong","",t.title),el("small","",t.artist+(t.source==="upload"?" · Studio · "+t.license:t.source==="audius"?" · Audius · Stream only":t.metadataOnly?" · Catalog only":t.blocked?" · Restricted":t.source==="local"?" · Offline file":t.source==="commons"?" · "+t.license:t.source==="navidrome"?" · Personal library":" · Online source")));row.append(imageBox(t.art),meta,btn(liked(t)?"♥":"♡",()=>toggleLike(t),liked(t)?"selected":"","Like "+t.title),btn("•••",()=>trackMenu(t),"","Track options"));return row}
function trackList(root,tracks){if(!tracks.length){root.append(el("div","empty","No matching tracks available."));return}for(const t of tracks)root.append(trackRow(t,tracks))}
const scrollPositions={};let searchTimer=0,searchAbort=null;
function setPage(page,fromHistory=false){clearTimeout(searchTimer);searchAbort?.abort();scrollPositions[state.page]=window.scrollY;state.page=page;state.subpage=null;notice("");state.searchVersion++;if(!fromHistory&&location.hash!=="#"+page)history.pushState(null,"","#"+page);render();requestAnimationFrame(()=>window.scrollTo(0,scrollPositions[page]||0))}
window.addEventListener("popstate",()=>{const page=location.hash.slice(1);setPage(["home","search","chart","artists","library"].includes(page)?page:"home",true)});
document.querySelector(".brand").addEventListener("click",e=>{e.preventDefault();setPage("home")});
let singer='',typedTitle=''
function submitSong(title,artist=''){
 typedTitle=title.trim()
 singer=artist.trim()
 state.filter='tracks'
 songs.search(typedTitle,singer)
 search([typedTitle,singer].filter(Boolean).join(' '),true)
}
function hero(root){
 const h=el("div","hero");const c=el("div");
 const f=el("form","hero-search");const input=el("input");input.placeholder="Song by singer, artist or playlist…";input.setAttribute("aria-label","Search music from home");input.required=true;
 const submit=el("button","hero-submit","⌕");submit.setAttribute("aria-label","Submit search");f.append(submit,input);
 f.onsubmit=e=>{e.preventDefault();setPage('search');submitSong(input.value)};
 c.append(f);h.append(c);root.append(h);
}
let homeFilter="All",libraryFilter="",librarySort="recent",libraryKind="All";
const moodWords={Romantic:/romantic|love|jacayl|romance/i,Chill:/chill|calm|relax|ambient|lofi|lo-fi/i,Somali:/somali|soomaali|somalia|somaliland/i};
function collection(title,tracks){state.page="home";state.subpage={title,tracks};render();window.scrollTo(0,0)}
function renderDiscovery(v){
 if(homeFilter==="All"){
 if(studio.banner)v.append(el("p","bulletin",studio.banner))
 const garden=el("section","garden")
 garden.append(el("h2","","Your music, today"),btn("Ask TULIP",openMood),el("i"),el("i"))
 if(journal.visible("Welcome"))v.append(garden)
 const shortcuts=el("div","quick")
 shortcuts.append(btn("Daily mix",()=>recommend(daily(poolForMix()))),btn("Listen Together",()=>rooms()),btn("For you",memories.explore),btn("More",()=>$("profile").click()))
 v.append(shortcuts)
 finder.home(v)
 section(v,"Featured",studio.featured,p=>tile(p.name,"Owner selection","",()=>collection(p.name,p.keys.map(findTrack).filter(Boolean))))
 section(v,"From the studio",studio.songs,t=>trackTile(t,studio.songs))
 }
 const chips=el("div","chips home-chips");for(const k of ["All","Music","Somali","Playlists"])chips.append(btn(k,()=>{homeFilter=k;render()},homeFilter===k?"active":""));v.append(chips);
 const pool=unique([...studio.songs,...state.local,...state.history,...state.liked,...state.tracks]);const playable=pool.filter(t=>!t.blocked&&!t.metadataOnly);
 if(homeFilter==="Podcasts"){v.append(el("div","empty","Podcasts are not available from your connected music sources yet."));return}
 if(homeFilter==="Playlists"){section(v,"Your playlists",state.lists,p=>tile(p.name,p.keys.length+" tracks",p.art||"",()=>openLocalPlaylist(p)));section(v,"Discover playlists",state.playlists.filter(p=>p.kind!=="album"),p=>tile(p.name,p.artist,p.art,()=>openPlaylist(p)));if(!state.lists.length&&!state.playlists.length)v.append(el("div","empty","Create a playlist or search for one."));v.append(btn("New playlist",newPlaylist,"primary"));return}
 if(homeFilter==="Somali"){const t=pool.filter(t=>moodWords.Somali.test([t.genre,t.language,t.title,t.artist].join(" ")));if(t.length)trackList(v,t);else v.append(el("div","empty","No Somali recordings in your saved catalog yet."));v.append(btn("Explore Somali music",()=>{state.filter="tracks";setPage("search");search("Somali")},"primary"));return}
 const used=new Set();const take=(rows,n)=>rows.filter(t=>!used.has(t.key)).slice(0,n).map(t=>{used.add(t.key);return t});
 const recent=take(state.history.filter(t=>!t.blocked),8);if(recent.length&&journal.visible("Recently played")){const sec=el("section","section");const h=el("div","section-head");h.append(el("h2","","Recently played"));sec.classList.add("recent-section");const grid=el("div","jump-grid");for(const t of recent){const b=btn("",()=>playTrack(t,state.history),"jump-item");b.append(imageBox(t.art),el("strong","",t.title));grid.append(b)}sec.append(h,grid);v.append(sec)}
 const ranked=rank(playable);const mixes=[];for(const [name,test] of [["Somali Mix",t=>moodWords.Somali.test([t.genre,t.language,t.title,t.artist].join(" "))],["Romantic Mix",t=>moodWords.Romantic.test([t.genre,t.mood,t.title].join(" "))],["Chill Mix",t=>moodWords.Chill.test([t.genre,t.mood,t.title].join(" "))],["Daily Mix",()=>true]]){const tracks=take(ranked.filter(test),8);if(tracks.length)mixes.push({name,tracks})}
 section(v,"Made for you",mixes,m=>tile(m.name,m.tracks.length+" tracks",m.tracks.find(t=>t.art)?.art||"",()=>collection(m.name,m.tracks)));
 section(v,"Your favorite artists",state.favorites,a=>tile(a.name,"Artist",a.art,()=>openArtist(a),true));
 const trending=take(state.tracks.filter(t=>!t.blocked&&!t.metadataOnly),12);section(v,"Trending now",trending,t=>trackTile(t,trending),()=>setPage("chart"));
 const somali=take(playable.filter(t=>moodWords.Somali.test([t.genre,t.language,t.title,t.artist].join(" "))),12);section(v,"Somali music",somali,t=>trackTile(t,somali));
 section(v,"Based on your listening",take(ranked.filter(t=>!state.events[t.key]?.plays),12),t=>trackTile(t,ranked));
 section(v,"Discover artists",state.artists.filter(a=>!state.favorites.some(f=>f.id===a.id)).slice(0,12),a=>artistTile(a),()=>setPage("artists"));
 section(v,"Explore playlists",state.playlists.filter(p=>p.kind!=="album"),p=>tile(p.name,p.artist,p.art,()=>openPlaylist(p)));
 section(v,"Your playlists",state.lists,p=>tile(p.name,p.keys.length+" tracks",p.art||"",()=>openLocalPlaylist(p)),()=>setPage("library"));
 if(!pool.length){
 const empty=el("div","first-song")
 empty.append(el("h2","","Start your collection"),el("p","","Import music from this device or add songs for everyone in your studio."),btn("Import audio",()=>$("files").click(),"primary"),...(studio.owner?[btn("Shared music",()=>studioSettings(settingsUI()))]:[]))
 if(!state.loading)v.append(empty)
 if(state.loading){const skeleton=el("div","loading-grid");skeleton.setAttribute("role","status");skeleton.setAttribute("aria-label","Loading music");for(let j=0;j<3;j++)skeleton.append(el("div","skeleton-tile"));v.append(skeleton)}}
 const footer=el("div","home-actions");footer.append(btn("Refresh music",refreshHome),btn("Import local audio",()=>$("files").click()));v.append(footer)
}
function editPlaylist(p){const v=modal("Edit playlist");const input=el("input");input.value=p.name;input.maxLength=100;input.setAttribute("aria-label","Playlist name");v.append(input,btn("Save name",()=>{if(input.value.trim()){p.name=input.value.trim();saveState();$("modal").close();openLocalPlaylist(p)}},"primary"));for(const t of p.tracks||[]){const row=el("div","edit-playlist-row");row.append(el("span","",t.title),btn("Remove",()=>{const oldKeys=p.keys.slice(),oldTracks=(p.tracks||[]).slice();p.keys=p.keys.filter(k=>k!==t.key);p.tracks=oldTracks.filter(x=>x.key!==t.key);saveState();editPlaylist(p);$("modalBody").append(btn("Undo removal",()=>{p.keys=oldKeys;p.tracks=oldTracks;saveState();editPlaylist(p)}))}));v.append(row)}
 reorder([...v.querySelectorAll(".edit-playlist-row")],(from,to)=>{
  p.tracks.splice(to,0,p.tracks.splice(from,1)[0]);p.keys=p.tracks.map(t=>t.key)
  saveState();editPlaylist(p);openLocalPlaylist(p)
 })
}
function onboarding(){let step=0;const choices=[["Somali","English","Arabic","Hindi","Other"],["Pop","Hip-hop","R&B","Afrobeats","Jazz","Classical","Electronic","Traditional"]];function done(){write("onboarded",true);saveState();$("modal").close();render()}function screen(){const v=modal(["Welcome to MahawiPlay","Your languages","Your favorite genres","Your favorite artists","Meet TULIP"][step]);v.classList.add("onboarding");v.append(el("p","stepLabel","Step "+(step+1)+" of 5"));if(step===0)v.append(el("div","onboard-flower","✿"),el("h2","","What do you love listening to?"));if(step===1||step===2){const key=step===1?"languages":"genres";const selected=step===1?state.languages:read("genres",[]);const grid=el("div","chips onboarding-options");for(const item of choices[step-1])grid.append(btn(item,()=>{const a=selected.includes(item)?selected.filter(x=>x!==item):[...selected,item];if(step===1)state.languages=a;else write(key,a);saveState();screen()},selected.includes(item)?"active":""));v.append(grid)}if(step===3){const grid=el("div","grid");for(const a of unique([...state.favorites,...state.artists],"id").slice(0,20))grid.append(tile(a.name,state.favorites.some(f=>f.id===a.id)?"Selected":"Artist",a.art,()=>{followArtist(a);screen()},true,state.favorites.some(f=>f.id===a.id)));v.append(grid);if(!grid.children.length)v.append(el("p","sub","Artist discovery is available later from Profile."))}if(step===4)v.append(el("div","onboard-flower","✿"),el("p","sub","Meet your expressive musical companion. You can choose when to use voice."));const actions=el("div","modal-actions");if(step>0)actions.append(btn("Back",()=>{step--;screen()}));actions.append(btn(step===4?"Meet TULIP":"Continue",()=>{if(step===4){done();openMood()}else{step++;screen()}},"primary"),btn("Skip",done));v.append(actions)}screen()}
function browseCategories(v){v.append(el("h2","search-top-label","Browse all"));const grid=el("div","browse-grid");for(const [name,color] of [["Somali","#a92156"],["Pop","#8c386a"],["Hip-Hop","#634183"],["Romantic","#9d3154"],["Chill","#256452"],["Afrobeats","#a15d24"],["Arabic","#2a587f"],["Workout","#923e36"],["Party","#6742a3"],["Focus","#39606f"],["Sleep","#40537d"],["Throwback","#79583c"]]){const b=btn(name,()=>{state.filter="tracks";search(name)},"browse-tile");b.style.background=color;const t=state.tracks.find(t=>t.art&&fold([t.genre,t.language,t.title,t.artist].join(" ")).includes(fold(name)));if(t)b.append(imageBox(t.art,"cover",""));grid.append(b)}v.append(grid)}
function renderSidebarPlaylists(){const root=$("sidebarPlaylists");root.replaceChildren();for(const p of state.lists)root.append(btn(p.name,()=>{setPage("library");openLocalPlaylist(p)},"sidebar-playlist"))}
function libraryEntry(title,description,art,action,artist=false,liked=false){const b=btn("",action,"library-entry");const cover=imageBox(art,artist?"portrait":"cover",liked?"♥":artist?title.slice(0,1):"♫");if(liked)cover.classList.add("liked-cover");const copy=el("div","library-copy");copy.append(el("strong","",title),el("small","",description));b.append(cover,copy);return b}
function render(){document.body.dataset.page=state.page;renderSidebarPlaylists();const oldInput=document.activeElement;const searchFocused=["liveSearch","singerSearch"].includes(oldInput?.id);const cursor=searchFocused?oldInput.selectionStart:null;const v=$("view");v.replaceChildren();const labels={home:"Home",search:"Search",chart:"Mahawi Chart",artists:"Music encyclopedia",library:"Your library"};$("heading").textContent=state.subpage?.title||(state.page==="home"?"MahawiPlay":labels[state.page])||"Home";$("greetingText").textContent=state.page==="home"?(new Date().getHours()<12?"Good morning.":new Date().getHours()<18?"Good afternoon.":"Good evening."):"YOUR MUSIC, YOUR WAY";document.querySelectorAll("#nav button").forEach(b=>b.classList.toggle("active",b.dataset.page===state.page));
if(state.subpage){const sub=state.subpage;v.append(btn("‹ Back",()=>{state.subpage=null;render()},"back-link"));const banner=el("div","detail-banner"+(sub.artist?" artist-banner":""));banner.append(imageBox(sub.art,"cover"));const copy=el("div","banner-copy");copy.append(el("p","eyebrow",sub.artist?"ARTIST PROFILE":sub.kind==="album"?"ALBUM":"COLLECTION"),el("h2","",sub.title));if(sub.bio)copy.append(el("p","sub",sub.bio));const controls=el("div","banner-actions");controls.append(btn("▶ Play",()=>{const playable=(sub.tracks||[]).filter(t=>!t.blocked&&!t.metadataOnly);if(playable.length)playTrack(playable[0],playable);else notice("No playable recording returned.")},"primary"));if(sub.artist)controls.append(btn(state.favorites.some(a=>a.id===sub.artist.id)?"Following":"Follow",()=>{followArtist(sub.artist);render()},"glass-button"));if(sub.localPlaylist)controls.append(btn("Edit playlist",()=>editPlaylist(sub.localPlaylist),"glass-button"));copy.append(controls);banner.append(copy);v.append(banner);if(sub.loading)v.append(el("p","statusline","Loading catalog…"));else {if(sub.artist&&sub.tracks?.length)v.append(el("h2","search-top-label","Popular songs"));trackList(v,sub.tracks||[])}return}
if(state.page==="home"){hero(v);renderDiscovery(v);}

if(state.page==="search"){
 const form=el("form","songForm")
 const i=el("input"),artist=el("input")
 i.id="liveSearch";artist.id="singerSearch"
 i.placeholder=state.filter==="tracks"?"Song title":"Search "+state.filter
 i.value=typedTitle||state.query;artist.value=singer
 i.maxLength=80;artist.maxLength=60
 i.setAttribute("aria-label","Search music");artist.setAttribute("aria-label","Singer or artist")
 const field=(name,node)=>{const label=el("label","",name);label.append(node);return label}
 const clear=btn("Clear",()=>{searchAbort?.abort();clearTimeout(searchTimer);state.searchVersion++;state.query=typedTitle=singer="";songs.reset();state.results=[];render();$("liveSearch")?.focus()})
 const go=el("button","primary","Search");go.type="submit"
 const row=el("div","songActions")
 row.append(go,clear,btn("Identify",()=>recognition.open(),"","Identify music from search"))
 const isSong=state.filter==="tracks"
 form.append(field(isSong?"Song":"Search",i))
 if(isSong)form.append(field("Singer",artist))
 form.append(row)
 form.onsubmit=e=>{
  e.preventDefault();clearTimeout(searchTimer)
  if(!i.value.trim()&&(!isSong||!artist.value.trim())){i.focus();return}
  if(isSong)submitSong(i.value,artist.value)
  else search(i.value)
 }
 const edit=()=>{
  clearTimeout(searchTimer);searchAbort?.abort();songs.reset();state.searchVersion++
  typedTitle=i.value;singer=isSong?artist.value:""
  state.query=[typedTitle,singer].filter(Boolean).join(" ").trim()
  if(!state.query){state.results=[];render();return}
  searchTimer=setTimeout(()=>search(state.query,true),550)
 }
 i.oninput=artist.oninput=edit
 v.append(form)
 if(searchFocused){
  const next=oldInput.id==="singerSearch"&&isSong?artist:i
  next.focus({preventScroll:true})
  const pos=Math.min(cursor??next.value.length,next.value.length);next.setSelectionRange(pos,pos)
 }
 const ch=el("div","chips");for(const [k,n] of [["tracks","Songs"],["artists","Artists"],["albums","Albums"],["playlists","Playlists"]])ch.append(btn(n,()=>{state.filter=k;search(state.query||i.value)},state.filter===k?"active":""));v.append(ch);if(state.query){if(state.filter==="tracks"){songs.show(v);if(state.results.length){v.append(el("h3","search-top-label",v.querySelector(".songSheet")?"Catalog results":"Top result"));const top=el("div","top-result");top.append(trackRow(state.results[0],state.results));v.append(top);if(state.results.length>1){v.append(el("h3","search-top-label","Songs"));trackList(v,state.results.slice(1))}}else if(!v.querySelector(".songSheet"))trackList(v,[])}else{const grid=el("div","grid");state.results.forEach(x=>grid.append(x.source==="collection"?tile(x.name,x.artist,x.art,()=>collection(x.name,x.items),state.filter==="artists"):state.filter==="artists"?artistTile(x):tile(x.name,x.artist,x.art,()=>openPlaylist(x))));v.append(grid);if(!state.results.length)v.append(el("p","statusline","No results to display."))}}else {const recent=read("searchHistory",[]);if(recent.length){v.append(el("h3","search-top-label","Recent searches"));const chips=el("div","chips");recent.slice(0,8).forEach(q=>chips.append(btn(q,()=>search(q))));chips.append(btn("Clear",()=>{write("searchHistory",[]);render()}));v.append(chips)}browseCategories(v);section(v,"Popular artists",state.artists.slice(0,12),a=>artistTile(a))};}
if(state.page==="chart"){v.append(el("p","sub","Provider community rankings · metadata entries cannot be streamed."));section(v,"Popular artists",state.artists,a=>artistTile(a));trackList(v,state.tracks);v.append(btn("Refresh",refreshHome));}
if(state.page==="artists"){const f=el("form","searchform");const i=el("input");i.placeholder="Find an artist";f.append(i,el("button","primary","Search"));f.onsubmit=e=>{e.preventDefault();state.filter="artists";setPage("search");search(i.value)};v.append(f);const g=el("div","grid");unique([...state.favorites,...state.artists],"id").forEach(a=>g.append(artistTile(a)));v.append(g);if(!g.children.length)v.append(el("div","empty","Artist feed unavailable. Search for an artist or retry."));v.append(btn("Choose favorite artists",()=>preferences(false)),btn("Refresh",refreshHome));}
if(state.page==="library"){const filters=el("div","chips library-filters");for(const k of ["All","Songs","Playlists","Artists","Albums","Local Music"])filters.append(btn(k,()=>{libraryKind=k;render()},libraryKind===k?"active":""));v.append(filters)
const library=unique([...studio.songs,...state.local,...state.liked,...state.history,...state.lists.flatMap(p=>p.tracks||[])])
if(studio.owner&&libraryKind==="All")v.append(btn("Shared music",()=>studioSettings(settingsUI())))
if(libraryKind==="Songs"){trackList(v,library);return}
if(["Artists","Albums"].includes(libraryKind)){
 const k=libraryKind==="Artists"?"artist":"album"
 for(const name of new Set(library.map(t=>t[k]).filter(Boolean)))v.append(btn(name,()=>collection(name,library.filter(t=>t[k]===name))))
}
if(libraryKind==="Playlists"){section(v,"Your playlists",state.lists,p=>tile(p.name,p.keys.length+" tracks",p.art||"",()=>openLocalPlaylist(p)));v.append(btn("New playlist",newPlaylist,"primary"));return}if(libraryKind==="Artists"){section(v,"Followed artists",state.favorites,a=>artistTile(a));return}if(libraryKind==="Albums"){const albums=state.playlists.filter(p=>p.kind==="album");section(v,"Available albums",albums,p=>tile(p.name,p.artist,p.art,()=>openPlaylist(p)));if(!albums.length&&!library.some(t=>t.album))v.append(el("p","sub","No albums currently available."));return}if(libraryKind==="Local Music"){v.append(btn("Import audio",()=>$("files").click(),"primary"));trackList(v,state.local);return}const libTools=el("div","library-tools");const libInput=el("input");libInput.placeholder="Search your library";libInput.value=libraryFilter;libInput.addEventListener("input",()=>{libraryFilter=libInput.value;render();const next=document.querySelector(".library-tools input");next?.focus();next?.setSelectionRange(libraryFilter.length,libraryFilter.length)});const sort=el("select");for(const [k,n] of [["recent","Recently added"],["title","Title A–Z"],["artist","Artist A–Z"]]){const o=el("option","",n);o.value=k;sort.append(o)}sort.value=librarySort;sort.onchange=()=>{librarySort=sort.value;render()};libTools.append(libInput,sort);v.append(libTools);if(libraryFilter.trim()||librarySort!=="recent"){const q=fold(libraryFilter);const found=q?searchLocal(library,q,library.length):library;if(librarySort!=="recent")found.sort((a,b)=>String(a[librarySort]||"").localeCompare(String(b[librarySort]||"")));trackList(v,found);return}v.append(btn("＋ Import audio",()=>$("files").click(),"primary"),btn("＋ New playlist",newPlaylist));const overview=el("div","library-overview");overview.append(libraryEntry("Liked songs","Playlist · "+state.liked.length+" songs","",()=>$("headerFavorites").click(),false,true));for(const p of state.lists)overview.append(libraryEntry(p.name,"Playlist · "+p.keys.length+" tracks",p.art||p.tracks?.find(t=>t.art)?.art||"",()=>openLocalPlaylist(p)));for(const a of state.favorites)overview.append(libraryEntry(a.name,"Artist",a.art,()=>openArtist(a),true));v.append(overview);const h=el("h2","","Offline music");v.append(h);if(state.local.length)trackList(v,state.local);else v.append(el("div","empty","Import audio files you own or have permission to use. They will be stored in this browser for offline listening."));section(v,"Listening history",state.history,t=>trackTile(t,state.history));}}
async function search(q,keepFields=false){
 if(!keepFields){clearTimeout(searchTimer);typedTitle=singer='';songs.reset()}
 q=String(q||"").trim();if(!q){render();return}write("searchHistory",[q,...read("searchHistory",[]).filter(x=>x!==q)].slice(0,20));state.query=q;state.page="search";state.subpage=null;if(location.hash!=="#search")history.pushState(null,"","#search");searchAbort?.abort();searchAbort=new AbortController();const signal=searchAbort.signal;const version=++state.searchVersion,kind=state.filter;state.results=[];render();notice("Finding your music…");
const endpoint=kind==="tracks"?"/tracks/search":kind==="artists"?"/users/search":"/playlists/search";const fn=kind==="tracks"?normalizeTrack:kind==="artists"?normalizeArtist:normalizePlaylist;
const localPool=allTracks()
const immediate=kind==="tracks"?searchLocal(localPool,q):searchCollections(localPool,[...state.lists,...studio.featured],kind,q);if(immediate.length){state.results=immediate;render();notice("Showing saved results while searching online…")}
const jobs=[api(endpoint,{query:q,limit:40},signal).then(v=>arr(v).map(fn).filter(x=>x&&(kind!=="albums"||x.kind==="album"))),metadataSearch(q,kind)];if(kind==="tracks"){jobs.push(commonsSearch(q,signal));if(personalConnected())jobs.push(personalSearch(q,signal))}const answers=await Promise.allSettled(jobs);if(version!==state.searchVersion)return;
const remote=answers.flatMap(x=>x.status==="fulfilled"?x.value:[]),local=immediate;const cached=read("search:"+kind+":"+q.toLowerCase().slice(0,100),[]);
let data=kind==="tracks"?mergeRecordings([...local,...remote,...(remote.length?[]:cached)]):unique([...local,...remote,...(remote.length?[]:cached.filter(t=>t.source!=="collection"))],"id");if(kind==="tracks"){
 const preferred=new Set(immediate.map(t=>t.key))
 data=rankMatches(data,{query:q}).sort((a,b)=>Number(!!a.blocked||!!a.metadataOnly)-Number(!!b.blocked||!!b.metadataOnly)||Number(preferred.has(b.key))-Number(preferred.has(a.key)))
}state.results=data;write("search:"+kind+":"+q.toLowerCase().slice(0,100),data.filter(t=>!["navidrome","collection","local","upload"].includes(t.source)));if(kind==="tracks")for(const t of data.filter(t=>t.source!=="navidrome"&&t.source!=="local"&&t.source!=="upload"))dbOperation("readwrite",x=>x.put({...t,id:t.key,providerId:t.id,cachedAt:Date.now()}),"catalog").catch(()=>{});if(kind==="tracks")state.cachedCatalog=unique([...data.filter(t=>t.source!=="navidrome"&&t.source!=="local"&&t.source!=="upload"),...state.cachedCatalog]).slice(0,2000);notice(answers.some(x=>x.status==="rejected")?"Some music sources are unavailable. You can still browse the results below.":"");render();return data}
async function openArtist(a){if(a.mbid){const sub={title:a.name,art:a.art,bio:a.bio,artist:a,tracks:[],loading:true};state.subpage=sub;render();try{sub.tracks=await artistRecordings(a)}catch{notice("Artist catalog unavailable.")}sub.loading=false;if(state.subpage===sub)render();return}const sub={title:a.name,art:a.art,bio:a.bio,artist:a,tracks:[],loading:true};state.subpage=sub;render();try{sub.tracks=unique(arr(await api("/users/"+a.id+"/tracks",{limit:50})).map(normalizeTrack));write("artist:"+a.id,sub.tracks)}catch{sub.tracks=read("artist:"+a.id,[]);notice("Artist feed unavailable. Showing cached tracks.")}sub.loading=false;if(state.subpage===sub)render()}
async function openPlaylist(p){if(p.source==="musicbrainz"){const v=modal(p.name);v.append(el("p","sub","Album metadata · playback not provided"),btn("View on MusicBrainz",()=>window.open(p.external,"_blank","noopener,noreferrer")));return}const sub={title:p.name,art:p.art,kind:p.kind,tracks:[],loading:true};state.subpage=sub;render();try{sub.tracks=unique(arr(await api("/playlists/"+p.id+"/tracks",{limit:100})).map(normalizeTrack));write("playlist:"+p.id,sub.tracks)}catch{sub.tracks=read("playlist:"+p.id,[]);notice("Playlist feed unavailable. Showing cached tracks.")}sub.loading=false;if(state.subpage===sub)render()}
function openLocalPlaylist(p){state.subpage={title:p.name,art:p.art||"",localPlaylist:p,tracks:p.keys.map(k=>findTrack(k)||p.tracks?.find(t=>t.key===k)).filter(Boolean)};render()}
function modal(title){$("modal").scrollTop=0;$("modalBody").scrollTop=0;$("modal").classList.remove("track-sheet");$("modalBody").classList.remove("onboarding","just-us","preferencesGrid","settingsPage","aiPage","videoGlass");$("modalTitle").textContent=title;$("modalBody").replaceChildren();if(!$("modal").open)$("modal").showModal();return $("modalBody")}
function newPlaylist(){const v=modal("Create a playlist");const f=el("form","searchform");const i=el("input");i.placeholder="Playlist name";i.required=true;i.maxLength=100;f.append(i,el("button","primary","Create"));f.onsubmit=e=>{e.preventDefault();if(!i.value.trim())return;state.lists.push({id:crypto.randomUUID(),name:i.value.trim(),keys:[],tracks:[]});saveState();$("modal").close();setPage("library")};v.append(f)}
function editLocalTrack(t){const v=modal("Edit recording information");const fields={};for(const key of ["title","artist","album","genre","language"]){const label=el("label","tag-field",key[0].toUpperCase()+key.slice(1));const input=el("input");input.value=t[key]||"";input.maxLength=300;input.setAttribute("aria-label","Recording "+key);label.append(input);v.append(label);fields[key]=input}const label=el("label","tag-field","Album artwork (optional)");const file=el("input");file.type="file";file.accept="image/jpeg,image/png,image/webp";file.id="localCoverFile";label.append(file);v.append(label);const result=el("p","sub","Changes affect this device's copy only.");v.append(result,btn("Save recording information",async()=>{try{const original=await dbOperation("readonly",s=>s.get(t.id));if(!original)throw Error("Recording missing");const edit={};for(const [key,input] of Object.entries(fields))edit[key]=input.value.trim();if(!edit.title||!edit.artist){result.textContent="Title and artist are required.";return}if(file.files[0]){edit.art=await optimizeCover(file.files[0]);if(!edit.art){result.textContent="Choose a supported image under 5 MB.";return}}const updated={...original,...edit,metadataSource:"user"};await dbOperation("readwrite",s=>s.put(updated));const {blob,...summary}=updated;const replace=x=>x.key===t.key?summary:x;for(const key of ["history","liked","queue","results"])state[key]=state[key].map(replace);state.lists.forEach(p=>{p.tracks=(p.tracks||[]).map(replace)});if(state.current?.key===t.key){state.current=summary;$("art").dataset.track="";$("fullLyricsArt").dataset.track="";updatePlayer()}saveState();await loadLocal();$("modal").close();render();notice("Recording information saved.")}catch(e){result.textContent="Unable to update this file."}},"primary"))}
function trackMenu(t){if(t.source==="sequence"){soundPanel();return}const v=modal(t.title);$("modal").classList.add("track-sheet");const header=el("div","sheet-track"),info=el("div");info.append(el("strong","",t.title),el("small","",t.artist));header.append(imageBox(t.art),info);v.append(header);v.append(el("p","sub",[t.artist,t.originalSource||t.source,t.license||"No redistribution permission supplied"].join(" · ")));v.append(el("p","sub",explain(t,state,read("genres",[]))),btn("Music diary",()=>memories.diary(t)),btn("Similar songs",()=>{
 const tracks=related(t,allTracks().filter(x=>!state.hidden.includes(x.key)))
 if(!tracks.length){v.append(el("p","sub","No similar recordings in this catalog."));return}
 $("modal").close();collection("More like "+t.title,tracks)
}))
if(t.source==="upload")v.append(btn("Music letter",()=>letter(t,{modal,btn,el})))
if(t.source==="upload"&&t.offline)v.append(btn("Save offline",async()=>{
 try{
  const response=await fetch("/offline/"+t.id)
  if(!response.ok)throw Error()
  const blob=await response.blob(),id="offline-"+t.id
  await dbOperation("readwrite",s=>s.put({...t,id,key:"local:"+id,source:"local",originalSource:"Studio",blob}))
  await loadLocal();$("modal").close();setPage("library")
 }catch{v.append(el("p","sub","Download unavailable. Check rights, connection and local space."))}
}))
if(t.source==="commons")v.append(el("p","sub",t.artist+" · "+t.license),btn("Recording source and attribution",()=>window.open(t.external,"_blank","noopener,noreferrer")));if(t.metadataOnly){v.append(el("p","sub","This is a catalog entry. No playable recording is available."),btn("Find a playable version",()=>{$("modal").close();state.filter="tracks";setPage("search");search(t.title+" "+t.artist)}));return}v.append(btn(liked(t)?"Remove from liked songs":"Add to liked songs",()=>{toggleLike(t);$("modal").close()}),btn("View lyrics",async()=>{$("modal").close();if(state.current?.key!==t.key)await playTrack(t,[t],{restore:true,position:0});details();$("lyricFull").click()}),btn("Listen Together",()=>rooms("jam")),btn("Play next",()=>{state.queue.splice(state.index+1,0,t);$("modal").close();notice("Added to queue.")}),btn("Add to queue",()=>{state.queue.push(t);$("modal").close();notice("Added to queue.")}),btn("Hide from recommendations",()=>{state.hidden=[...new Set([...state.hidden,t.key])];saveState();$("modal").close();render()}));for(const p of state.lists)v.append(btn("Add to "+p.name,()=>{if(!p.keys.includes(t.key)){p.keys.push(t.key);p.tracks=unique([...(p.tracks||[]),t]);saveState()}$("modal").close();notice("Saved to "+p.name)}));if(t.source==="local")v.append(btn("Edit recording information",()=>editLocalTrack(t)),btn(t.originalSource?"Delete offline copy":"Remove imported file",async()=>{if(!confirm("Remove this local copy from MahawiPlay?"))return;await dbOperation("readwrite",s=>s.delete(t.id));await loadLocal();state.liked=state.liked.filter(x=>x.key!==t.key);state.history=state.history.filter(x=>x.key!==t.key);state.lists.forEach(p=>{p.keys=p.keys.filter(k=>k!==t.key);p.tracks=(p.tracks||[]).filter(x=>x.key!==t.key)});saveState();$("modal").close();render()}))}
function preferences(first=false,keep=false){const v=modal(first?"Make MahawiPlay yours":"Favorite artists");v.append(el("p","sub","Choose artists from the live catalog. Your choices stay in this browser."));const g=el("div","grid");unique([...state.favorites,...state.artists],"id").slice(0,30).forEach(a=>g.append(artistTile(a,true)));v.append(g);const form=el("form","searchform");const input=el("input");input.placeholder="Search more artists";form.append(input,el("button","primary","Find"));form.onsubmit=async e=>{e.preventDefault();if(!input.value.trim())return;try{const a=arr(await api("/users/search",{query:input.value,limit:20})).map(normalizeArtist).filter(Boolean);state.artists=unique([...a,...state.artists],"id");preferences(false,true)}catch{notice("Artist search unavailable.")}};v.append(form);v.append(btn("Continue · "+state.favorites.length+" selected",()=>{write("onboarded",true);$("modal").close();render()},"primary"),btn("Import audio",()=>$("files").click()));if(!keep)v.scrollTop=0}
let blobURL=null,playVersion=0,activeLine=-1,recorded=false,recoveryUsed=false,lastPlaybackPosition=0,hadPlayback=false;
const audio=$("audio");
document.body.classList.toggle("reduce",read("reduce",false));
studioPlays(audio,state,read,write)
const soundPanel=sound({audio,el,btn,read,write,modal,state,dbOperation,playTrack})
const playbackSettings=transport({audio,state,step,modal,btn,el,read,write})
const memories=keepsake({read,write,el,btn,modal,state,allTracks,collection,dbOperation,saveState})
const journal=garden({el,btn,read,write,state,audio,modal,render,collection,findTrack,step,playbackSettings})
const settingsUI=()=>({modal,el,btn,state,render,rooms,settings:openSettings,openDJ:()=>{$("modal").close();openMood()}})
async function claimOwner(){
 const v=modal('Connecting this browser')
 const status=el('p','sub','Opening your studio…')
 const otp=el('input')
 const signIn=async()=>{
  if(!ownerLink)return
  submit.disabled=true
  try{
   await request('login',{link:ownerLink,otp:otp.value.trim()})
   ownerLink=null
   await reload()
   if(!studio.owner)throw Error('Allow cookies and open the private link in a new tab.')
   render()
   if(status.isConnected&&$("modal").open){$("modal").close();notice("Connected. Open Settings to manage your music and Gemini.")}
  }catch(err){status.textContent=err.message;submit.disabled=false}
 }
 const submit=btn("Continue",signIn,"primary")
 v.append(status)
 if(!studio.linkLogin){status.textContent="Open the link from the current launcher.";return}
 if(!studio.otpRequired)return signIn()
 status.textContent='Enter your authenticator code to continue.'
 otp.inputMode='numeric';otp.autocomplete='one-time-code';otp.maxLength=6
 otp.setAttribute('aria-label','Authenticator code')
 v.append(otp,submit);otp.focus()
}
reload().then(()=>{
 if(ownerLink)return claimOwner()
 const params=new URLSearchParams(location.hash.slice(1))
 const shared=studio.songs.find(t=>params.get("song")===t.id)
 if(shared){
  state.page="home";state.subpage={title:shared.title,tracks:[shared],bio:params.get("note")?.slice(0,240)}
  render()
 }
 else render()
}).catch(()=>{if(ownerLink)notice("Cannot reach the owner server. Open a fresh link from your terminal.")})

const lyricTheme=createArtworkTheme($("fullLyrics"));let playerArt="";const playerPaletteRoot=document.createElement("div");const computePlayerTheme=createArtworkTheme(playerPaletteRoot);async function updatePlayerPalette(art){if(art===playerArt)return;playerArt=art;await computePlayerTheme(art);if(playerArt!==art)return;for(const key of ["base","top"])document.documentElement.style.setProperty("--player-"+key,playerPaletteRoot.style.getPropertyValue("--lyric-bg"+(key==="top"?"-top":"")))}
async function playTrack(t,q,options={}){if(!t)return false;if(t.metadataOnly){catalogOptions(t);return false}if(t.blocked){notice("This recording is restricted by its provider.");return false}const version=++playVersion;recoveryUsed=!!options.recover;lastPlaybackPosition=Number(options.position)||0;hadPlayback=false;if(state.current&&!audio.paused&&audio.currentTime<20&&state.current.source!=="sequence"&&!options.recover&&audio.duration-audio.currentTime>8)record(state.current,"skips");audio.pause();audio.removeAttribute("src");audio.load();if(blobURL){URL.revokeObjectURL(blobURL);blobURL=null}state.current=t;state.queue=Array.isArray(q)&&q.length?q.filter(x=>!x.blocked&&!x.metadataOnly):[t];state.index=state.queue.findIndex(x=>x.key===t.key);if(state.index<0){state.queue.unshift(t);state.index=0}recorded=false;activeLine=-1;state.lyrics=[];state.lyricsRaw=null;manualLyricUntil=0;$("lyricReturn").hidden=true;$("fullLyricsLines").scrollTop=0;updatePlayer();loadLyricsCache(t);try{let src;if(t.source==="sequence"&&options.sequence){src=blobURL=URL.createObjectURL(options.sequence)}else if(t.source==="upload"&&/^[a-f0-9]{32}$/.test(t.id)){src="/audio/"+t.id}else if(t.source==="local"){const file=await dbOperation("readonly",s=>s.get(t.id));if(version!==playVersion)return;if(!file?.blob)throw Error("Local audio file is missing");blobURL=URL.createObjectURL(file.blob);src=blobURL}else if(t.source==="commons"||t.source==="navidrome"){src=authorizedStream(t,read("personalQuality",0))}else{if(t.source!=="audius"||!idOK(t.id))throw Error("Invalid track ID");src=API+"/tracks/"+encodeURIComponent(t.id)+"/stream?app_name=MahawiPlay"}if(version!==playVersion)return;audio.src=src;if(options.restore||options.recover){const seek=()=>{if(version===playVersion&&Number.isFinite(audio.duration))audio.currentTime=Math.max(0,Math.min(Number(options.position)||0,Math.max(0,audio.duration-.25)))};audio.addEventListener("loadedmetadata",seek,{once:true});audio.load();if(options.restore)return true}await audio.play();if(version===playVersion){notice("");return !audio.paused}}catch(e){if(version===playVersion)notice("This recording isn’t available right now. Try another version.")}}
function updatePlayer(){document.body.classList.toggle("discSpins",!audio.paused);const t=state.current;const art=safeImage(t?.art);$("discSource").textContent=({local:"On this device",upload:"Shared music",audius:"Audius",commons:"Wikimedia Commons",navidrome:"Navidrome"})[t?.source]||"Now playing";
$("playingContext").textContent=t?.album||"Now playing";updatePlayerPalette(art);$("details").style.setProperty("--art-bg",art?"url("+JSON.stringify(art)+")":"none");if($("fullLyricsArt").dataset.track!==String(t?.key||"")){$("fullLyricsArt").dataset.track=String(t?.key||"");$("vinyl").replaceChildren(imageBox(t?.art,"recordLabel",""));
$("fullLyricsArt").replaceChildren(imageBox(t?.art,"cover",""));$("fullLyricsTitle").textContent=t?.title||"Lyrics";$("fullLyricsArtist").textContent=t?.artist||"";if($("fullLyrics").open){lyricTheme(art);$("fullLyrics").style.setProperty("--verse-art",art?"url("+JSON.stringify(art)+")":"none")}}$("fullLyricsPlay").textContent=audio.paused?"▶":"Ⅱ";$("fullLyricsPlay").setAttribute("aria-label",audio.paused?"Play":"Pause");$("miniTitle").textContent=t?.title||"Nothing playing";$("miniArtist").textContent=t?.artist||"Pick a song";$("trackName").textContent=t?.title||"Choose a song";$("trackArtist").textContent=t?(t.artist+(t.source==="upload"?" · Studio · "+t.license:t.source==="audius"?" · Audius · Stream only":t.source==="commons"?" · "+t.license:t.originalSource?" · "+t.license:"")):"Your music will appear here.";$("like").textContent=t&&liked(t)?"♥":"♡";if($("art").dataset.track!==String(t?.key||"")){$("art").dataset.track=String(t?.key||"");$("art").replaceChildren(imageBox(t?.art,"cover"));$("now").replaceChildren(imageBox(t?.art,"mini-art"));}$("play").textContent=audio.paused?"▶":"Ⅱ";$("shuffle").classList.toggle("selected",state.shuffle);$("repeat").classList.toggle("selected",state.repeat);$("detailLike").textContent=t&&liked(t)?"♥":"♡";$("detailLike").classList.toggle("selected",!!t&&liked(t));$("detailLike").setAttribute("aria-label",t&&liked(t)?"Remove saved track":"Save track");$("detailPlay").textContent=audio.paused?"▶":"Ⅱ";$("detailShuffle").classList.toggle("selected",state.shuffle);$("detailRepeat").classList.toggle("selected",state.repeat);$("details").classList.toggle("playing",!audio.paused)}
function step(dir){if(!state.queue.length)return;if(state.current?.source==="sequence"){if(state.repeat||dir<0){audio.currentTime=0;audio.play().catch(()=>{})}return}let n=state.index+dir;if(state.shuffle&&state.queue.length>1&&dir>0){do{n=Math.floor(Math.random()*state.queue.length)}while(n===state.index)}if(n<0||n>=state.queue.length){if(!state.repeat)return;n=(n+state.queue.length)%state.queue.length}playTrack(state.queue[n],state.queue)}
function fmt(s){s=Math.max(0,Math.floor(Number(s)||0));return Math.floor(s/60)+":"+String(s%60).padStart(2,"0")}
audio.onplaying=()=>{hadPlayback=true;updatePlayer();persistPlayback(true);if(!recorded&&state.current&&state.current.source!=="sequence"){recorded=true;journal.played();record(state.current,"plays");state.history=[state.current,...state.history.filter(t=>t.key!==state.current.key)].slice(0,100);saveState()}};
audio.onpause=updatePlayer;
audio.onended=()=>{record(state.current,"completed");step(1)};
audio.onerror=()=>{const t=state.current,version=playVersion;if(t&&hadPlayback&&!recoveryUsed&&!["local","sequence"].includes(t.source)){recoveryUsed=true;const position=lastPlaybackPosition;notice("Reconnecting to the same recording…");setTimeout(()=>{if(playVersion===version&&state.current?.key===t.key)playTrack(t,state.queue,{recover:true,position})},750)}else if(t)notice("Audio could not load. Check provider availability or choose another song.");updatePlayer()};
audio.ontimeupdate=()=>{if(Number.isFinite(audio.currentTime))lastPlaybackPosition=audio.currentTime;$("time").textContent=fmt(audio.currentTime);$("duration").textContent=fmt(audio.duration);$("seek").value=Number.isFinite(audio.duration)&&audio.duration>0?audio.currentTime/audio.duration*1000:0;$("detailTime").textContent=fmt(audio.currentTime);$("detailDuration").textContent=fmt(audio.duration);$("detailSeek").value=$("seek").value;$("miniProgress").style.width=(Number($("seek").value)/10)+"%";syncLyricTransport();syncLyrics()};

let lyricOffset=0,lyricRequest=null,lyricSize=Number(read("lyricSize",18))||18;
const lyricRows=new Map();let manualLyricUntil=0;
function jumpLyric(timestamp){if(!Number.isFinite(audio.duration))return;manualLyricUntil=0;$("lyricReturn").hidden=true;audio.currentTime=seekTime(timestamp,lyricOffset,audio.duration);activeLine=-2;syncLyrics();syncLyricTransport()}
function syncLyricTransport(){$("fullLyricsTime").textContent=fmt(audio.currentTime);$("fullLyricsDuration").textContent=fmt(audio.duration);$("fullLyricsSeek").value=Number.isFinite(audio.duration)&&audio.duration>0?audio.currentTime/audio.duration*1000:0}
let voicesByTime=parts([]),activeHarmony=-1
function showLyrics(raw){
 state.lyricsRaw=raw;state.lyrics=parseLyrics(raw);voicesByTime=parts(state.lyrics);activeHarmony=-2;activeLine=-2;
 for(const id of ["lyrics","fullLyricsLines","recognitionLyrics"]){const root=$(id);root.replaceChildren();root.style.setProperty("--lyric-font",lyricSize+"px");const rows=[];
 if(state.lyrics.length){state.lyrics.forEach((l,index)=>{const b=l.words?.length?el("div","line word-timed"):btn(l.text||"Instrumental",()=>jumpLyric(l.at),"line");b.dir="auto";if(l.background)b.classList.add("harmony");const words=[];if(l.words?.length){b.addEventListener("click",()=>jumpLyric(l.at));for(const w of l.words){const span=btn(w.text,e=>{e.stopPropagation();jumpLyric(w.start)},"timed-word");span.dir="auto";span.setAttribute("aria-label",w.text.trim()+" at "+w.start.toFixed(2)+" seconds");if(/^[\s\p{P}\p{N}]*[\p{Script=Arabic}\p{Script=Hebrew}]/u.test(w.text))span.classList.add("rtl-word");b.append(span);words.push(span);if(!/\s$/.test(w.text))b.append(document.createTextNode(" "))}}if(/[ء-ي]/.test(l.text)){const latin=el("span","romanized",romanize(l.text));latin.dir="ltr";b.append(latin)}
if(raw?.translations?.[index]){
 const translation=el("span","translation",raw.translations[index]);translation.dir="auto";b.append(translation)
}root.append(b);rows.push({node:b,words})})}
 else{const p=el("p","plain-lyric-text",raw?.plainLyrics||"No lyrics yet. Add a timed LRC file to sing along.");p.dir="auto";root.append(p)
 if(id==="fullLyricsLines"&&!raw?.plainLyrics)root.append(btn("Import lyrics",()=>$("lyricImport").click(),"primary"))
 }lyricRows.set(id,rows)}
 $("fullLyricsTitle").textContent=state.current?.title||"Lyrics";$("fullLyricsArtist").textContent=state.current?.artist||"";$("fullLyricsKind").textContent=timingKind(state.lyrics)+(raw?.alignment==="model-estimate"?" · estimated alignment":"");syncLyrics()
}
function syncLyrics(){const {main,harmony}=voicesByTime
 const lead=main[lineAt(main,audio.currentTime,lyricOffset)]
 const back=harmony[lineAt(harmony,audio.currentTime,lyricOffset)]
 const secondary=back&&(back.end!=null||!lead||back.at>=lead.at)?back.index:-1
 const n=lead?.index??secondary,changed=n!==activeLine||secondary!==activeHarmony
 activeLine=n;activeHarmony=secondary;const time=audio.currentTime+lyricOffset/1000;for(const id of ["lyrics","fullLyricsLines","recognitionLyrics"]){const root=$(id),rows=lyricRows.get(id)||[];if(changed){rows.forEach(({node},i)=>{node.classList.toggle("current-line",i===n||i===secondary);node.classList.toggle("past-line",i<n);if(i===n)node.setAttribute("aria-current","true");else node.removeAttribute("aria-current")});if(n>=0&&rows[n]&&root.getClientRects().length&&(id!=="fullLyricsLines"||!manualLyricUntil)){const item=rows[n].node,r=item.getBoundingClientRect(),container=root.getBoundingClientRect();root.scrollTo({top:Math.max(0,root.scrollTop+r.top-container.top-root.clientHeight*.4+r.height*.5),behavior:read("reduce",false)||matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"})}}for(const pos of (secondary===n?[n]:[n,secondary]))if(pos>=0&&rows[pos]?.words.length){rows[pos].words.forEach((w,i)=>{const fill=Math.round(wordProgress(state.lyrics[pos].words[i],time)*1000)/10+"%";if(w.style.getPropertyValue("--sung")!==fill)w.style.setProperty("--sung",fill)})}}}

let lyricFrame=0;function animateLyrics(){cancelAnimationFrame(lyricFrame);if(audio.paused||document.hidden)return;if(state.lyrics.length)syncLyrics();lyricFrame=requestAnimationFrame(animateLyrics)}audio.addEventListener("playing",animateLyrics);audio.addEventListener("pause",()=>{cancelAnimationFrame(lyricFrame);syncLyrics()});document.addEventListener("visibilitychange",()=>{if(document.hidden)cancelAnimationFrame(lyricFrame);else animateLyrics()});

async function storeLyrics(t,data){const rows=parseLyrics(data);await dbOperation("readwrite",s=>s.put({...data,id:t.key,recordingId:t.mbid||t.isrc||null,artist:t.artist,title:t.title,duration:Number.isFinite(audio.duration)&&state.current?.key===t.key?audio.duration:t.duration||null,language:data.language||t.language||"",timedLines:rows,timingOffset:state.current?.key===t.key?lyricOffset:Number(read("lyricOffset:"+t.key,0))||0,version:8}),"lyrics");try{localStorage.removeItem("mp8:lyrics:"+t.key)}catch{}}
function loadLyricsCache(t){lyricRequest?.abort();lyricOffset=Number(read("lyricOffset:"+t.key,0))||0;$("lyricOffset").value=lyricOffset;$("fullLyricsOffset").value=lyricOffset;const old=read("lyrics:"+t.key,null);showLyrics(old);dbOperation("readonly",s=>s.get(t.key),"lyrics").then(async raw=>{if(raw&&state.current?.key===t.key)showLyrics(raw);if(!raw&&old)await storeLyrics(t,old)}).catch(()=>{})}
async function fetchLyrics(manual=true){const t=state.current;if(!t){if(manual)notice("Choose a song first.");return}if(t.source==="sequence"||t.source==="upload"&&!manual)return;if(t.source==="local"){if(manual)notice("Import an LRC file for local music with unverified metadata.");return}if(!manual&&!read("autoLyrics",true))return;if(!manual&&state.lyricsRaw)return;const duration=Number.isFinite(audio.duration)&&audio.duration>0?audio.duration:t.duration;if(!(duration>0))return;lyricRequest?.abort();const controller=new AbortController();lyricRequest=controller;const timer=setTimeout(()=>controller.abort(),12000);try{const raw=await lookupLyrics(t,duration,controller.signal);if(controller.signal.aborted||state.current?.key!==t.key)return;if(raw&&(raw.syncedLyrics||raw.plainLyrics)){showLyrics(raw);if(manual)notice("Matching lyrics loaded. Save only if you have permission.")}else if(manual)notice("No verified matching lyrics. Import an LRC or TXT file.")}catch(e){if(manual&&!controller.signal.aborted)notice("Lyrics service unavailable.")}finally{clearTimeout(timer);if(lyricRequest===controller)lyricRequest=null}}



function message(text,user=false,persist=true){const n=el("div","message"+(user?" user":""),text);$("messages").append(n);$("messages").scrollTop=$("messages").scrollHeight;if(persist){const history=read("conversation",[]);write("conversation",[...history,{text:String(text).slice(0,3000),user,at:Date.now()}].slice(-100))}}
function greeting(){const h=new Date().getHours();return (h<12?"Good morning":h<18?"Good afternoon":"Good evening")+"! 🌷 How are you feeling today?"}
function catalogOptions(t){const v=modal(t.title);v.append(el("p","sub",t.artist+" · Metadata only, no authorized audio source verified."));if(t.external)v.append(btn("View recording information",()=>window.open(t.external,"_blank","noopener,noreferrer")));v.append(btn("Search for a playable version",()=>{$("modal").close();state.filter="tracks";setPage("search");search(t.title+" "+t.artist)},"primary"))}
async function runIntent(intent){const a=intent.action,q=String(intent.query||"").trim();if(a==="pause"){audio.pause();return "Playback paused."}if(a==="resume"){if(!state.current)return "Choose a song first.";try{await audio.play();return audio.paused?"Playback did not start.":"Playback resumed."}catch{return "Playback unavailable."}}if(a==="previous"||a==="next"){if(!state.queue.length)return "Your queue is empty.";step(a==="next"?1:-1);return "Track change requested."}if(a==="replay"){if(!state.current)return "Choose a song first.";audio.currentTime=0;try{await audio.play();return audio.paused?"Playback did not start.":"Playing from the beginning."}catch{return "Playback unavailable."}}if(a==="like"){if(!state.current)return "Choose a song first.";if(!liked(state.current))toggleLike(state.current);return "Saved "+state.current.title+" to liked songs."}if(a==="last")return state.history.length?"Last played: "+state.history[0].title+" — "+state.history[0].artist:"No listening history yet.";if(a==="favorites")return state.favorites.length?"Saved favorites: "+state.favorites.map(x=>x.name).join(", "):"No favorite artists saved yet.";if(a==="lyrics"){if(!state.current)return "Choose a song first.";if($("chat").open)$("chat").close();details();$("lyricFull").click();return "Opened lyrics."}if(a==="identify"){recognition.open();return "Recognition screen opened; microphone requires permission."}
if(a==="recommend"){const tracks=poolForMix();if(!tracks.length)return "No playable catalog entries available.";if($("chat").open)$("chat").close();state.page="home";state.subpage={title:"Made for you",tracks};render();return "Opened "+tracks.length+" available recommendations."}
if(a==="play_search"){
 const exact=allTracks().filter(t=>!t.blocked&&!t.metadataOnly&&fold(t.title)===fold(intent.title)&&(!intent.artist||fold(t.artist)===fold(intent.artist)))
 if(exact.length===1){const t=exact[0];return await playTrack(t,[t])?"Playing "+t.title+" · "+t.artist:"Playback unavailable."}
}
if(["search","play_search","create_playlist","search_artist","search_album","search_playlist"].includes(a)&&q){state.filter=a==="search_artist"?"artists":a==="search_album"?"albums":a==="search_playlist"?"playlists":"tracks";setPage("search");const found=await search(q)||[];if(a==="play_search"){const {best,candidates}=selectMatch(found,intent);if(best){const ok=await playTrack(best,[best,...candidates.filter(x=>x.key!==best.key)]);return ok?"Playing "+best.title+" by "+best.artist+".":"Found "+best.title+", but playback could not start."}if($("chat").open)$("chat").close();if(candidates.length){state.results=candidates;render();return "I found possible playable matches. Choose the version you want."}return found.length?"I found catalog metadata but no verified playable recording.":"No matching recordings returned."}if(a==="create_playlist"){const playable=found.filter(t=>t.key&&!t.blocked);if(!playable.length)return "No playable tracks returned, so no playlist was created.";state.lists.push({id:crypto.randomUUID(),name:q.slice(0,100),keys:playable.map(t=>t.key),tracks:playable});saveState();setPage("library");return "Created a playlist with "+playable.length+" catalog tracks."}if($("chat").open)$("chat").close();return found.length?"Found "+found.length+" catalog results.":"No matching results returned."}return null}
async function respond(q){const action=parseCommand(q);const result=await runIntent(action);return result||"Online conversation is not configured. Local mode supports explicit music commands, search, playback and saved preferences."}

function account(){const v=modal("Mahawi account");if(!cloud.configured){v.append(el("p","empty","Cloud login and advanced AI require the owner to configure a Supabase project. Local listening does not require an account."));return}if(cloud.user()){v.append(el("p","","Signed in as "+(cloud.user().email||"Mahawi listener")),btn("Sign out",async()=>{try{await cloud.logout()}catch{}account()}));return}const f=el("form","searchform");f.style.flexDirection="column";const email=el("input");email.type="email";email.placeholder="Email";email.required=true;const password=el("input");password.type="password";password.placeholder="Password";password.required=true;password.minLength=8;const status=el("p","statusline");const submit=el("button","primary","Sign in");const signup=btn("Create account",()=>authenticate(true));async function authenticate(create){if(!f.reportValidity())return;submit.disabled=true;signup.disabled=true;try{const ok=await cloud.signIn(email.value,password.value,create);if(ok){account();notice("Signed in to MahawiPlay.")}else status.textContent="Check your email to confirm your account before signing in."}catch(e){status.textContent=e.message}finally{submit.disabled=false;signup.disabled=false}}f.onsubmit=e=>{e.preventDefault();authenticate(false)};f.append(email,password,submit,signup,status);v.append(f)}
const chatHistory=read("conversation",[]).slice(-8).map(m=>({role:m.user?"user":"assistant",text:m.text}));
async function smartReply(q){if(!cloud.configured||!cloud.user()||!read("aiConsent",false))return respond(q);
try{const answer=await cloud.askAI(q,chatHistory.slice(-8),state.favorites.map(a=>a.name),{current:state.current?{title:state.current.title,artist:state.current.artist}:null,last:state.history.slice(0,3).map(t=>({title:t.title,artist:t.artist}))});chatHistory.push({role:"user",text:q},{role:"assistant",text:answer.reply});if(chatHistory.length>16)chatHistory.splice(0,chatHistory.length-16);if(answer.action==="none")return answer.reply;if(!confirm("Mahawi suggests "+answer.action.replaceAll("_"," ")+(answer.query?": "+answer.query:"")+". Continue?"))return "Action cancelled.";return (await runIntent(answer))||"This action is not supported yet."}catch(e){return "Online AI unavailable. "+await respond(q)}}

$("nav").addEventListener("click",e=>{const b=e.target.closest("[data-page]");if(b){if(b.dataset.page==="mahawi")openMood();else if(b.dataset.page==="profile")$("profile").click();else setPage(b.dataset.page)}});
$("import").onclick=()=>$("files").click();
$("files").onchange=async e=>{let count=0;for(const f of e.target.files){try{const id=crypto.randomUUID();const tags=await readMusicTags(f);const t={id,key:"l:"+id,title:f.name.replace(/\.[^.]+$/,""),artist:"Imported audio",artistId:"",art:"",duration:0,genre:"",...tags,source:"local",blocked:false,blob:f};await dbOperation("readwrite",s=>s.put(t));count++}catch{notice("Could not store "+f.name+"; check available browser storage.")}}e.target.value="";await loadLocal();setPage("library");notice("Imported "+count+" audio file(s) into this browser.")};
function openSettings(){
 const v=modal("Settings")
 v.classList.add("preferencesGrid")
 const ui=settingsUI()
 const top=el("div","settingsTop")
 if(studio.linkLogin===undefined)reload().then(()=>{if(top.isConnected&&studio.linkLogin!==undefined)openSettings()}).catch(()=>{})
 const previousTheme=read("theme","Plum")
 const light=previousTheme==="Daylight"
 const toggle=btn(light?"Use dark mode":"Daylight mode",()=>{
  write("theme",light?read("nightTheme","Plum"):"Daylight")
  if(!light)write("nightTheme",previousTheme)
  journal.paint();openSettings()
 },"lightToggle")
 toggle.setAttribute("aria-pressed",String(light))
 top.append(btn("AI settings",()=>aiSettings(ui),"aiShortcut"),toggle)
 v.append(top)
 const search=el("input","settingsFilter")
 search.type="search";search.placeholder="Find a setting";search.setAttribute("aria-label","Find a setting")
 v.append(search)
 const groups=[]
 function group(name,items){
  const box=el("section","settingGroup")
  const rows=items.map(([text,action])=>btn(text,()=>{
   action()
   const body=$("modalBody")
   if($("modal").open&&!body.classList.contains("preferencesGrid")&&!body.querySelector(".back-link")&&!body.classList.contains("onboarding")){
    body.prepend(btn("‹ Settings",openSettings,"back-link"))
   }
  },"settingRow"))
  box.append(el("h3","",name),...rows)
  v.append(box);groups.push({box,rows,name})
 }
 group("Listening",[
  ["YouTube",()=>video({modal,el,btn,audio,render,settings:openSettings})],["Playback",playbackSettings],["Sound studio",soundPanel],["Listen Together",()=>rooms("jam")],
  ["Appearance",journal.settings],["Voice & greetings",()=>companion.settingsDialog()],
  [read("autoLyrics",true)?"Disable automatic lyrics":"Enable automatic lyrics",()=>{write("autoLyrics",!read("autoLyrics",true));openSettings()}]
 ])
 group("Music",[
  ...(studio.owner?[["Shared music",()=>studioSettings(ui)],["Home highlights",()=>studioSettings(ui,"home")]]:[]),
  ["Import audio",()=>$("files").click()],["Music preferences",onboarding],["Favorite artists",()=>preferences(false)],
  ["Memories",()=>journal.memories()],["Backup & restore",()=>backup({modal,btn,el,state,allTracks,saveState,render,dbOperation})],
  ["Personal music server (optional)",personalSettings],
  ["Music encyclopedia",()=>{$("modal").close();setPage("artists")}],["Mahawi Chart",()=>{$("modal").close();setPage("chart")}],
  ["Find a Song",()=>{$("modal").close();recognition.open()}]
 ])
 group("Preferences & privacy",[
  [read("arabic",false)?"English":"العربية",()=>{write("arabic",!read("arabic",false));location.reload()}],
  [read("reduce",false)?"Enable motion":"Reduce motion",()=>{write("reduce",!read("reduce",false));document.body.classList.toggle("reduce",read("reduce",false));openSettings()}],
  ["Saved preferences & privacy",privacySettings],
  [read("sharePlays",false)?"Stop sharing studio play counts":"Share studio play counts",()=>{
   if(read("sharePlays",false)||confirm("Send a random browser ID, song ID and playback activity to this studio for listener statistics?"))write("sharePlays",!read("sharePlays",false))
   openSettings()
  }],
  ["Clear conversation history",()=>{if(confirm("Delete Mahawi's saved conversation history from this browser?")){write("conversation",[]);$("messages").replaceChildren();chatHistory.splice(0)}}],
  ...(cloud.configured?[["Account",account]]:[]),
  ...(studio.owner?[["Storage & devices",()=>studioSettings(ui,"storage")]]:studio.linkLogin===false?[["Connect this browser",()=>studioSettings(ui)]]:[]),
  ["System status",systemStatus]
 ])
 const none=el("p","sub","No matching settings")
 none.hidden=true;v.append(none)
 search.oninput=()=>{
  const q=search.value.trim().toLowerCase()
  for(const {box,rows,name} of groups){
   for(const row of rows)row.hidden=!(name+" "+row.textContent).toLowerCase().includes(q)
   box.hidden=rows.every(row=>row.hidden)
  }
  none.hidden=groups.some(g=>!g.box.hidden)||/gemini|ai|daylight|theme|key/.test(q)
 }
}
$("profile").onclick=openSettings
$("play").onclick=async()=>{if(!state.current){setPage("search");return}try{if(audio.paused)await audio.play();else audio.pause()}catch{notice("This recording is unavailable.")}};
$("prev").onclick=()=>audio.currentTime>3?audio.currentTime=0:step(-1);
$("next").onclick=()=>step(1);
$("shuffle").onclick=()=>{state.shuffle=!state.shuffle;updatePlayer()};
$("repeat").onclick=()=>{state.repeat=!state.repeat;updatePlayer()};
$("seek").oninput=e=>{if(Number.isFinite(audio.duration))audio.currentTime=Number(e.target.value)/1000*audio.duration};
const savedVolume=Number(read("userVolume",.8));let userVolume=Number.isFinite(savedVolume)?Math.max(0,Math.min(1,savedVolume)):.8;
audio.volume=userVolume;$("volume").value=userVolume;$("volume").oninput=e=>{userVolume=Number(e.target.value);audio.volume=userVolume;write("userVolume",userVolume)};
let persistAt=0;
function persistPlayback(force=false){if(!state.current||state.current.source==="sequence")return;const now=Date.now();if(!force&&now-persistAt<2500)return;persistAt=now;write("playback",{track:state.current,queue:state.queue.slice(0,100),position:Number.isFinite(audio.currentTime)?audio.currentTime:0,shuffle:state.shuffle,repeat:state.repeat})}
async function restorePlayback(){const snapshot=read("playback",null);if(!snapshot?.track?.key||state.current)return;const t=snapshot.track;if(t.blocked||t.metadataOnly||!["upload","local","audius","commons"].includes(t.source))return;if(t.source==="local"&&!state.local.some(x=>x.key===t.key))return;const queue=arr(snapshot.queue).filter(x=>x&&!x.blocked&&!x.metadataOnly&&(x.source==="upload"||x.source==="audius"||x.source==="commons"||(x.source==="local"&&state.local.some(l=>l.key===x.key))));state.shuffle=!!snapshot.shuffle;state.repeat=!!snapshot.repeat;await playTrack(t,queue,{restore:true,position:snapshot.position});updatePlayer()}
audio.addEventListener("timeupdate",()=>{if(!audio.paused)persistPlayback()});audio.addEventListener("pause",()=>persistPlayback(true));audio.addEventListener("seeked",()=>persistPlayback(true));window.addEventListener("pagehide",()=>persistPlayback(true));
$("like").onclick=()=>state.current?toggleLike(state.current):notice("Choose a track first.");
function details(){document.querySelector(".shell").classList.remove("details-hidden");$("details").classList.add("open","immersive")}
$("now").onclick=details;$("lyricsBtn").onclick=()=>state.current?openKaraoke():details();$("closeDetails").onclick=()=>$("details").classList.remove("open","immersive");
$("lyricFetch").onclick=()=>fetchLyrics(true);
$("lyricFull").onclick=()=>{if(!$("fullLyrics").open)$("fullLyrics").showModal();const art=safeImage(state.current?.art);lyricTheme(art);$("fullLyrics").style.setProperty("--verse-art",art?"url("+JSON.stringify(art)+")":"none");$("fullLyricsSize").value=lyricSize;$("fullLyricsOffset").value=lyricOffset;manualLyricUntil=0;$("lyricReturn").hidden=true;activeLine=-2;syncLyrics();syncLyricTransport()};
$("discToggle").onclick=()=>{
 const focus=$("fullLyrics").classList.toggle("lyricsOnly")
 $("discToggle").textContent=focus?"Show disc":"Lyrics only"
 $("discToggle").setAttribute("aria-pressed",String(focus))
 $("lyricReturn").click()
};
$("fullLyricsClose").onclick=()=>$("fullLyrics").close();
for(const event of ["wheel","touchmove","pointerdown"]){$("fullLyricsLines").addEventListener(event,()=>{manualLyricUntil=1;$("lyricReturn").hidden=false},{passive:true})}
$("lyricReturn").onclick=()=>{manualLyricUntil=0;$("lyricReturn").hidden=true;activeLine=-2;syncLyrics()};
$("miniMeta").onclick=details;$("miniMeta").onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();details()}};
let touchStart=null;$("art").addEventListener("touchstart",e=>{touchStart={x:e.touches[0].clientX,y:e.touches[0].clientY}},{passive:true});$("art").addEventListener("touchend",e=>{if(!touchStart)return;const p=e.changedTouches[0],x=p.clientX-touchStart.x,y=p.clientY-touchStart.y;touchStart=null;if(y>70&&Math.abs(y)>Math.abs(x))$("closeDetails").click();else if(Math.abs(x)>80&&Math.abs(x)>Math.abs(y))step(x<0?1:-1)},{passive:true});
document.addEventListener("keydown",e=>{if(e.repeat||e.ctrlKey||e.altKey||e.metaKey||/INPUT|TEXTAREA|SELECT|BUTTON/.test(e.target.tagName)||e.target.isContentEditable||document.querySelector("dialog[open]"))return;if(e.code==="Space"){e.preventDefault();$("play").click()}else if(e.key==="ArrowRight"){if(Number.isFinite(audio.duration))audio.currentTime=Math.min(audio.duration,audio.currentTime+5)}else if(e.key==="ArrowLeft")audio.currentTime=Math.max(0,audio.currentTime-5)});
$("fullLyricsPlay").onclick=()=>$("play").click();
$("fullLyricsPrev").onclick=()=>step(-1);$("fullLyricsNext").onclick=()=>step(1);
$("fullLyricsSeek").oninput=e=>{if(Number.isFinite(audio.duration)){audio.currentTime=Number(e.target.value)/1000*audio.duration;activeLine=-2;syncLyrics();syncLyricTransport()}};
$("fullLyricsSettings").onclick=()=>{$("fullLyricsOptions").hidden=!$("fullLyricsOptions").hidden;$("fullLyricsSettings").setAttribute("aria-expanded",String(!$("fullLyricsOptions").hidden))};
$("fullLyricsSize").oninput=e=>{$("lyricSize").value=e.target.value;$("lyricSize").dispatchEvent(new Event("input"))};
$("fullLyricsOffset").onchange=e=>{$("lyricOffset").value=e.target.value;$("lyricOffset").dispatchEvent(new Event("change"))};
$("fullLyricsImport").onclick=()=>$("lyricImport").click();$("fullLyricsSave").onclick=()=>$("lyricSave").click();
let lyricSwipe=null;$("fullLyrics").querySelector(".lyric-v8-head").addEventListener("touchstart",e=>{lyricSwipe={x:e.touches[0].clientX,y:e.touches[0].clientY}},{passive:true});$("fullLyrics").querySelector(".lyric-v8-head").addEventListener("touchend",e=>{if(!lyricSwipe)return;const t=e.changedTouches[0];if(t.clientY-lyricSwipe.y>65&&Math.abs(t.clientX-lyricSwipe.x)<55)$("fullLyrics").close();lyricSwipe=null},{passive:true});
audio.addEventListener("seeked",()=>{syncLyrics();syncLyricTransport()});audio.addEventListener("loadedmetadata",syncLyricTransport);
$("lyricKaraoke").onclick=()=>{openKaraoke()};
$("lyricSave").onclick=async()=>{if(!state.current||!state.lyricsRaw){notice("No lyrics to save.");return}if(confirm("Save a persistent copy of these lyrics? Confirm only if you have permission.")){try{await storeLyrics(state.current,state.lyricsRaw);notice("Lyrics saved for offline access.")}catch{notice("Persistent storage unavailable.")}}};
$("lyricSize").value=lyricSize;$("lyricSize").oninput=e=>{lyricSize=Number(e.target.value);$("fullLyricsSize").value=lyricSize;write("lyricSize",lyricSize);for(const id of ["lyrics","fullLyricsLines","recognitionLyrics"])$(id).style.setProperty("--lyric-font",lyricSize+"px")};
$("lyricOffset").onchange=e=>{lyricOffset=Math.max(-10000,Math.min(10000,Number(e.target.value)||0));$("fullLyricsOffset").value=lyricOffset;if(state.current){write("lyricOffset:"+state.current.key,lyricOffset);const t=state.current;dbOperation("readonly",x=>x.get(t.key),"lyrics").then(saved=>{if(saved)dbOperation("readwrite",x=>x.put({...saved,timingOffset:lyricOffset}),"lyrics").catch(()=>{})}).catch(()=>{})}activeLine=-2;syncLyrics()};
audio.addEventListener("loadedmetadata",()=>fetchLyrics(false));$("lyricImport").onclick=()=>{if(state.current)$("lrc").click();else notice("Choose a track first.")};
$("lrc").onchange=async e=>{const f=e.target.files[0],t=state.current;try{if(!f||!t)return;if(f.size>2_000_000)throw Error("Lyrics file too large");const raw=await f.text(),ext=f.name.split(".").pop().toLowerCase();let data={provider:"User import",format:ext,alignment:"source",version:6};if(ext==="json"){const x=JSON.parse(raw);data.timedLines=validateTimedLines(Array.isArray(x)?x:x.lines);data.language=typeof x.language==="string"?x.language:"";if(x.alignment==="model-estimate"){data.alignment="model-estimate";data.provider="Imported model alignment";data.coverage=Number.isFinite(x.coverage)?Math.max(0,Math.min(1,x.coverage)):null}}else if(ext==="ttml"||ext==="xml"){data.timedLines=parseTTML(raw)}else{data.syncedLyrics=raw;data.plainLyrics=raw}parseLyrics(data);if(state.current?.key===t.key)lyricRequest?.abort();await storeLyrics(t,data);if(state.current?.key===t.key)showLyrics(data)}catch{notice("Could not import this lyric file. Check its timestamps and format.")}finally{e.target.value=""}};
$("queueBtn").onclick=()=>{const v=modal("Play queue");v.append(el("p","sub","Drag or use Alt + ↑ / ↓ to reorder"));const choices=daily(poolForMix().filter(t=>!state.queue.some(x=>x.key===t.key))).slice(0,5)
 if(choices.length)v.append(btn("Add "+choices.length+" smart picks",()=>{state.queue.push(...choices);persistPlayback(true);$("queueBtn").click()}))
 trackList(v,state.queue)
 reorder([...v.querySelectorAll(".trackrow")],(from,to)=>{
  state.queue.splice(to,0,state.queue.splice(from,1)[0])
  state.index=state.queue.findIndex(t=>t.key===state.current?.key)
  persistPlayback(true);$("queueBtn").click()
 })
};
$("modalClose").onclick=()=>$("modal").close();
function openMood(){if($("chat").open)return;
 $("tulipScroll").scrollTop=0
 $("tulipTurns").replaceChildren()
 $("tulipRequest").textContent=""
 $("chat").classList.remove("hasTurns")
 $("extraTools").hidden=true
 $("toolToggle").setAttribute("aria-expanded","false")
 finder.reset()
 const showAccess=(enabled,youtube)=>{
  studio.youtube=!!youtube
  $("ytConsent").hidden=!youtube
  $("sharingNote").hidden=!enabled&&!youtube
  studio.gemini=enabled
  $("djConsent").hidden=!enabled
  $("djPair").hidden=!!enabled
 }
 showAccess(studio.gemini,studio.youtube)
 $("djPair").open=false
 request("dj-access").then(r=>showAccess(r.gemini,r.youtube)).catch(()=>showAccess(false))
 $("djEnabled").checked=read("geminiConversation",false)
 $("ytEnabled").checked=read("ytConversation",false)
 $("companionStage").classList.toggle("djStill",!!read("reduce",false))
 $("djResults").replaceChildren();$("djAnswer").textContent="";lastRequest="";playedPicks=[]
 $("messages").replaceChildren();$("chat").querySelector(".sub").textContent="Tell me a song, a singer or how you feel.";$("chat").showModal();companion.open()}
$("mahawi").onclick=openMood;$("headerMood").onclick=openMood;
$("chatClose").onclick=()=>$("chat").close();$("chat").addEventListener("close",()=>companion.close());
$("headerFavorites").onclick=()=>{setPage("library");state.subpage={title:"Liked songs",tracks:state.liked};render()};$("sideLiked").onclick=()=>$("headerFavorites").click();$("sidePlaylists").onclick=()=>{libraryKind="Playlists";setPage("library")};$("sideCreate").onclick=newPlaylist;$("browserBack").onclick=()=>history.back();$("browserForward").onclick=()=>history.forward();$("mobileDevice").onclick=()=>$("deviceBtn").click();$("detailDevice").onclick=()=>$("deviceBtn").click();$("headerSettings").onclick=()=>$("profile").click();$("headerHistory").onclick=()=>collection("Listening history",state.history);$("lyricExpand").onclick=()=>$("lyricFull").click();$("detailTogether").onclick=()=>rooms("jam");$("deviceBtn").onclick=async()=>{const v=modal("Audio output");v.append(el("p","sub","Default system audio output"));if(!audio.setSinkId||!navigator.mediaDevices?.enumerateDevices)return;try{const devices=await navigator.mediaDevices.enumerateDevices();for(const d of devices.filter(x=>x.kind==="audiooutput"&&x.deviceId))v.append(btn(d.label||"Audio output",async()=>{try{await audio.setSinkId(d.deviceId);$("modal").close()}catch{v.append(el("p","sub","This output could not be selected."))}}))}catch{}};
$("detailPlay").onclick=()=>$("play").click();$("detailPrev").onclick=()=>$("prev").click();$("detailNext").onclick=()=>$("next").click();$("detailShuffle").onclick=()=>$("shuffle").click();$("detailRepeat").onclick=()=>$("repeat").click();$("detailLike").onclick=()=>$("like").click();$("detailQueue").onclick=()=>$("queueBtn").click();$("detailSeek").oninput=e=>{if(Number.isFinite(audio.duration))audio.currentTime=Number(e.target.value)/1000*audio.duration};
$("detailMore").onclick=()=>state.current?trackMenu(state.current):notice("Choose a song first.");
$("detailShare").onclick=async()=>{const t=state.current;if(!t){notice("Choose a song first.");return}if(!["audius","commons","upload"].includes(t.source)){notice("Private files stay on this device.");return}const url=t.source==="upload"?location.origin+"/#song="+t.id:t.source==="commons"?t.external:"https://audius.co/search?query="+encodeURIComponent(t.title+" "+t.artist);try{if(navigator.share)await navigator.share({title:t.title,text:t.title+" — "+t.artist,url});else{await navigator.clipboard.writeText(url);notice("Music search link copied.")}}catch{notice("Sharing was unavailable.")}};
$("moodChoices").addEventListener("click",async e=>{const b=e.target.closest("[data-mood]");if(!b)return;const mood=b.dataset.mood;for(const x of $("moodChoices").children)x.classList.toggle("chosen",x===b);const map={Relaxed:"chill",Happy:"happy",Focused:"focus",Energetic:"workout"};$("chat").close();state.filter="tracks";setPage("search");await search(map[mood]);});

$("djEnabled").onchange=()=>{write("geminiConversation",$("djEnabled").checked);interruptTurn();finder.reset()}
$("ytEnabled").onchange=()=>{write("ytConversation",$("ytEnabled").checked);interruptTurn();finder.reset()}
let turnId=0,lastRequest="",playedPicks=[];
function musicStatus(text){
 if(!$("chat").open)return
 if(!/\bMAJESTY\b/i.test(text)){
  const line=text.replace(/^(That|The|If|What|You|This|Please|Try|Here|Which|No|On|Tell|How|Do|Would|Your|We|Select|Enable|Check|Open|Go|Add|Import|Playback|Track|Voice|Connection|Music|Search)\b/,word=>word.toLowerCase())
  text=/[\u0600-\u06ff]/.test(text)?"MAJESTY، "+line:"MAJESTY, "+line
 }
 $("voiceStatus").textContent="";$("djAnswer").textContent=text;companion.reply(text,true)}
function recommend(tracks){
 if(!tracks.length){notice("Import or discover songs for your mix.");return}
 state.page="home";state.subpage={title:"TULIP picks",tracks,bio:explain(tracks[0],state,read("genres",[]))}
 render()
}
function poolForMix(q=""){
 const pool=suggest(rank(allTracks()),q,state.liked,state.history)
 return !q.trim()||tasteRequest(q)?pool:searchLocal(pool,q)
}
function mixDialog(){const v=modal("Generate playlist");const i=el("input");i.placeholder="Optional mood or genre";const name=el("input");name.placeholder="Playlist name";name.value="Mahawi Mix";v.append(i,name,btn("Create mix",()=>{const tracks=poolForMix(i.value).slice(0,30);if(!tracks.length){v.append(el("p","sub","No matching playable recordings in your catalog. Search for more music first."));return}state.lists.push({id:crypto.randomUUID(),name:name.value.trim()||"Mahawi Mix",keys:tracks.map(t=>t.key),tracks});saveState();$("modal").close();$("chat").close();setPage("library");notice("Playlist created with "+tracks.length+" available recordings.")},"primary"))}
function lyricSearch(phrase=""){const v=modal("Find by lyrics");v.append(el("p","sub","Search lyrics previously saved on this device. Global lyric-text search is not available."));const input=el("input");input.placeholder="Enter a lyric phrase";input.value=typeof phrase==="string"?phrase:"";const result=el("div");v.append(input,btn("Search saved lyrics",async()=>{result.replaceChildren();try{const rows=await dbOperation("readonly",x=>x.getAll(),"lyrics");const matches=rows.filter(x=>localLyricMatch(x.plainLyrics||parseLyrics(x).map(l=>l.text).join(" "),input.value));for(const row of matches){const t=findTrack(row.id);if(t)result.append(trackRow(t,[t]))}if(!result.children.length)result.append(el("p","sub","No matching saved recording."))}catch{result.append(el("p","sub","Saved lyrics could not be opened."))}},"primary"),result);if(input.value)v.querySelector("button").click()}
function interruptTurn(){
 turnId++
 companion.stop()
 if($("djAnswer").dataset.waiting){$("djAnswer").textContent="";delete $("djAnswer").dataset.waiting}
}
$("chat").addEventListener("close",interruptTurn)
$("voiceStop").addEventListener("click",interruptTurn)
$("voiceStart").addEventListener("click",interruptTurn,true)
$("toolToggle").onclick=()=>{
 const tools=$("extraTools")
 tools.hidden=!tools.hidden
 $("toolToggle").setAttribute("aria-expanded",String(!tools.hidden))
}
async function submitChat(q){
 q=String(q||"").trim()
 if(!q)return
 interruptTurn()
 const turn=turnId
 const log=$("tulipTurns")
 if($("tulipRequest").textContent){
  const question=el('p','asked',$("tulipRequest").textContent),reply=el('p','responded',$("djAnswer").textContent)
  question.dir=reply.dir="auto"
  log.append(question,reply)
  while(log.children.length>12)log.firstChild.remove()
 }
 $("chat").classList.add("hasTurns")
 $("tulipRequest").textContent=q
 $("djAnswer").textContent="Thinking…"
 $("djAnswer").dataset.waiting="1"
 $("tulipRequest").scrollIntoView({block:"nearest"})
 companion.thinking();try{
 const cloudDJ=studio.gemini&&$("djEnabled").checked
 if(/^(?:what(?:’s| is) your name|who are you)[?!. ]*$/i.test(q)){
  musicStatus("I’m TULIP. I can find a song, check your library and help you play it here.");return
 }
 if(/^(?:how (?:do you|does .*?) (?:stream|play|find)|how does streaming)/i.test(q)){
  musicStatus("I read the song and artist, check your library and enabled music sources, then show available recordings. Audio plays from the original source. Videos open in a visible embedded player.");return
 }
 const more=/^(more|another|something else|more like this|غيرها|kale)$/i.test(q)
 const panel=$("djResults")
 const useVideo=studio.youtube&&$("ytEnabled").checked
 const command=parsePlayback(q)
 if(command&&command.action!=='play_song'){
  const device=audioDevice(audio,dir=>{
   const n=state.index+dir
   if(!state.queue.length||(!state.repeat&&!(dir>0&&state.shuffle&&state.queue.length>1)&&(n<0||n>=state.queue.length)))return false
   step(dir);return true
  },value=>{$("volume").value=value;$("volume").dispatchEvent(new Event("input"))})
  const message=await music_control(command,state.current||['mute','unmute','volume','adjust'].includes(command.action)?device:null)
  if(turn===turnId)musicStatus(message)
  return
 }
 if(command?.action==='play_song'){
  panel.replaceChildren()
  if(await finder.play_song(command,useVideo)||turn!==turnId)return
  const query=[command.title,command.artist].filter(Boolean).join(" ")
  state.filter="tracks"
  const rows=await search(query)||[]
  if(turn!==turnId)return
  const playable=rows.filter(t=>!t.blocked&&!t.metadataOnly)
  const exact=playable.filter(t=>fold(t.title)===fold(command.title)&&(!command.artist||fold(t.artist)===fold(command.artist)))
  const start=async t=>{
   $("chat").close()
   if(await playTrack(t,playable)&&command.mode==="karaoke")openKaraoke()
  }
  if(exact.length===1){await start(exact[0]);return}
  for(const t of playable.slice(0,6))panel.append(btn(t.title+" · "+t.artist,()=>start(t)))
  musicStatus(playable.length?"Choose a recording to continue.":"I couldn’t find a playable audio recording for that request.")
  return
 }
 if(!/^(?:who |play (?:the )?(?:first|second|third|it|that)|watch )/i.test(q))panel.replaceChildren()
 if(await finder.handle(q,cloudDJ,useVideo,panel)||turn!==turnId)return
 panel.replaceChildren()
 if(more&&!lastRequest){musicStatus("Tell me a mood first, then ask for more.");return}
 if(more||(!/^(play|pause|skip|next|previous|resume|search|find|create|make|generate|lyrics)\b/i.test(q)&&(cloudDJ||tasteRequest(q)||/surprise|pick|choose|mix|music|songs/i.test(q)))){
  if(q.length>400){musicStatus("Please use 400 characters or fewer.");return}
  if(more)q=lastRequest
  else{lastRequest=q;playedPicks=[]}
  const base=poolForMix()
  const pool=shortlist(base,q,state.events,state.history,playedPicks)
  if(!pool.length){
   musicStatus(!base.length?"Import a song or browse music first.":more?"That’s the last match. Try another mood.":"No close match. Try a broader mood or search for an artist.")
   if(!base.length)panel.append(btn("Import audio",()=>$("files").click()))
   else panel.append(btn("Search music",()=>{$("chat").close();setPage("search");search(q)}))
   return
  }
  const epoch=companion.epoch
  let picks=[]
  if(cloudDJ){
   $("djAnswer").textContent="Choosing from your library…"
   const tracks=pool.map(t=>({title:t.title.slice(0,64),artist:String(t.artist||"").slice(0,48),genre:String(t.genre||"").slice(0,24),liked:liked(t)}))
   const {ids}=await request("dj",{prompt:q,tracks}).catch(()=>({ids:[]}))
   if(!$("chat").open||epoch!==companion.epoch||!$("djEnabled").checked)return
   picks=ids.map(i=>pool[i]).filter(Boolean)
  }
  const count=Math.min(6,Number(q.match(/\b(\d+)\s+(?:tracks?|songs?)\b/i)?.[1])||6)
  const chosen=(picks.length?picks:pool).slice(0,count)
  playedPicks.push(...chosen.map(t=>t.key))
  const play=t=>{$("chat").close();playTrack(t,chosen)}
  const actions=el("div","quick")
  actions.append(btn("Play mix",()=>play(chosen[0]),"primary"),btn("View picks",()=>{$("chat").close();recommend(chosen)}))
  if(pool.length>chosen.length)actions.append(btn("More",()=>submitChat("more")))
  panel.append(el("strong","",picks.length?"Gemini DJ":cloudDJ?"Local picks · Gemini returned no usable choices":"Picked on this device"),actions)
  for(const t of chosen)panel.append(btn(t.title+" · "+t.artist,()=>play(t)))
  musicStatus("I’d start with "+chosen[0].title+" by "+chosen[0].artist+".")
  panel.scrollIntoView({block:"nearest"})
  return
 }
 if(/^(create|generate|make|samee|أنشئ|اصنع).*(playlist|mix|قائمة)/i.test(q)){
 const mix=mixPrompt(q,poolForMix())
 if(!mix.tracks.length){musicStatus("No matching playable recordings.");return}
 const v=modal("Playlist preview")
 v.append(el("h3","",mix.name),btn("Save playlist",()=>{
 state.lists.push({...mix,id:crypto.randomUUID(),keys:mix.tracks.map(t=>t.key)});saveState();$("modal").close();$("chat").close();setPage("library")
 },"primary"))
 trackList(v,mix.tracks);musicStatus("Review the matches before saving.");return
}if(tasteRequest(q)&&! /^(play|search|find) /i.test(q)){
 const choices=poolForMix(q).slice(0,12)
 if(!choices.length){musicStatus("No matching recordings in your catalog.");return}
 musicStatus(choices[0].title+" · "+choices[0].artist)
 $("chat").close();recommend(choices);return
}
if(/^(hi|hello|hey|how are you|who are you|i am feeling|i'm feeling)\b/i.test(q)){musicStatus("Enter a song, artist, mood or playlist request.");return}if(/^(?:find by lyrics|lyrics containing|ابحث بالكلمات) /i.test(q)){
 const text=q.replace(/^(?:find by lyrics|lyrics containing|ابحث بالكلمات) /i,"")
 $("chat").close();lyricSearch(text);return
}
const intent=parseCommand(q);if(intent.action==="none"){intent.action="search";intent.query=q}const answer=await runIntent(intent);if(turn===turnId)musicStatus(answer||"No matching music available.")
 }catch{if(turn===turnId)musicStatus("Music search is unavailable. Try again.")}
 finally{if(turn===turnId){delete $("djAnswer").dataset.waiting;$("djAnswer").scrollIntoView({block:"nearest"})}}
}
$("pairSubmit").onclick=async()=>{
 const input=$("pairCode"),code=input.value.trim()
 input.value=""
 try{
  const {id}=await request("dj-link",{code})
  studio.gemini=true;$("djConsent").hidden=false;$("djPair").hidden=true
  $("djAnswer").textContent="Paired browser "+id+". Select Gemini DJ to share your next request."
 }catch{$("djAnswer").textContent="Pairing failed. Check the code or request a fresh one."}
}
$("djPrompts").onclick=e=>{if(e.target.dataset.prompt)submitChat(e.target.dataset.prompt)}
$("chatForm").onsubmit=e=>{e.preventDefault();const q=$("chatText").value.trim();$("chatText").value="";submitChat(q)};
$("discoverMusic").onclick=()=>{$("chat").close();setPage("search")};
$("generateMix").onclick=mixDialog;$("findByLyrics").onclick=()=>lyricSearch();
$("myRecommendations").onclick=()=>{const tracks=poolForMix();if(!tracks.length){musicStatus("Add or discover music to create recommendations.");return}$("chat").close();collection("Made for you",tracks)};

let recognizedTrackKey=null;
function renderRecognition(item,root){recognizedTrackKey=null;$("recognitionPlayback").hidden=true;root.replaceChildren();const card=el("div","recognized-card");card.append(imageBox(item.art),el("div","",item.title+" — "+item.artist+(item.album?" · "+item.album:"")));if(item.localKey){const t=state.local.find(x=>x.key===item.localKey);root.append(card,el("p","sub","Matched against your indexed library."));if(t)root.append(btn("Play matched recording",()=>{$("recognition").close();playTrack(t,[t])},"primary"),btn("Save to playlist",()=>{$("recognition").close();trackMenu(t)}));return}root.append(card,btn("Play identified song",async()=>{try{const rows=arr(await api("/tracks/search",{query:item.title+" "+item.artist,limit:30})).map(normalizeTrack).filter(Boolean);const {best}=selectMatch(rows,{title:item.title,artist:item.artist,version:"original"});const found=best?[best]:[];if(found.length!==1){$("recognitionStatus").textContent="No unique playable version found. Use search to choose a recording.";return}recognizedTrackKey=found[0].key;const ok=await playTrack(found[0],found);$("recognitionPlayback").hidden=!ok;$("recognitionStatus").textContent=ok?"Found it! Now playing.":"Found it! Audio could not start.";if(ok)syncRecognitionPlayer()}catch{$("recognitionStatus").textContent="Playback provider unavailable."}},"primary"),btn("Find playable recording",()=>{$("recognition").close();state.filter="tracks";setPage("search");search(item.title+" "+item.artist)},"primary"),btn("Save identified song",()=>{const saved=read("recognizedSaved",[]);write("recognizedSaved",[item,...saved.filter(x=>x.title!==item.title||x.artist!==item.artist)]);notice("Identification saved in this browser.")}),btn("Add matching recording to playlist",async()=>{try{const rows=arr(await api("/tracks/search",{query:item.title+" "+item.artist,limit:30})).map(normalizeTrack).filter(Boolean);const {best}=selectMatch(rows,{title:item.title,artist:item.artist,version:"original"});const found=best?[best]:[];if(found.length!==1){notice("No unique playable match. Search manually to avoid saving the wrong recording.");return}const t=found[0];$("recognition").close();trackMenu(t)}catch{notice("Could not find a playable recording.")}}));}
function syncRecognitionPlayer(){const same=state.current?.key===recognizedTrackKey&&recognizedTrackKey!==null;$("recognitionPlayback").hidden=!same;if(!same)return;$("recognitionTime").textContent=fmt(audio.currentTime);$("recognitionDuration").textContent=fmt(audio.duration);$("recognitionSeek").value=$("seek").value;$("recognitionPlay").textContent=audio.paused?"▶":"Ⅱ";$("recognitionLyricsStatus").textContent=state.lyricsRaw?"Lyrics available":"No lyrics available yet"}
audio.addEventListener("timeupdate",syncRecognitionPlayer);audio.addEventListener("pause",syncRecognitionPlayer);audio.addEventListener("playing",syncRecognitionPlayer);$("recognitionSeek").oninput=e=>{if(state.current?.key===recognizedTrackKey&&Number.isFinite(audio.duration))audio.currentTime=Number(e.target.value)/1000*audio.duration};$("recognitionPlay").onclick=()=>$("play").click();$("recognitionPrev").onclick=()=>$("prev").click();$("recognitionNext").onclick=()=>$("next").click();$("recognition").addEventListener("close",()=>{recognizedTrackKey=null;$("recognitionPlayback").hidden=true});
function privacySettings(){const v=modal("Saved preferences & privacy");v.append(el("p","sub","These preferences and histories are saved in this browser."),el("p","","Languages: "+(state.languages.join(", ")||"Not selected")),el("p","","Genres: "+(read("genres",[]).join(", ")||"Not selected")),el("p","","Favorite artists: "+(state.favorites.map(x=>x.name).join(", ")||"Not selected")),btn("Edit preferences",onboarding),btn("Clear listening history",()=>{if(confirm("Clear listening history and recommendation events on this device? Your library and playlists will remain.")){state.history=[];state.events={};state.hidden=[];saveState();privacySettings();render()}}),btn("Clear conversation history",()=>{if(confirm("Clear saved local conversation history?")){write("conversation",[]);$("messages").replaceChildren();chatHistory.splice(0);privacySettings()}}),btn("Revoke voice conversation consent",()=>{write("speechConsent",false);notice("Voice consent reset.")}));}
async function resolveSharedTrack(id){const sources=await cloud.sharedSources(id);for(const source of sources||[]){try{const t=source.provider==="commons"?await commonsRecording(source.provider_id):normalizeTrack(await api("/tracks/"+encodeURIComponent(source.provider_id)));if(t&&!t.blocked&&!t.metadataOnly)return t}catch{}}return null}
const roomSync=createRoomSync({cloud,audio,getTrack:()=>state.current,resolveTrack:resolveSharedTrack,loadTrack:(t,pos)=>playTrack(t,[t],{restore:true,position:pos}),status:t=>{const n=document.getElementById("roomStatus");if(n)n.textContent=t},onState:r=>{const n=document.getElementById("roomParticipants");if(n)n.textContent=r.host_id===cloud.user()?.id?"You are hosting":"Listening as guest"}});
function exportDiagnostics(data,name="mahawi-diagnostics.json"){const blob=new Blob([JSON.stringify(data,null,2)],{type:"application/json"});const url=URL.createObjectURL(blob),a=el("a");a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),3000)}
function roomDiagnostics(){const v=modal("Synchronization diagnostics");const result=el("pre","statusline");const refresh=()=>{const {samples,...data}=roomSync.diagnostics();result.textContent=JSON.stringify(data,null,2)};refresh();v.append(result,btn("Refresh measurements",refresh),btn("Export synchronization samples",()=>exportDiagnostics(roomSync.diagnostics(),"mahawi-sync.json")))}
function sharedQueue(room){const v=modal("Shared queue"),list=el("div"),status=el("p","sub","Loading queue…");v.append(status,list);async function refresh(){try{const queue=await cloud.getQueue(room.id);list.replaceChildren();status.textContent=queue.length?queue.length+" shared recordings":"No shared recordings yet";for(const row of queue){const n=el("div","edit-playlist-row");n.append(el("span","",row.tracks?.title||"Shared recording"));if(roomSync.room?.host_id===cloud.user()?.id)n.append(btn("Play",async()=>{try{const t=await resolveSharedTrack(row.track_id);if(!t)throw Error("No authorized shared source");const ok=await playTrack(t,[t]);if(ok)await roomSync.enable();else status.textContent="Recording could not play."}catch(e){status.textContent=e.message}}));list.append(n)}}catch(e){status.textContent="Shared queue unavailable."}}
 if(roomSync.room?.host_id===cloud.user()?.id)v.append(btn("Share my current queue",async()=>{try{const ids=[];for(const t of state.queue.slice(0,50)){if(!["audius","commons"].includes(t.source)||t.blocked)continue;const id=await cloud.cloudTrack(t.id,t.source);if(id)ids.push(id)}if(!ids.length){status.textContent="No authorized mapped recordings in your queue.";return}await cloud.rpc("mahawijam_queue",{p_room:room.id,p_expected_revision:roomSync.room.revision,p_tracks:ids});await refresh()}catch{status.textContent="Queue update failed or changed. Retry."}},"primary"));
 v.append(btn("Refresh queue",refresh),btn("Back to room",()=>rooms(room.mode)));refresh()}
function sharedFavorites(room){const v=modal("Shared favorites"),list=el("div"),status=el("p","sub","Loading favorites…");v.append(status,list);async function refresh(){try{const rows=await cloud.getRoomFavorites(room.id);list.replaceChildren();const ids=new Set();for(const row of rows){if(ids.has(row.track_id))continue;ids.add(row.track_id);list.append(el("p","",row.tracks?.title||"Shared recording"))}status.textContent=ids.size+" shared favorites"}catch{status.textContent="Shared favorites unavailable."}}
 v.append(btn("Save current recording",async()=>{try{const t=state.current;if(!t)throw Error("Choose a song first");const id=await cloud.cloudTrack(t.id,t.source);if(!id)throw Error("Recording is not mapped in the shared catalog");await cloud.saveRoomFavorite(room.id,id);await refresh()}catch(e){status.textContent=e.message}},"primary"),btn("Refresh favorites",refresh),btn("Back to room",()=>rooms(room.mode)));refresh()}
const rooms=listen({modal,btn,el,audio,state,playTrack,notice,saveState,render,read,write,getLine:()=>state.lyrics[activeLine]?.text||""})
function legacyRooms(mode="jam"){
 const v=modal(mode==="just_us"?"Just Us":"Listen Together");v.classList.toggle("just-us",mode==="just_us");
 if(!cloud.configured||!cloud.user()){v.append(el("p","sub","Shared listening requires a connected cloud service and a signed-in account."),btn("Account",account));return}
 const status=el("p","statusline",roomSync.room?"Room connected.":"Create or join a private room.");status.id="roomStatus";const participants=el("p","sub","");participants.id="roomParticipants";v.append(status,participants);
 const controls=el("div","room-actions");v.append(controls);
 async function enter(id){await roomSync.connect(id);write("lastRoom",{id,mode});renderControls()}
 function renderControls(){controls.replaceChildren();const room=roomSync.room;if(!room){const id=el("input");id.placeholder="Room ID";const token=el("input");token.placeholder="Invite code";const invitation=new URLSearchParams(location.hash.slice(1));id.value=invitation.get("room")||"";token.value=invitation.get("invite")||"";controls.append(btn("Create private room",async()=>{try{const created=await cloud.rpc("mahawijam_create",{p_mode:mode,p_public:false});await enter(created.room_id);const invite=el("input");invite.readOnly=true;const link=new URL(location.href);link.hash="room="+encodeURIComponent(created.room_id)+"&invite="+encodeURIComponent(created.invite)+"&mode="+mode;invite.value=link.href;controls.append(invite,btn("Copy invitation",()=>navigator.clipboard.writeText(invite.value).then(()=>status.textContent="Invitation copied.").catch(()=>status.textContent="Copy the invitation manually.")));}catch(e){status.textContent=e.message}},"primary"),id,token,btn("Join room",async()=>{try{await cloud.rpc("mahawijam_join",{p_room:id.value.trim(),p_invite:token.value.trim()});await enter(id.value.trim());history.replaceState(null,"","#library")}catch(e){status.textContent=e.message}}));const last=read("lastRoom",null);if(last?.id)controls.append(btn("Restore previous room",()=>enter(last.id).catch(e=>status.textContent=e.message)));return}
 controls.append(btn("Enable shared playback",()=>roomSync.enable(),"primary"),btn("Refresh playback state",()=>roomSync.publish()),btn("Synchronization diagnostics",roomDiagnostics),btn("Shared queue",()=>sharedQueue(room)),btn("Shared favorites",()=>sharedFavorites(room)),btn("Participants",async()=>{try{const users=await cloud.getParticipants(room.id);participants.textContent=users.length+" participant"+(users.length===1?"":"s")+(room.host_id===cloud.user()?.id?" · You are hosting":"")}catch{status.textContent="Unable to load participants."}}),btn("Leave room",async()=>{try{await cloud.rpc("mahawijam_leave",{p_room:room.id});roomSync.stop();write("lastRoom",null);renderControls();status.textContent="Room left."}catch(e){status.textContent=e.message}}));
 const messages=el("div","room-messages");const input=el("input");input.placeholder="Message";input.maxLength=500;async function refreshMessages(){try{const data=await cloud.roomEvents(room.id);messages.replaceChildren();for(const e of data.slice().reverse())messages.append(el("p","", (e.sender_id===cloud.user()?.id?"You":"Participant")+" · "+e.kind+": "+e.body))}catch{status.textContent="Unable to load room messages."}}controls.append(messages,input,btn("Send message",async()=>{if(!input.value.trim())return;try{await cloud.sendRoomEvent(room.id,"message",input.value.trim());input.value="";await refreshMessages()}catch{status.textContent="Message not sent."}}),btn("Send heart",async()=>{try{await cloud.sendRoomEvent(room.id,"reaction","♥");await refreshMessages()}catch{status.textContent="Reaction not sent."}}),btn("Refresh messages",refreshMessages));if(room.mode==="just_us")controls.append(btn("Dedicate current song",async()=>{const t=state.current;if(!t||!["audius","commons"].includes(t.source)){status.textContent="Choose a shared catalog song.";return}try{const id=await cloud.cloudTrack(t.id,t.source);if(!id){status.textContent="Song is not in the shared catalog.";return}await cloud.sendRoomEvent(room.id,"dedication",(t.title+" — "+t.artist+" · "+(input.value.trim()||"For you")).slice(0,500),id);input.value="";await refreshMessages()}catch{status.textContent="Dedication not sent."}}));refreshMessages();
 if(room.host_id===cloud.user()?.id)controls.append(btn("Transfer host",async()=>{try{const users=await cloud.getParticipants(room.id);const others=users.filter(x=>x.user_id!==cloud.user()?.id);if(!others.length){status.textContent="No other participant to transfer to.";return}const choices=el("div");for(const person of others)choices.append(btn("Transfer to "+person.user_id.slice(0,8),async()=>{try{await cloud.rpc("mahawijam_transfer",{p_room:room.id,p_new_host:person.user_id,p_expected_revision:roomSync.room.revision});await roomSync.connect(room.id);renderControls()}catch(e){status.textContent=e.message}}));controls.append(choices)}catch(e){status.textContent=e.message}}),btn("End room",async()=>{if(!confirm("End this listening session for everyone?"))return;try{await cloud.rpc("mahawijam_end",{p_room:room.id});roomSync.stop();write("lastRoom",null);renderControls();status.textContent="Room ended."}catch(e){status.textContent=e.message}}));}
 renderControls();
}
function personalSettings(){const v=modal("Optional personal library");v.append(el("p","sub","Connect an existing authorized Navidrome server supporting OpenSubsonic API keys. This is optional, not needed for local music or open recordings. Credentials remain in memory until reload. Your server must permit HTTPS browser requests."));const server=el("input"),user=el("input"),key=el("input");server.placeholder="HTTPS server URL";user.placeholder="Server username";key.type="password";key.placeholder="Server-issued API key";const result=el("p","statusline",personalConnected()?"Connected for this session":"Not connected");v.append(server,user,key,btn("Test and connect",async()=>{try{setPersonalServer(server.value,user.value,key.value);await personalPing();key.value="";result.textContent="Personal library connection verified. Search for music."}catch{disconnectPersonal();result.textContent="Connection failed. Check server support, CORS and account."}},"primary"),btn("Disconnect",()=>{disconnectPersonal();if(state.current?.source==="navidrome"){audio.pause();audio.removeAttribute("src");audio.load()}result.textContent="Disconnected"}),result)}
function systemStatus(){const v=modal("System status");v.append(btn("Export diagnostics",()=>exportDiagnostics({at:new Date().toISOString(),providers:{...providerHealth,...providerHealthV6},synchronization:roomSync.diagnostics(),localTracks:state.local.length,cloudConfigured:cloud.configured,physicalMicrophoneVerified:false})),btn("Synchronization diagnostics",roomDiagnostics));const show=(name,status)=>{const row=el("p","statusline",name+" · "+status);v.append(row);return row};show("Music intelligence","Local deterministic engine; conversation disabled");show("Personal library",personalConnected()?"Connected for this session":"Optional, not configured");v.append(btn("Personal server settings",personalSettings));const rec=show("Recognition","Local fingerprint storage; not yet checked");localIndex.count().then(n=>rec.textContent="Recognition · "+n+" indexed recordings").catch(()=>rec.textContent="Recognition · storage unavailable");v.append(btn("Index / test recognition",()=>{$("modal").close();recognition.open()}));show("Database / authentication",cloud.configured?"Configured; connection not verified":"Requires configuration");show("Microphone",navigator.mediaDevices?.getUserMedia?"Browser recording capability available":"Unavailable");show("Playback",!audio.paused?"Playing":"Not playing");show("Listen Together / Just Us",cloud.configured?"Configured; session testing required":"Owner backend not configured");show("Vocal alignment","No alignment service connected; source timing only");show("Offline storage","IndexedDB available; storage test pending");v.append(btn("Test local storage",async()=>{try{const rows=await dbOperation("readonly",s=>s.getAllKeys(),"audio");v.append(el("p","statusline","Local storage read verified · "+rows.length+" audio files"))}catch{v.append(el("p","statusline","Local storage unavailable"))}}));for(const [name,fn] of [["MusicBrainz",()=>metadataSearch("Blinding Lights","tracks")],["ListenBrainz",communityChart],["Open recordings",()=>commonsSearch("classical piano")],["Audius",()=>api("/tracks/trending",{limit:1})],["LRCLIB",async()=>{const r=await fetch("https://lrclib.net/api/search?track_name=Blinding%20Lights&artist_name=The%20Weeknd",{signal:AbortSignal.timeout(8000)});if(!r.ok)throw Error("HTTP "+r.status);return r.json()}]]){const row=show(name,(providerHealthV6[name]||providerHealth[name])?.status||"Not tested");v.append(btn("Test "+name,async()=>{row.textContent=name+" · Testing…";try{await fn();row.textContent=name+" · Connected"}catch(e){row.textContent=name+" · Failed: "+e.message}}))}}
$("conversationHistory").onclick=()=>recognition.open();
const localIndex=localRecognition({dbOperation,listTracks:()=>state.local});
const recognition=setupRecognition({cloud,read,write,stopVoice:()=>companion.stop(),renderResult:renderRecognition,localIndex});
const companion=setupCompanion({audio,submit:submitChat,recognize:()=>recognition.open(),read,write,notice});
function video(ui){
 return selectVideo({...ui,playTrack,library:()=>allTracks().filter(t=>!state.hidden.includes(t.key)),
  searchAudio:async({title,artist},signal)=>{
   const results=await api("/tracks/search",{query:title+" "+artist,limit:40},signal)
   return arr(results).map(normalizeTrack).filter(t=>t&&!state.hidden.includes(t.key))
  },
  findSong:({title,artist})=>{setPage("search");submitSong(title,artist)}
 })
}
const songs=songFinder({video,el,btn,modal,audio,read,dbOperation,imageBox,playTrack,state,settings:openSettings,render})
const finder=discovery({video,el,btn,modal,audio,render,settings:openSettings,tracks:()=>poolForMix(),playTrack,answer:musicStatus,chat:$("chat"),companion,submit:submitChat})


$("voiceSettings").onclick=companion.settingsDialog;
$("djSettings").onclick=()=>{$("chat").close();aiSettings(settingsUI())}
verses({state,audio,btn,el,modal,showLyrics,storeLyrics,read,write,jumpLyric})
const splash=$("splash");requestAnimationFrame(()=>requestAnimationFrame(()=>splash?.remove()))
const initial=location.hash.slice(1);if(["home","search","chart","artists","library"].includes(initial))state.page=initial;
render();Promise.all([loadLocal(),loadCatalog()]).then(async()=>{await restorePlayback();if(state.page!=="search")render()});refreshHome();updatePlayer();if(!ownerLink&&!read("onboarded",false)&&!initial.startsWith("join=")&&!initial.startsWith("room="))onboarding();
if("serviceWorker" in navigator&&window.isSecureContext)navigator.serviceWorker.register("sw.js").catch(()=>{});
if(/^join=[a-f0-9]{10}$/.test(initial)){$("modal").close();rooms()}
if(initial.startsWith("room="))rooms(new URLSearchParams(initial).get("mode")==="just_us"?"just_us":"jam");

language(read)
