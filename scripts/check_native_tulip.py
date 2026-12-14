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
scraper=root/"core/service/kotlinYtmusicScraper/src/commonMain/kotlin/com/maxrave/kotlinytmusicscraper"
client=(scraper/"Ytmusic.kt").read_text()
assert client.count("MahawiNoScraping")==2
assert "extractor.init()" not in client and "extractor.newPipePlayer(" not in client
assert (scraper/"YouTube.kt").read_text().count('check(false) { "Unavailable in MahawiPlay" }')==6
assert "MahawiStudio.valid(uri)" in service
assert '"/api/catalog"' in (java/"MahawiStudio.java").read_text()
assert "foojay-resolver" not in (root/"settings.gradle.kts").read_text()
assert "player.setDataSource(this,uri,headers)" in service
offline=(java/"MahawiOffline.java").read_text()
assert '"/offline/"' in offline and 'setInstanceFollowRedirects(false)' in offline
assert 'METADATA_KEY_ALBUM_ART' in service and 'onSkipToNext' in service
assert "android.media.browse.MediaBrowserService" in (main/"AndroidManifest.xml").read_text()
