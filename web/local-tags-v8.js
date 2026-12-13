/* Browser-only local file tags; optional bundled MIT music-metadata parser. */
const short=(x,n=300)=>typeof x==="string"?x.replace(/\0/g,"").trim().slice(0,n):"";
let parser;
async function cover(p){if(!p?.data||p.data.length>5_000_000||!/^image\/(?:jpeg|png|webp)$/i.test(p.format||""))return "";
 let img;try{img=await createImageBitmap(new Blob([p.data],{type:p.format}));if(img.width*img.height>30_000_000)return "";const c=document.createElement("canvas");const scale=Math.min(1,240/Math.max(img.width,img.height));c.width=Math.max(1,Math.round(img.width*scale));c.height=Math.max(1,Math.round(img.height*scale));c.getContext("2d").drawImage(img,0,0,c.width,c.height);const art=c.toDataURL("image/webp",.78);return art.length<=100000?art:""}catch{return ""}finally{img?.close()}
}
export async function readMusicTags(file){
 if(file.size>500_000_000)return {};
 try{parser??=import("./vendor/music-metadata.js").catch(()=>null);const lib=await parser;if(!lib)return {};
 const meta=await lib.parseBlob(file,{duration:false,skipCovers:false}),c=meta.common||{},duration=Number(meta.format?.duration);const title=short(c.title),artist=short(c.artist||c.artists?.join(", "));
 const out={metadataSource:title&&artist?"embedded":"filename"};
 if(title)out.title=title;if(artist)out.artist=artist;const album=short(c.album);if(album)out.album=album;
 if(Number.isFinite(duration)&&duration>0)out.duration=duration;
 if(c.genre?.[0])out.genre=short(c.genre[0]);if(c.year)out.year=Number(c.year);
 if(c.isrc?.[0])out.isrc=short(c.isrc[0]);if(c.musicbrainz_recordingid)out.mbid=short(c.musicbrainz_recordingid);
 if(c.language)out.language=short(Array.isArray(c.language)?c.language[0]:c.language);
 const art=await cover(c.picture?.find(x=>x.type==="Cover (front)")||c.picture?.[0]);if(art)out.art=art;
 return out}catch{return {}}
}
