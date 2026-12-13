import importlib.util,json,pathlib,tempfile,unittest
p=pathlib.Path(__file__).with_name("license_audit.py")
spec=importlib.util.spec_from_file_location("audit",p);m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
class LicenseGate(unittest.TestCase):
    def test_unknown_and_copyleft_blocked(self):
        for lic in ["NOASSERTION","GPL-3.0-only","AGPL-3.0-only","MIT OR GPL-3.0-only","Commercial"]:
            self.assertTrue(m.check("npm:test@1",lic,[("LICENSE","text")])[0])
    def test_approval_requires_exact_notice(self):
        key="npm:fixture@1";n=[("LICENSE","MIT fixture")]
        reasons,digest=m.check(key,"MIT",n);self.assertTrue(reasons)
        m.POLICY["exactPackageApprovals"][key]={"license":"MIT","noticeSha256":digest,"reviewer":"fixture","evidence":"fixture","scope":"test","reviewDate":"2026-12-13"}
        try:
            self.assertEqual(m.check(key,"MIT",n)[0],[])
            self.assertTrue(m.check(key,"MIT",[("LICENSE","changed")])[0])
            self.assertTrue(m.check("npm:fixture@2","MIT",n)[0])
        finally:m.POLICY["exactPackageApprovals"].pop(key,None)
    def test_tagged_notice_is_not_approval(self):
        for key in m.TAGGED_NOTICES:
            texts=m.tagged_notice(key,"MIT")
            self.assertIn("Permission is hereby granted",texts[0][1])
            self.assertFalse(m.tagged_notice(key+"0","MIT"))
            self.assertFalse(m.tagged_notice(key,"NOASSERTION"))
            self.assertTrue(m.check(key,"MIT",texts)[0])
    def test_nested_and_scoped(self):
        with tempfile.TemporaryDirectory() as t:
            root=pathlib.Path(t)
            for path,name in [("a","a"),("@x/b","@x/b"),("a/node_modules/c","c")]:
                d=root/path;d.mkdir(parents=True);(d/"package.json").write_text(json.dumps({"name":name,"version":"1","license":"MIT"}));(d/"LICENSE").write_text("notice")
            rows,_,errors=m.npm(root)
            self.assertFalse(errors);self.assertEqual({r["name"] for r in rows},{"a","@x/b","c"});self.assertTrue(all(r["issues"] for r in rows))
if __name__=="__main__":unittest.main()
