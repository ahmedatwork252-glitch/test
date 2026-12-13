#!/usr/bin/env python3
"""Import genuine public ListenBrainz monthly chart metadata into Supabase.
GPL-3.0-or-later. Server-only credentials; no music files or fake catalog records.
"""
import json, os, re, urllib.request, urllib.parse, time

BASE="https://api.listenbrainz.org/1/stats/sitewide/"
UUID=re.compile(r"^[0-9a-fA-F]{8}(?:-[0-9a-fA-F]{4}){3}-[0-9a-fA-F]{12}$")
def mbid(x): return x.lower() if isinstance(x,str) and UUID.fullmatch(x) else None
def artist_ids(row):
    ids=row.get("artist_mbids") or []
    return list(dict.fromkeys(x for v in [row.get("artist_mbid"),*ids] if (x:=mbid(v))))
def normalized(artists, recordings):
    aa={}; tt={}; links=[]
    for row in artists:
        ids=artist_ids(row); name=row.get("artist_name")
        if len(ids)==1 and isinstance(name,str) and name.strip():
            aa[ids[0]]={"mbid":ids[0],"name":name.strip()[:500]}
    for row in recordings:
        ident=mbid(row.get("recording_mbid")); title=row.get("track_name") or row.get("recording_name")
        if not ident or not isinstance(title,str) or not title.strip():continue
        tt[ident]={"mbid":ident,"title":title.strip()[:500]}
        # Do not assign a combined credit to a single artist when multiple IDs are present.
        ids=artist_ids(row); name=row.get("artist_name")
        if len(ids)==1 and ids[0] not in aa and isinstance(name,str) and name.strip():
            aa[ids[0]]={"mbid":ids[0],"name":name.strip()[:500]}
        for pos,aid in enumerate(ids):
            links.append((ident,aid,pos))
    return list(aa.values()),list(tt.values()),list(dict.fromkeys(links))
def request(url,headers=None,body=None):
    req=urllib.request.Request(url,data=None if body is None else json.dumps(body).encode(),headers={"User-Agent":"MahawiPlay/8 (catalog; https://github.com/ahmedatwork252-glitch/test)","Accept":"application/json",**(headers or {})})
    with urllib.request.urlopen(req,timeout=25) as response:
        raw=response.read(8_000_001)
        if len(raw)>8_000_000:raise ValueError("Response exceeds limit")
        return json.loads(raw) if raw else None
def pull(entity):
    out=[]
    for offset in range(0,200,50):
        raw=request(BASE+entity+"?range=month&count=50&offset="+str(offset))
        rows=raw["payload"][entity]
        if not isinstance(rows,list):raise ValueError("Invalid chart schema")
        out.extend(rows)
        if len(rows)<50:break
        time.sleep(1)
    return out
def sync():
    base=os.environ["SUPABASE_URL"].rstrip("/")
    parsed=urllib.parse.urlparse(base)
    if parsed.scheme!="https" or not parsed.hostname or not parsed.hostname.endswith(".supabase.co") or parsed.path:
        raise ValueError("Set SUPABASE_URL to your HTTPS Supabase project root")
    key=os.environ["SUPABASE_SERVICE_ROLE_KEY"]
    if not key:raise ValueError("Missing service role key")
    headers={"apikey":key,"Authorization":"Bearer "+key,"Content-Type":"application/json","Prefer":"resolution=merge-duplicates,return=representation"}
    artists,tracks,links=normalized(pull("artists"),pull("recordings"))
    if not artists or not tracks:raise RuntimeError("Empty catalog response; leaving existing data untouched")
    def upsert(table,conflict,rows):
        result=[]
        for offset in range(0,len(rows),100):
            chunk=request(base+"/rest/v1/"+table+"?on_conflict="+urllib.parse.quote(conflict,safe=","),headers,rows[offset:offset+100])
            if not isinstance(chunk,list):raise ValueError("Expected upsert representations")
            result.extend(chunk)
        return result
    a={row["mbid"]:row["id"] for row in upsert("artists","mbid",artists)}
    t={row["mbid"]:row["id"] for row in upsert("tracks","mbid",tracks)}
    credit=[{"track_id":t[rec],"artist_id":a[aid],"position":pos} for rec,aid,pos in links if rec in t and aid in a]
    # Deduplicate the relation key before submitting (a duplicate can abort a Postgres upsert).
    credit=list({(x["track_id"],x["artist_id"]):x for x in credit}.values())
    if credit:upsert("track_artists","track_id,artist_id",credit)
    print("Upserted artists:",len(a),"tracks:",len(t),"credits:",len(credit),"(metadata only)")
if __name__=="__main__":sync()
