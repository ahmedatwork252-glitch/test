"""Check generated files after apply_patch.py and upgrade8.py, before Gradle."""
from pathlib import Path
import sys
from xml.etree import ElementTree

root = Path(sys.argv[1])
main = root / "androidApp/src/main"
java = main / "java/com/maxrave/simpmusic"
manifest = ElementTree.parse(main / "AndroidManifest.xml")
android = "{http://schemas.android.com/apk/res/android}"
services = [s for s in manifest.findall("application/service")
            if s.get(android+"name", "").endswith(".MahawiLocalService")]
assert len(services) == 1
assert services[0].get(android+"exported") == "false"
assert services[0].get(android+"foregroundServiceType") == "mediaPlayback"
assert "OpenDocument()" in (java/"MainActivity.kt").read_text()
service = (java/"MahawiLocalService.java").read_text()
assert "openAssetFileDescriptor" in service and "https:" not in service
assert "chooseMahawiAudio()" in (java/"MahawiExpressive.java").read_text()
home = root/"composeApp/src/commonMain/kotlin/com/maxrave/simpmusic/ui/screen/home"
for path in [home/"MahawiHome.kt",home/"MahawiCatalog.kt",java/"MahawiCompanion.java"]:
    for text in ["resolveVideo(", "loadSharedMediaItem(", "youtube.com", "getSearchDataSong("]:
        assert text not in path.read_text(), (path,text)
print("Generated Mahawi service, picker and catalog checks passed. Upstream routes require separate review.")
