#!/usr/bin/env python3
"""Apply the original MahawiPlay changes to a checked-out SimpMusic v2.8.0 tree."""
from pathlib import Path
import argparse, re, shutil, xml.etree.ElementTree as ET

HERE=Path(__file__).resolve().parent
MARK='// MahawiPlay native customization'
ANDROID='http://schemas.android.com/apk/res/android'
def exact(s,old,new):
    if s.count(old)!=1: raise ValueError(f'Expected exactly one anchor: {old[:110]!r}')
    return s.replace(old,new,1)
def patch(root):
    a=root/'androidApp'; main=a/'src/main'; java=main/'java/com/maxrave/simpmusic'
    activity=java/'MainActivity.kt'; manifest=main/'AndroidManifest.xml'; gradle=a/'build.gradle.kts'; theme=root/'composeApp/src/commonMain/kotlin/com/maxrave/simpmusic/ui/theme/Theme.kt'
    for p in [activity,manifest,gradle,theme]:
        if not p.is_file(): raise FileNotFoundError(p)
    s=activity.read_text(); m=manifest.read_text(); g=gradle.read_text(); t=theme.read_text()
    if MARK in s: raise ValueError('Already patched; use a clean upstream checkout.')
    s=exact(s,'class MainActivity : AppCompatActivity() {','''class MainActivity : AppCompatActivity() {
    // MahawiPlay native customization
    private val mahawi by lazy { MahawiCompanion(this) }
    override fun onResume() {
        super.onResume()
        mahawi.resume()
    }
    override fun onPause() {
        mahawi.pause()
        super.onPause()
    }
''')
    s=exact(s,'override fun onDestroy() {','override fun onDestroy() {\n        mahawi.destroy()')
    g=exact(g,'applicationId = "com.maxrave.simpmusic"','applicationId = "com.mahawiplay.music"')
    # Keep existing selectable color settings. Only change the built-in seed.
    t=exact(t,'customThemeColor ?: seed','customThemeColor ?: Color(0xFFFF82B3)')
    t=exact(t,'} else {\n            seed\n        }','} else {\n            Color(0xFFFF82B3)\n        }')
    m=exact(m,'    <uses-permission android:name="android.permission.INTERNET" />','''    <uses-permission android:name="android.permission.INTERNET" />
    <uses-permission android:name="android.permission.SYSTEM_ALERT_WINDOW" />
    <uses-permission android:name="android.permission.FOREGROUND_SERVICE" />
    <uses-permission android:name="android.permission.FOREGROUND_SERVICE_SPECIAL_USE" />''')
    m=exact(m,'        android:label="@string/app_name"','        android:label="MahawiPlay"')
    # Existing aliases keep their identifiers and component settings; update launcher visuals.
    m=re.sub(r'android:(icon|roundIcon)="@mipmap/ic_launcher[^\"]*"',r'android:\1="@drawable/mahawiplay_icon"',m)
    m=exact(m,'        <activity\n            android:name=".MainActivity"','''        <service android:name="com.maxrave.simpmusic.MahawiOverlay"
            android:exported="false" android:foregroundServiceType="specialUse">
            <property android:name="android.app.PROPERTY_SPECIAL_USE_FGS_SUBTYPE"
                android:value="User-requested floating music companion with persistent stop control" />
        </service>
        <activity
            android:name=".MainActivity"''')
    ET.fromstring(m)
    for p,content in [(activity,s),(manifest,m),(gradle,g),(theme,t)]:p.write_text(content)
    # Rebrand explicit app_name strings, not upstream code names or attribution.
    for folder in [main/'res',root/'composeApp/src/commonMain/composeResources']:
        if folder.exists():
            for p in folder.glob('values*/strings.xml'):
                old=p.read_text(); new=re.sub(r'(<string\s+name="app_name"[^>]*>)[^<]*(</string>)',r'\g<1>MahawiPlay\g<2>',old)
                if old!=new: p.write_text(new)
    for n in ['MahawiCompanion.java','MahawiOverlay.java','MahawiPortrait.java']:shutil.copy2(HERE/'patches'/n,java/n)
    drawable=main/'res/drawable';drawable.mkdir(parents=True,exist_ok=True);shutil.copy2(HERE/'patches/mahawiplay_icon.xml',drawable/'mahawiplay_icon.xml')
    (root/'MAHAWIPLAY-CHANGES.md').write_text((HERE/'CHANGES.md').read_text())
    print('MahawiPlay patch applied. Upstream player and license retained.')
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('source',type=Path);args=p.parse_args();patch(args.source.resolve())
