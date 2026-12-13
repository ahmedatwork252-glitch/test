"""Fetch licensed photographs for the web build; fail closed on missing license.
No artificial blooming of static photos. Record author and source attribution."""
import json, urllib.request, urllib.parse, pathlib, re, html, hashlib
ROOT=pathlib.Path("web")
ASSETS={"tulip":"File:Pink tulip on black.jpg","rose":"File:Pink Rose Closeup With Black Background.jpg"}
def fetch(url):
    req=urllib.request.Request(url,headers={"User-Agent":"MahawiPlay/6 (https://github.com/ahmedatwork252-glitch/test)"})
    with urllib.request.urlopen(req,timeout=20) as r:
        if urllib.parse.urlparse(r.geturl()).hostname not in ("commons.wikimedia.org","upload.wikimedia.org"): raise ValueError("Unexpected final host")
        data=r.read(12_000_001)
    if len(data)>12_000_000: raise ValueError("Asset too large")
    return data
def clean(x):
    return html.unescape(re.sub(r"<[^>]+>","",x)).strip()
records=[]
for name,title in ASSETS.items():
    try:
        url="https://commons.wikimedia.org/w/api.php?"+urllib.parse.urlencode({"action":"query","titles":title,"prop":"imageinfo","iiprop":"url|extmetadata","iiurlwidth":900,"format":"json"})
        page=next(iter(json.loads(fetch(url))["query"]["pages"].values()))
        info=page["imageinfo"][0];m=info["extmetadata"];license=m["LicenseShortName"]["value"]
        if license not in ("CC0","CC BY 4.0","Public domain"): raise ValueError("Unexpected license: "+license)
        source=info.get("thumburl") or info.get("url") or ""
        if source.startswith("//"): source="https:"+source
        u=urllib.parse.urlparse(source)
        if u.scheme!="https" or u.hostname!="upload.wikimedia.org":
            # Resolve the verified file name through Commons' documented media storage path.
            # Never fetch an unexpected host from API metadata.
            name_on_commons=page.get("title",title).removeprefix("File:").replace(" ","_")
            digest=hashlib.md5(name_on_commons.encode("utf-8")).hexdigest()
            source="https://upload.wikimedia.org/wikipedia/commons/"+digest[0]+"/"+digest[:2]+"/"+urllib.parse.quote(name_on_commons,safe="")
        data=fetch(source)
        if not data.startswith(b"\xff\xd8\xff"): raise ValueError("Expected JPEG")
        author=clean(m.get("Artist",{}).get("value",""))
        if license=="CC BY 4.0" and not author: raise ValueError("Missing author")
        (ROOT/f"floral-{name}.jpg").write_bytes(data)
        records.append({"asset":name,"title":title,"author":author,"license":license,"source":info["descriptionurl"],"license_url":m.get("LicenseUrl",{}).get("value","")})
        print("Licensed photograph ready:",name,license)
    except Exception as e:
        print("Photograph unavailable:",name,str(e))
(ROOT/"floral-credits.json").write_text(json.dumps(records,ensure_ascii=False,indent=2))
(ROOT/"floral-photos.css").write_text("\n".join(f':root{{--photo-{r["asset"]}:url("floral-{r["asset"]}.jpg")}}' for r in records))
