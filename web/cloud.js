import {cloudConfig} from "./cloud-config.js";
const url=String(cloudConfig.url||"").replace(/\/$/,"");
const key=String(cloudConfig.publishableKey||"");
export const configured=/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url)&&!!key;
let session=null;
try{session=JSON.parse(sessionStorage.getItem("mahawi_cloud_session")||"null")}catch{}
function save(s){session=s;try{if(s)sessionStorage.setItem("mahawi_cloud_session",JSON.stringify(s));else sessionStorage.removeItem("mahawi_cloud_session")}catch{}}
export function user(){return configured?session?.user:null}
let refreshPromise;
async function refresh(){if(!session?.refresh_token)throw Error("Sign in first");if(!refreshPromise)refreshPromise=fetch(url+"/auth/v1/token?grant_type=refresh_token",{method:"POST",headers:{apikey:key,"Content-Type":"application/json"},body:JSON.stringify({refresh_token:session.refresh_token}),signal:AbortSignal.timeout(12000)}).then(async r=>{if(!r.ok){save(null);throw Error("Session expired. Sign in again.")}const v=await r.json();save({...v,expires_at:v.expires_at||Math.floor(Date.now()/1000)+v.expires_in});return session}).finally(()=>refreshPromise=null);return refreshPromise}
async function request(path,{method="GET",body,auth=true}={}){if(!configured)throw Error("Cloud services are not configured");if(auth){if(!session?.access_token)throw Error("Sign in first");if(session.expires_at&&session.expires_at<Date.now()/1000+60)await refresh()}const headers={apikey:key,"Content-Type":"application/json",Accept:"application/json"};if(auth)headers.Authorization="Bearer "+session.access_token;const res=await fetch(url+path,{method,headers,body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(30000)});let data;try{data=await res.json()}catch{data=null}if(!res.ok)throw Error(data?.error_description||data?.message||data?.error||"Cloud request failed ("+res.status+")");return data}
export async function signIn(email,password,signup=false){const path=signup?"/auth/v1/signup":"/auth/v1/token?grant_type=password";const data=await request(path,{method:"POST",body:{email,password},auth:false});if(data?.access_token){save({...data,expires_at:data.expires_at||Math.floor(Date.now()/1000)+data.expires_in});return true}return false}
export async function logout(){try{if(session)await request("/auth/v1/logout",{method:"POST"})}finally{save(null)}}
export const rpc=(name,body)=>request("/rest/v1/rpc/"+name,{method:"POST",body});
export const askAI=(message,history,favoriteArtists,playback)=>request("/functions/v1/mahawi-ai",{method:"POST",body:{message,history,favoriteArtists,playback}});
export const getRoom=async id=>(await request("/rest/v1/listening_rooms?id=eq."+encodeURIComponent(id)+"&select=*"))?.[0]||null;
export const getParticipants=async id=>request("/rest/v1/room_participants?room_id=eq."+encodeURIComponent(id)+"&select=user_id");
export const sourceForTrack=async id=>(await request("/rest/v1/track_sources?provider=eq.audius&capability=eq.full&track_id=eq."+encodeURIComponent(id)+"&select=provider_id"))?.[0]?.provider_id||null;
export const cloudTrack=async (id,provider="audius")=>["audius","commons"].includes(provider)?(await request("/rest/v1/track_sources?provider=eq."+provider+"&capability=eq.full&rights_basis=in.(public_license,provider_entitlement)&provider_id=eq."+encodeURIComponent(id)+"&select=track_id"))?.[0]?.track_id||null:null;
export const sharedSources=id=>request("/rest/v1/track_sources?provider=in.(audius,commons)&capability=eq.full&rights_basis=in.(public_license,provider_entitlement)&track_id=eq."+encodeURIComponent(id)+"&select=provider,provider_id");
export const getQueue=id=>request("/rest/v1/shared_queues?room_id=eq."+encodeURIComponent(id)+"&select=position,track_id,tracks(title)&order=position.asc");
export const getRoomFavorites=id=>request("/rest/v1/room_favorites?room_id=eq."+encodeURIComponent(id)+"&select=track_id,user_id,tracks(title)&order=created_at.desc");
export const saveRoomFavorite=(room_id,track_id)=>request("/rest/v1/room_favorites",{method:"POST",body:{room_id,track_id,user_id:user()?.id}});

export async function identifyAudio(blob,signal){
 if(!configured||!user())throw Error("Song recognition requires a configured service and signed-in account.");
 if(session.expires_at&&session.expires_at<Date.now()/1000+60)await refresh();
 const form=new FormData();const ext=blob.type.includes("mp4")?"m4a":blob.type.includes("ogg")?"ogg":blob.type.includes("wav")?"wav":"webm";form.append("file",blob,"sample."+ext);
 const res=await fetch(url+"/functions/v1/mahawi-recognize",{method:"POST",headers:{apikey:key,Authorization:"Bearer "+session.access_token},body:form,signal:signal||AbortSignal.timeout(35000)});
 const data=await res.json();if(!res.ok)throw Error(data.error||"Recognition failed");return data.result;
}

export const roomEvents=id=>request("/rest/v1/room_events?room_id=eq."+encodeURIComponent(id)+"&select=id,sender_id,kind,body,track_id,created_at&order=created_at.desc&limit=50");
export const sendRoomEvent=(room_id,kind,body,track_id=null)=>request("/rest/v1/room_events",{method:"POST",body:{room_id,sender_id:user()?.id,kind,body,track_id}});
