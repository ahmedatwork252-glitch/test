"""Fail-closed license evidence collector. Python stdlib only; not legal clearance."""
import argparse, hashlib, json, pathlib, re, sys, zipfile, xml.etree.ElementTree as ET, subprocess
ROOT=pathlib.Path(__file__).resolve().parents[1]
POLICY=json.loads((ROOT/"licensing/policy.json").read_text())
ALLOW=set(POLICY["allowedSoftwareLicenses"])
NOTICE=re.compile(r"^(licen[cs]e|copying|notice|copyright|third.party|authors)([._ -].*|$)",re.I)
def sha(p):
    h=hashlib.sha256()
    with p.open("rb") as f:
        for b in iter(lambda:f.read(1024*1024),b""):h.update(b)
    return h.hexdigest()
def notices_at(p):
    return [(x.name,x.read_text(errors="replace")) for x in sorted(p.iterdir()) if x.is_file() and NOTICE.match(x.name) and x.stat().st_size<=2_000_000]
def check(key,license,notices):
    reasons=[]
    if license not in ALLOW: reasons.append("license outside strict allowlist or unknown: "+license)
    if not notices: reasons.append("missing full license/notice evidence")
    approval=POLICY["exactPackageApprovals"].get(key,{})
    digest=hashlib.sha256(json.dumps(notices,ensure_ascii=False,sort_keys=True).encode()).hexdigest()
    if not all(approval.get(x) for x in ("reviewer","evidence","scope","reviewDate")) or approval.get("license")!=license or approval.get("noticeSha256")!=digest:
        reasons.append("exact version/evidence/notice hash not approved")
    return reasons,digest
# Tagged upstream texts supplement a missing file only for the exact MIT package.
# The separate reviewer, notice digest and release approvals are still mandatory.
TAGGED_NOTICES = {
    'npm:@esbuild/linux-x64@0.25.12': ('esbuild-linux-x64-0.25.12.txt', '264215489d59e2819f0b84cf5e7aa2595aa24a02a43c8eefc9bacd78dad8d61d'),
    'npm:@tokenizer/token@0.3.0': ('tokenizer-token-0.3.0.txt', '4e05bdde07d67e88dd57215529e85caf628a49464b5935ba972426a7b362fbdb'),
}

def tagged_notice(key,lic):
    if lic!="MIT" or key not in TAGGED_NOTICES:
        return []
    name,digest=TAGGED_NOTICES[key]
    path=ROOT/"licensing"/"notices"/name
    if not path.is_file() or sha(path)!=digest:
        return []
    return [("upstream/"+name,path.read_text(encoding="utf-8"))]

def npm(root):
    rows=[];texts=[]
    if not root.is_dir():return rows,texts,["node_modules missing"]
    for p in sorted(root.rglob("package.json")):
        relative=p.relative_to(root).parts
        if len(relative)<2:continue
        # Only installed package roots, including scoped and nested packages.
        tail=relative[:-1]
        idx=max((i for i,v in enumerate(tail) if v=="node_modules"),default=-1)
        rest=tail[idx+1:]
        if not (len(rest)==1 or len(rest)==2 and rest[0].startswith("@")):continue
        try:
            j=json.loads(p.read_text());name=str(j["name"]);v=str(j["version"])
            lic=j.get("license");lic=lic if isinstance(lic,str) else "NOASSERTION"
            key="npm:"+name+"@"+v
            n=notices_at(p.parent) or tagged_notice(key,lic)
            reasons,digest=check(key,lic,n)
            rows.append(dict(name=name,version=v,license=lic,key=key,path=str(p.relative_to(root)),noticeSha256=digest,manifestSha256=sha(p),issues=reasons))
            for filename,t in n:texts.append("\n=== "+key+" / "+filename+" ===\n"+t)
        except Exception as e:rows.append(dict(name=str(p.relative_to(root)),version="unknown",license="NOASSERTION",issues=["manifest parse failed: "+str(e)]))
    return rows,texts,[] if rows else ["No installed package roots found"]
