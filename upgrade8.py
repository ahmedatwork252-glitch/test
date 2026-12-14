"""Install Mahawi Home, the studio service and native provider restrictions."""
from pathlib import Path
import shutil, sys, re
from upgrade7 import block_end, once

HERE=Path(__file__).resolve().parent

def home_patch(s):
    start=s.index("fun HomeScreen(")
    anchor="    val coroutineScope = rememberCoroutineScope()"
    point=s.index(anchor,start)
    body=s.rfind("{",start,point)
    if body<0 or not s[body:point].strip()=="{":
        raise ValueError("Unexpected HomeScreen body")
    end=block_end(s,body)
    return s[:body]+'''{
    LaunchedEffect(Unit) { onScrolling(true) }
    MahawiHome(navController, sharedViewModel)
}'''+s[end:]

def restrict_provider(root):
    """Disable the legacy scraping clients in the generated checkout only."""
    folder=root/"core/service/kotlinYtmusicScraper/src/commonMain/kotlin/com/maxrave/kotlinytmusicscraper"
    api=folder/"YouTube.kt"
    client=folder/"Ytmusic.kt"
    a=api.read_text()
    c=client.read_text()
    for method in ("player", "getSkipSegments", "getFullMetadata", "pipeStream", "getYouTubeCaption", "scrapeYouTube"):
        anchor="    suspend fun "+method+"("
        if a.count(anchor)!=1:
            raise ValueError("Unexpected provider signature for "+method)
        start=a.index(anchor)
        pos=a.index("runCatching {",start)+len("runCatching {")
        if pos-start>600:
            raise ValueError("Missing provider guard anchor")
        a=a[:pos]+'\n            check(false) { "Unavailable in MahawiPlay" }'+a[pos:]
    c=once(c,"        extractor.init()","        // MahawiPlay does not initialize legacy extractors.")
    c=once(c,"            extractor.logIn(value)","            // No credential handoff to extractors.")
    c=once(c,"= extractor.newPipePlayer(videoId)","= emptyList()")
    c=once(c,"= extractor.liveHlsUrl(videoId)","= null")
    anchor="HttpClient(getEngine()) {"
    if c.count(anchor)!=2:
        raise ValueError("Unexpected scraper HTTP clients")
    c=c.replace(anchor,anchor+'''
            install(io.ktor.client.plugins.api.createClientPlugin("MahawiNoScraping") {
                onRequest { _, _ -> error("Legacy provider disabled in MahawiPlay") }
            })''')
    api.write_text(a)
    client.write_text(c)

def use_installed_jdk(root):
    # All explicit toolchains use JDK 21, already installed by setup-java.
    path=root/"settings.gradle.kts"
    block='''plugins {
    id("org.gradle.toolchains.foojay-resolver-convention") version "1.0.0"
}'''
    path.write_text(once(path.read_text(),block,"// MahawiPlay uses the installed JDK 21."))

