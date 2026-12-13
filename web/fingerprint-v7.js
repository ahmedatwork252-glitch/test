/* Original GPL-3.0-or-later spectral-landmark fingerprint engine.
Reference audio must be owned/authorized. No global fingerprint service. */
export const RATE=11025, VERSION=1;
const N=1024,HOP=256;
const window=Float32Array.from({length:N},(_,i)=>.5-.5*Math.cos(2*Math.PI*i/(N-1)));
function spectrum(x,start,re,im){
 for(let i=0,j=0;i<N;i++){re[j]=(x[start+i]||0)*window[i];im[j]=0;let k=N>>1;while(k&&(j&k)){j^=k;k>>=1}j^=k}
 for(let len=2;len<=N;len*=2){const a=-2*Math.PI/len;for(let i=0;i<N;i+=len)for(let j=0;j<len/2;j++){const c=Math.cos(a*j),s=Math.sin(a*j),u=i+j,v=u+len/2,rr=re[v]*c-im[v]*s,ii=re[v]*s+im[v]*c;re[v]=re[u]-rr;im[v]=im[u]-ii;re[u]+=rr;im[u]+=ii}}
}
export function fingerprints(x){
 const frames=[],re=new Float32Array(N),im=new Float32Array(N);
 for(let p=0;p+N<=x.length;p+=HOP){spectrum(x,p,re,im);const peaks=[];let max=0;const mag=Float32Array.from({length:420},(_,i)=>re[i]**2+im[i]**2);
 for(let k=12;k<419;k++)max=Math.max(max,mag[k]);
 if(max>.00001){for(let k=12;k<419;k++)if(mag[k]>max*.035&&mag[k]>mag[k-1]&&mag[k]>mag[k+1])peaks.push([k,mag[k]])}
 frames.push(peaks.sort((a,b)=>b[1]-a[1]).slice(0,3).map(v=>Math.round(v[0]/2)));
 }
 const out=[];for(let i=0;i<frames.length;i+=2)for(const a of frames[i])for(const d of [6,12,20])for(const b of frames[i+d]||[])out.push([(a<<17)|(b<<8)|d,i]);return out;
}
export function matchFingerprints(query,records){
 if(query.length<80)return null;
 const index=new Map();for(const record of records){for(const [h,t] of record.hashes){let a=index.get(h);if(!a){a=[];index.set(h,a)}if(a.length<120)a.push([record.id,t])}}
 const votes=new Map();for(const [h,t] of query){const hits=index.get(h)||[];if(hits.length>=120)continue;for(const [id,rt] of hits){const delta=Math.round((rt-t)/2),k=id+"|"+delta;votes.set(k,(votes.get(k)||0)+1)}}
 const bestById=new Map();for(const [k,n] of votes){const j=k.lastIndexOf("|"),id=k.slice(0,j),delta=Number(k.slice(j+1));const sum=n+(votes.get(id+"|"+(delta-1))||0)+(votes.get(id+"|"+(delta+1))||0);if(sum>(bestById.get(id)?.votes||0))bestById.set(id,{id,votes:sum,offset:delta*2*HOP/RATE})}
 const ranked=[...bestById.values()].sort((a,b)=>b.votes-a.votes),best=ranked[0];if(!best||best.votes<45||best.votes/query.length<.12||best.votes<(ranked[1]?.votes||0)*1.5)return null;return {...best,score:best.votes/query.length,runnerUp:ranked[1]?.votes||0}
}
