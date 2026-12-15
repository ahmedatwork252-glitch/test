"""Optional end-to-end check against the built preview. No external requests."""
import io
import os
import wave
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright, expect

origin = 'http://127.0.0.1:4211'
buf = io.BytesIO()
with wave.open(buf, 'wb') as f:
    f.setparams((1, 2, 8000, 0, 'NONE', ''))
    f.writeframes(bytes(8000 * 2 * 15))

artist = dict(id=222, name='Cove')
album = dict(id=333, title='Dusk', artist=artist)
songs = [dict(id=n, title=name, duration=120, artist=artist, album=album,
              preview='https://preview.dzcdn.net/sample')
         for n, name in enumerate(['Garden', 'Sunset', 'Roses'], 1)]
album = dict(album, tracks=dict(data=songs))
calls = []
errors = []
empty_rankings = False
empty_search = False
key_detected = False


def mock(route):
    u = urlparse(route.request.url)
    if u.hostname == '127.0.0.1' and not u.path.startswith(('/api/','/deezer/')):
        return route.continue_()
    if route.request.resource_type == 'media':
        return route.fulfill(body=buf.getvalue(), content_type='audio/wav', headers={'Access-Control-Allow-Origin':'*'})
    if u.hostname == 'api.audius.co':
        return route.fulfill(json={'data': [dict(id='abc', title='Water', user={'id':'u1','name':'River'}, duration=120)]})
    if u.path == '/api/youtube':
        if 'mode=status' in u.query:
            return route.fulfill(json={'configured':key_detected})
        if 'mode=search' in u.query:
            calls.append('yt-search')
            return route.fulfill(json={'videos':[{'id':'aAbBcCdDeEf','title':'Music test','channel':'Artist'}]})
        calls.append('yt-lookup')
        if 'Sunset' in u.query:
            return route.fulfill(status=429, json={'error':'YouTube search quota reached.'})
        return route.fulfill(json={'id':'aAbBcCdDeEf', 'title':'Garden · Test'})
    if u.path.startswith('/deezer/'):
        path = u.path[len('/deezer/'):]
        calls.append(path)
        if empty_rankings and path in ('chart/0/tracks','artist/222/top','artist/222/albums'):
            return route.fulfill(json={'data':[]})
        if empty_search and path in ('search','search/album'):
            return route.fulfill(json={'data':[]})
        if path == 'chart/1/tracks' and calls.count(path) == 1:
            return route.fulfill(json={'unexpected':[]})
        if path.startswith('track/'):
            return route.fulfill(json=songs[int(path.split('/')[1])-1])
        data = {'chart/0/tracks':dict(data=songs + [dict(songs[0],id=4,title='Unavailable',preview='')]),
                'chart/0/albums':dict(data=[]), 'chart/0/artists':dict(data=[artist]),
                'chart/1/tracks':dict(data=[]), 'chart/1/artists':dict(data=[artist]),
                'genre':dict(data=[dict(id=1,name='Jazz')]), 'search':dict(data=songs),
                'search/artist':dict(data=[artist]), 'search/album':dict(data=[album]),
                'artist/222':artist, 'album/333':album, 'artist/222/top':dict(data=songs),
                'artist/222/albums':dict(data=[album])}
        return route.fulfill(json=data.get(path, {}))
    route.abort()


