"""Targeted changes to SimpMusic v2.8.0 after apply_patch.py. GPL-3.0-or-later."""
from pathlib import Path
import re, sys

def once(s, a, b):
    if s.count(a) != 1: raise RuntimeError('Source anchor not unique: '+a[:100])
    return s.replace(a,b,1)

def block_end(s, start):
    tokens=re.compile(r'//[^\n]*|/\*[\s\S]*?\*/|"""[\s\S]*?"""|"(?:\\.|[^"\\])*"|\'(?:\\.|[^\'\\])*\'|[{}]')
    depth=0
    for m in tokens.finditer(s,start):
        if m.group()=='{': depth+=1
        elif m.group()=='}':
            depth-=1
            if depth==0:return m.end()
    raise RuntimeError('Unclosed Kotlin block')

HOME_ACTIONS='''
    MahawiHomeLinks(
        openCatalog = { mahawiUriHandler.openUri("mahawiplay://catalog") },
        openRoom = { navController.navigate(com.maxrave.simpmusic.ui.navigation.destination.home.ListenTogetherDestination) },
    )
'''

def home_patch(s):
    s=once(s,'val coroutineScope = rememberCoroutineScope()', '''val mahawiUriHandler = androidx.compose.ui.platform.LocalUriHandler.current
    val coroutineScope = rememberCoroutineScope()''')
    a=s.index('if (shouldShowLogInAlert) {'); end=block_end(s,s.index('{',a))
    s=s[:a]+'''LaunchedEffect(shouldShowLogInAlert) {
        if (shouldShowLogInAlert) viewModel.doneShowLogInAlert(true)
    }'''+s[end:]
    a=s.index('if (homeData.isEmpty()) {'); end=block_end(s,s.index('{',a))
    old=s[a:end]; assert 'OfflineErrorState(' in old and 'return@Crossfade' in old
    s=s[:a]+'''if (homeData.isEmpty()) {
        Column(Modifier.fillMaxWidth().padding(horizontal = 18.dp).padding(top = with(LocalDensity.current) { topAppBarHeightPx.toDp() } + 16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            Text("Your music, your way", style = MaterialTheme.typography.headlineSmall)
            Text("The music provider did not return a home feed. Browse your library or try again.")
'''+HOME_ACTIONS+'''
            TextButton(onClick = { onRefresh() }) { Text("Retry music feed") }
            TextButton(onClick = { navController.navigate(LibraryDynamicPlaylistDestination(type = LibraryDynamicPlaylistType.Downloaded.toStringParams())) }) { Text("Open downloaded music") }
        }
        return@Crossfade
    }'''+s[end:]
    marker=s.index('ChartTitle()'); matches=list(re.finditer(r'\bitem\s*\{',s[:marker])); start=matches[-1].start(); end=block_end(s,s.index('{',start)); assert start<marker<end
    s=s[:start]+'''item { Text("Explore independent music rankings in Mahawi Chart above.", modifier = Modifier.padding(16.dp)) }'''+s[end:]
    anchor='itemsIndexed(homeShelves, key = { _, item ->'
    s=once(s,anchor,'''item(key = "mahawiplay-home-links") {
        Column(Modifier.fillMaxWidth().padding(horizontal = 15.dp).padding(top = with(LocalDensity.current) { topAppBarHeightPx.toDp() } + 8.dp)) {
'''+HOME_ACTIONS+'''
        }
    }
    '''+anchor)
    return s+'''

@Composable
private fun MahawiHomeLinks(openCatalog: () -> Unit, openRoom: () -> Unit) {
    Column(Modifier.fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(6.dp)) {
        if (getPlatform() == Platform.Android) {
            Button(onClick = openCatalog, modifier = Modifier.fillMaxWidth()) { Text("Mahawi Chart · Music encyclopedia") }
        }
        Button(onClick = openRoom, modifier = Modifier.fillMaxWidth()) { Text("Listen Together · Create or join a room") }
    }
}
'''

def patch(root):
    activity=root/'androidApp/src/main/java/com/maxrave/simpmusic/MainActivity.kt'
    a=activity.read_text()
    a=once(a,'mahawi.resume()', '''mahawi.resume()
        if (intent?.data?.scheme == "mahawiplay" && intent?.data?.host == "catalog") {
            intent.data = null
            window.decorView.post { mahawi.openCatalog() }
        }''')
    a=once(a,'super.onNewIntent(intent)','''super.onNewIntent(intent)
        if (intent.data?.scheme == "mahawiplay" && intent.data?.host == "catalog") {
            window.decorView.post { mahawi.openCatalog() }
            return
        }''')
    manifest=root/'androidApp/src/main/AndroidManifest.xml'; m=manifest.read_text()
    start=m.index('android:name=".MainActivity"'); end=m.index('</activity>',start)
    m=m[:end]+'''    <intent-filter>
            <action android:name="android.intent.action.VIEW" />
            <category android:name="android.intent.category.DEFAULT" />
            <category android:name="android.intent.category.BROWSABLE" />
            <data android:scheme="mahawiplay" android:host="catalog" />
        </intent-filter>
        '''+m[end:]
    import xml.etree.ElementTree as ET
    ET.fromstring(m)
    home=root/'composeApp/src/commonMain/kotlin/com/maxrave/simpmusic/ui/screen/home/HomeScreen.kt'
    h=home_patch(home.read_text())
    for p,v in [(activity,a),(manifest,m),(home,h)]:p.write_text(v)
    print('MahawiPlay 7 targeted Home changes applied; room protocol unchanged.')

if __name__=='__main__':patch(Path(sys.argv[1]).resolve())