def patch(root):
    use_installed_jdk(root)
    restrict_provider(root)
    folder=root/"composeApp/src/commonMain/kotlin/com/maxrave/simpmusic/ui/screen/home"
    home=folder/"HomeScreen.kt"
    original=home.read_text()
    modified=home_patch(original)
    modified=once(modified,"viewModel: HomeViewModel =\n        koinViewModel(),","viewModel: HomeViewModel? = null,")
    # preserve helper functions (QuickPicks etc) used by other screens.
    home.write_text(modified)
    for name in ("MahawiCatalog.kt","MahawiHome.kt"):
        shutil.copy2(HERE/"patches/v8"/name,folder/name)
    # V8 onboarding lives in native Home; retain the tulip and its manual menu.
    companion=root/"androidApp/src/main/java/com/maxrave/simpmusic/MahawiCompanion.java"
    s=companion.read_text()
    s,n=re.subn(r'if\(!prefs\.getBoolean\("onboarded_v7",false\)\)UI\.postDelayed\(\(\)->\{if\(active&&dialog==null\)catalog\(true\);\},1800\);','',s)
    if n!=1: raise ValueError("Legacy onboarding anchor changed")
    s=once(s,"final Activity activity; final SharedPreferences prefs;","final Activity activity; final SharedPreferences prefs; MahawiExpressive expressive;")
    s=once(s,"public void pause(){active=false;","public void pause(){if(expressive!=null)expressive.close();active=false;")
    start=s.index("  void open(){")
    end=block_end(s,s.index("{",start))
    s=s[:start]+"  void open(){if(expressive==null)expressive=new MahawiExpressive(this);expressive.open();}"+s[end:]
    companion.write_text(s)
    shutil.copy2(HERE/"patches/MahawiExpressive.java",companion.parent/"MahawiExpressive.java")
    shutil.copy2(HERE/"patches/MahawiLocalService.java",companion.parent/"MahawiLocalService.java")
    activity=companion.parent/"MainActivity.kt"
    activity.write_text(once(activity.read_text(),"    // MahawiPlay native customization","""    // MahawiPlay native customization
    private val mahawiFile = registerForActivityResult(
        androidx.activity.result.contract.ActivityResultContracts.OpenDocument()
    ) { uri ->
        if (uri?.scheme == "content") {
            startForegroundService(Intent(this, MahawiLocalService::class.java)
                .setData(uri).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION))
        }
    }
    fun chooseMahawiAudio() { mahawiFile.launch(arrayOf("audio/*")) }
"""))
    shutil.copy2(HERE/"patches/MahawiStudio.java",companion.parent/"MahawiStudio.java")
    shutil.copy2(HERE/"patches/MahawiOffline.java",companion.parent/"MahawiOffline.java")
    assets=root/"androidApp/src/main/assets/mahawi"
    assets.mkdir(parents=True,exist_ok=True)
    for name in ("floral-tulip.jpg","floral-rose.jpg","floral-credits.json"):
        source=HERE/"web"/name
        if source.is_file():shutil.copy2(source,assets/name)
    manifest=root/"androidApp/src/main/AndroidManifest.xml"
    m=manifest.read_text()
    if 'android.permission.RECORD_AUDIO' not in m:
        m=once(m,'<uses-permission android:name="android.permission.INTERNET" />','<uses-permission android:name="android.permission.INTERNET" />\n    <uses-permission android:name="android.permission.RECORD_AUDIO" />')
    # SpeechRecognizer service visibility on Android 11+; keep the upstream queries element.
    if 'android.speech.RecognitionService' not in m:
        if '<queries>' in m: m=m.replace('<queries>','<queries><intent><action android:name="android.speech.RecognitionService" /></intent>',1)
        else: m=m.replace('<application','<queries><intent><action android:name="android.speech.RecognitionService" /></intent></queries>\n    <application',1)
    m=once(m,'<service android:name="com.maxrave.simpmusic.MahawiOverlay"','''<service android:name="com.maxrave.simpmusic.MahawiLocalService"
            android:exported="false" android:foregroundServiceType="mediaPlayback" />
        <service android:name="com.maxrave.simpmusic.MahawiOverlay"''')
    manifest.write_text(m)
    # Do not relabel a third-party chart as ours. Remove the call from Home;
    # other original screen functions and legal attribution stay intact.
    testdir=root/"composeApp/src/commonTest/kotlin/com/maxrave/simpmusic/ui/screen/home"
    testdir.mkdir(parents=True,exist_ok=True)
    shutil.copy2(HERE/"patches/v8/MahawiCatalogTest.kt",testdir/"MahawiCatalogTest.kt")
    # Version code increments without altering application id/signing.
    versions=root/"gradle/libs.versions.toml"
    v=versions.read_text()
    v=once(v,'version-name = "2.8.0"','version-name = "9.0.0"')
    v=once(v,'version-code = "65"','version-code = "69"')
    versions.write_text(v)
    for name in ("supabase","docs"):
        if (HERE/name).is_dir():shutil.copytree(HERE/name,root/("mahawiplay-"+name),dirs_exist_ok=True)
    print("MahawiPlay 8 Home installed; legacy scraper clients disabled, license preserved.")

if __name__=="__main__":patch(Path(sys.argv[1]).resolve())