with sync_playwright() as w:
    browser = w.chromium.launch(executable_path=os.environ.get('CHROME_BIN'), args=['--disable-gpu'])
    page = browser.new_page(viewport={'width':1366,'height':860}, service_workers='block')
    page.set_default_timeout(4500)
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.route('**/*',mock)
    page.add_init_script("""window.YT={Player:class {
      constructor(slot,opts){
        this.events=opts.events
        slot.textContent='Simulated official embed'
        setTimeout(()=>this.events.onReady({target:this}),50)
      }
      playVideo(){this.events.onStateChange({data:1})}
      pauseVideo(){this.events.onStateChange({data:2})}
      getDuration(){return 120} getCurrentTime(){return 10}
      setVolume(){} destroy(){} seekTo(){}
    }}""")
    page.goto(origin)
    def click(name):
        page.get_by_role('button',name=name,exact=True).first.click()
    def fill(name):
        page.get_by_label('Playlist name').fill(name)
    def safe_width():
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
    expect(page.get_by_role('button',name='Play Unavailable')).to_be_disabled()
    expect(page.get_by_text('No preview',exact=True)).to_be_visible()
    expect(page.get_by_text('Albums behind the hits')).to_be_visible()
    page.locator('.genre .card').first.click()
    expect(page.locator('.failure')).to_contain_text('Expected a data array')
    expect(page.locator('.artist .card')).to_have_count(1)
    click('Retry')
    expect(page.locator('.catalogNote')).to_contain_text('empty genre chart')
    expect(page.locator('.track')).to_have_count(3)
    page.locator('nav [data-key=home]').click()
    click('Play Garden')
    expect(page.locator('.player [aria-label="Pause"]')).to_be_visible()
    assert calls.count('track/1') == 1
    expect(page.locator('.player [aria-label="Pause"]')).to_be_visible()
    page.locator('.track .meta a').first.click()
    expect(page.locator('.detail h1')).to_have_text('Cove')
    expect(page.locator('.player [aria-label="Pause"]')).to_be_visible()
    page.locator('.track .albumName').first.click()
    expect(page.locator('.detail h1')).to_have_text('Dusk')
    click('Next')
    expect(page.locator('.identity strong')).to_have_text('Sunset')
    expect(page.locator('.player [aria-label="Pause"]')).to_be_visible()
    click('Previous')
    expect(page.locator('.player [aria-label="Pause"]')).to_be_visible()
    assert calls.count('track/1') == 2
    click('Shuffle')
    click('Repeat off')
    click('Mute')
    click('Unmute')
    page.get_by_label('Seek',exact=True).press('ArrowRight')
    click('Add to queue · Sunset')
    click('Queue')
    expect(page.locator('.mini')).to_have_count(4)
    click('Close')
    click('Like Garden')
    click('Add to playlist · Garden')
    page.locator('dialog .pill').click()
    fill('My music')
    page.locator('dialog form button').click()
    page.reload()
    page.locator('nav [data-key=library]').click()
    page.locator('.collections a').last.click()
    expect(page.locator('h1')).to_have_text('My music')
    click('Rename playlist')
    fill('Evening')
    click('Save changes')
    expect(page.locator('h1')).to_have_text('Evening')
    click('Remove from playlist · Garden')
    click('Remove song')
    expect(page.locator('.track')).to_have_count(0)
    click('Delete playlist')
    page.locator('dialog .pill').click()
    page.locator('.collections a').first.click()
    expect(page.locator('.track')).to_have_count(1)
    click('Unlike Garden')
    for width in [320,390,768,1024,1280]:
        page.set_viewport_size({'width':width,'height':812})
        safe_width()
    page.set_viewport_size({'width':375,'height':812})
    page.locator('nav [data-key=search]').click()
    searches_before = calls.count('search')
    page.get_by_label('Search music').press_sequentially('Garde',delay=25)
    expect(page.locator('.track').first).to_be_visible()
    assert calls.count('search')==searches_before+1
    click('Artists')
    expect(page.locator('.card strong')).to_have_text('Cove')
    click('Albums')
    expect(page.locator('.card strong')).to_have_text('Dusk')
    click('Audius')
    click('Play Water')
    expect(page.locator('.player [aria-label="Pause"]')).to_be_visible()
    click('Tracks')
    click('Play full song on YouTube · Garden')
    expect(page.locator('#yt-host')).to_be_visible()
    expect(page.locator('.player [aria-label="Pause"]')).to_be_visible()
    safe_width()
    click('Close YouTube')
    click('Play full song on YouTube · Sunset')
    expect(page.locator('.playerError')).to_contain_text('quota')
    click('Preview')
    expect(page.locator('.player [aria-label="Pause"]')).to_be_visible()
    for width in [320,390,768,1024,1280]:
        page.set_viewport_size({'width':width,'height':812})
        safe_width()
    # Reproduce the reported successful-but-empty chart, artist and album lists.
    empty_rankings = True
    page.goto(origin+'/#/charts')
    page.reload()
    expect(page.locator('.catalogNote')).to_be_visible()
    expect(page.locator('.track')).to_have_count(3)
    expect(page.locator('.album .card')).to_have_count(1)
    page.locator('.artist .card').first.click()
    expect(page.locator('.catalogNote')).to_be_visible()
    expect(page.locator('.track')).to_have_count(3)
    expect(page.locator('.album .card')).to_have_count(1)
    empty_rankings = False
    click('Retry Deezer')
    expect(page.get_by_text('Top tracks',exact=True)).to_be_visible()
    expect(page.locator('.catalogNote')).to_have_count(0)
    page.locator('nav [data-key=charts]').click()
    click('Retry Deezer')
    expect(page.get_by_text('Top tracks',exact=True)).to_be_visible()
    expect(page.locator('.track')).to_have_count(4)
    empty_rankings = True
    empty_search = True
    page.reload()
    expect(page.get_by_text('Trending on Audius')).to_be_visible()
    expect(page.locator('.track')).to_have_count(1)
    expect(page.locator('.track .badge')).to_contain_text('Full (Audius)')
    page.locator('nav [data-key=search]').click()
    expect(page.locator('.ytFallback')).to_contain_text('Key missing on server')
    key_detected = True
    click('Check again')
    expect(page.locator('.ytFallback')).to_contain_text('Key detected on server')
    page.get_by_label('Search music').fill('Adele')
    expect(page.get_by_role('button',name='Search YouTube')).to_be_visible()
    assert 'yt-search' not in calls
    before = calls.count('yt-lookup')
    click('Search YouTube')
    page.locator('.ytMatch').first.click()
    expect(page.locator('#yt-host')).to_be_visible()
    expect(page.locator('.identity strong')).to_have_text('Music test')
    assert calls.count('yt-search') == 1 and calls.count('yt-lookup') == before
    assert not errors,errors
    print('PASS navigation, mobile, transport, library, search, provider selection and quota recovery')
    browser.close()