def native(upstream,cache,graphs):
    rows=[];texts=[];issues=[]
    coords=set()
    for graph in graphs:
        if not graph.is_file():issues.append("Missing dependency graph "+str(graph));continue
        raw=graph.read_text(errors="replace")
        if " FAILED" in raw or "Could not resolve" in raw:issues.append("Unresolved Gradle dependencies in "+graph.name)
        for line in raw.splitlines():
            m=re.search(r"(?:\+---|\\---)\s+([\w.\-]+):([\w.\-]+):([^\s()]+)(?:\s+->\s+([^\s()]+))?",line)
            if not m:continue
            group,name,version,target=m.groups()
            if target and ":" in target:issues.append("Module substitution needs review: "+line.strip());continue
            coords.add((group,name,target or version))
    if not coords:issues.append("No resolved Maven coordinates captured")
    # Cache scope is broader than shipped runtime: collect every POM and all archive notices
    # for the selected coordinates. POM claims are not authoritative legal evidence.
    for group,name,version in sorted(coords):
        key="maven:"+group+":"+name+"@"+version
        folder=cache/group/name/version
        poms=sorted(folder.glob("*/*.pom"));licenses=set();n=[]
        for p in poms:
            try:
                tree=ET.parse(p);licenses.update((x.text or "").strip() for x in tree.findall(".//{*}licenses/{*}license/{*}name") if x.text)
            except ET.ParseError:pass
        for a in sorted(folder.glob("*/*")):
            if a.suffix.lower() not in (".jar",".aar",".zip",".klib"):continue
            try:
                with zipfile.ZipFile(a) as z:
                    for f in z.infolist():
                        if not f.is_dir() and NOTICE.match(pathlib.PurePosixPath(f.filename).name) and f.file_size<=2_000_000:
                            n.append((a.name+":"+f.filename,z.read(f).decode(errors="replace")))
            except (OSError,zipfile.BadZipFile):pass
        lic="; ".join(sorted(licenses)) or "NOASSERTION"
        # Never infer SPDX from vague POM aliases. Reviewed exact evidence is needed.
        reasons,digest=check(key,lic,n)
        rows.append(dict(name=group+":"+name,version=version,key=key,license=lic,noticeSha256=digest,issues=reasons))
        for filename,t in n:texts.append("\n=== "+key+" / "+filename+" ===\n"+t)
    if upstream.is_dir():
        for p in sorted(upstream.rglob("*")):
            if not p.is_file() or any(x in (".git",".gradle","build") for x in p.relative_to(upstream).parts):continue
            if p.suffix.lower() in (".ttf",".otf",".woff",".woff2",".so",".dll",".dylib",".jar",".aar",".klib",".png",".jpg",".jpeg",".webp",".svg",".bin",".tflite",".onnx",".safetensors"):
                rows.append(dict(name=str(p.relative_to(upstream)),version=sha(p),license="NOASSERTION",issues=["asset or binary requires provenance/license review"]))
            if NOTICE.match(p.name) and p.stat().st_size<=2_000_000:
                texts.append("\n=== upstream / "+str(p.relative_to(upstream))+" ===\n"+p.read_text(errors="replace"))
        for cmd in (["rev-parse","HEAD"],["submodule","status","--recursive"]):
            try:texts.append("\n=== git "+" ".join(cmd)+" ===\n"+subprocess.check_output(["git","-C",str(upstream),*cmd],text=True))
            except subprocess.CalledProcessError:issues.append("Could not record upstream revision")
    else:issues.append("Native upstream missing")
    issues.append("Native inventory is partial: other targets, build plugins, nested binaries, full corresponding source and notice review required.")
    return rows,texts,issues
def main():
    a=argparse.ArgumentParser();a.add_argument("scope",choices=["npm","native","release"]);a.add_argument("--root",type=pathlib.Path,default=ROOT/"node_modules");a.add_argument("--upstream",type=pathlib.Path,default=ROOT/"upstream");a.add_argument("--cache",type=pathlib.Path,default=pathlib.Path.home()/".gradle/caches/modules-2/files-2.1");a.add_argument("--graph",type=pathlib.Path,action="append",default=[]);a.add_argument("--out",type=pathlib.Path,default=ROOT/"license-evidence");a.add_argument("--target",choices=["webPreview","legacyNative","proprietary"]);a.add_argument("--enforce",action="store_true");args=a.parse_args()
    if args.scope=="release":
        if not args.target or not POLICY["release"].get(args.target+"Approved"):
            sys.exit("BLOCKED: release approval missing. See DEPENDENCY_LICENSE_REPORT.md.")
        # This is only an additional release gate, never a replacement for dependency audit.
        print("Manual release approval recorded; dependency and content gates still apply.");return
    rows,texts,issues=npm(args.root) if args.scope=="npm" else native(args.upstream,args.cache,args.graph)
    args.out.mkdir(parents=True,exist_ok=True)
    blocked=[r for r in rows if r["issues"]]
    report=dict(scope=args.scope,complete=False,components=rows,inventoryIssues=issues,blockedCount=len(blocked),status="BLOCKED" if blocked or issues else "machine checks passed; legal review still required")
    (args.out/"inventory.json").write_text(json.dumps(report,indent=2,ensure_ascii=False))
    (args.out/"THIRD_PARTY_NOTICES.txt").write_text((ROOT/"THIRD_PARTY_NOTICES.txt").read_text()+"\n"+"\n".join(texts))
    print("Inventory:",len(rows),"entries;",len(blocked),"blocked;",len(issues),"inventory gaps")
    for r in blocked:print("REVIEW",r.get("key",r["name"]),r["license"],"; ".join(r["issues"]))
    if args.enforce and (blocked or issues):sys.exit("BLOCKED: dependency licensing review incomplete")
if __name__=="__main__":main()
