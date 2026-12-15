import assert from 'node:assert/strict'
import {choose} from '../gemini.mjs'
const data={prompt:'relax',tracks:[{title:'A',url:'private-file',art:'private-cover'},{title:'B'}]}
const mock=async(url,opts)=>{
 assert(!url.includes('test-key'))
 assert.equal(opts.headers['x-goog-api-key'],'test-key')
 assert(!opts.body.includes('private-'))
 return Response.json({candidates:[{content:{parts:[{text:'[1,1,99,-1,"0",0]'}]}}]})
}
assert.deepEqual(await choose(data,'test-key',mock),[1,0])
assert.deepEqual(await choose(data,'',mock),[])
assert.deepEqual(await choose(data,'test-key',async()=>({ok:false})),[])
console.log('DJ filtering and fallback passed')
import {credit,libraryMatches,topCredits} from '../web/discovery.js'
import {converse} from '../gemini.mjs'
const song=credit({title:'Moonlight (Official Audio)',artist:'Kite - Topic'})
const unknown=credit({title:'Unknown song',artist:'Music uploads'})
assert.equal(song.artistName,'Kite')
assert.equal(unknown.artistName,'')
assert.equal(credit({title:'Kite - Moonlight',artist:'KiteVEVO'}).song,'Moonlight')
assert.equal(topCredits([song,song,unknown]).length,1)
const match={key:'upload:x',title:'Moonlight',artist:'Kite'}
assert.deepEqual(libraryMatches([match,{...match,key:'blocked',blocked:true},{...match,key:'other',artist:'Another'}],[song],'unrelated'),[match])
const turn=output=>converse({prompt:'Find Moonlight',previous:''},'fake',async(url,options)=>{
 assert.equal(options.headers['x-goog-api-key'],'fake')
 return Response.json({candidates:[{content:{parts:[{text:JSON.stringify(output)}]}}]})
})
assert.equal((await turn({kind:'music',query:'Moonlight'})).query,'Moonlight')
assert.equal(await turn({kind:'music',query:'Invented song'}),null)
assert.equal(await turn({kind:'chat',reply:'https://example.org'}),null)
assert.deepEqual(await turn({kind:'chat',reply:'How was your day?',id:'made up'}),{kind:'chat',reply:'How was your day?'})
console.log('Conversational routing, artist credit and library matching passed')
import {songQuery} from '../web/song-view.js'
import {matchLyrics} from '../web/song-lyrics.js'
assert.deepEqual(songQuery('Moonlight by Kite'),{title:'Moonlight',artist:'Kite'})
assert.deepEqual(songQuery('Side by Side',' Kite '),{title:'Side by Side',artist:'Kite'})
const lyricFixture={trackName:'Moonlight',artistName:'Kite',plainLyrics:'A test line'}
assert.equal(matchLyrics([lyricFixture],'moonlight','kite'),'A test line')
assert.equal(matchLyrics([lyricFixture],'moonlight','another'),null)
assert.equal(matchLyrics([lyricFixture,{...lyricFixture,plainLyrics:'Alternate text'}],'moonlight','kite'),null)
console.log('Title, singer, wrong-artist rejection and ambiguous lyrics passed')
import {parsePlayback,music_control,videoDevice,audioDevice} from '../web/playback.js'
for(const [phrase,mode] of [
 ['Play the video for Moonlight by Kite','video'],
 ['TULIP, play the song “Moonlight” by Kite in karaoke','karaoke'],
 ['Play audio Moonlight by Kite','audio'],
 ['Play Moonlight by Kite','auto'],
 ['ii daar muuqaal Moonlight by Kite','video'],
 ['شغل فيديو Moonlight بصوت Kite','video']
])assert.deepEqual(parsePlayback(phrase),{action:'play_song',title:'Moonlight',artist:'Kite',mode})
assert.equal(parsePlayback('watch the first one'),null)
assert.equal(parsePlayback('show me top artists'),null)
assert.equal(parsePlayback('untrusted player.destroy()'),null)
assert.equal(parsePlayback('الصوت ٥٥').value,55)
const events=[],player={
 pauseVideo:()=>events.push('pause'),playVideo:()=>events.push('play'),
 mute:()=>events.push('mute'),unMute:()=>events.push('unmute'),
 getVolume:()=>97,setVolume:n=>events.push(n)
}
const device=videoDevice(player,dir=>{events.push(dir);return true})
for(const q of ['pause','resume','skip','previous','set volume to 37%','volume up','mute'])await music_control(parsePlayback(q),device)
assert.deepEqual(events,['pause','play',1,-1,37,'unmute',100,'unmute','mute'])
const local={volume:.5,paused:true,play(){this.paused=false},pause(){this.paused=true}}
const localDevice=audioDevice(local,()=>false,v=>local.volume=v)
await music_control(parsePlayback('play'),localDevice)
await music_control(parsePlayback('volume 20'),localDevice)
assert.equal(local.volume,.2)
assert.equal(local.paused,false)
console.log('TULIP mode parsing and audio/video controller mapping passed')

import {discMatches} from '../web/video.js'
const discSong={title:'Moonlight',artist:'Kite'}
const owned={...discSong,source:'local',key:'owned:1'}
const stream={...discSong,source:'audius',key:'a:123'}
assert.deepEqual(discMatches(discSong,[stream,{...owned,artist:'Other'},owned,null,
 {...stream,blocked:true},{...stream,metadataOnly:true},{...owned,source:'youtube'},
 {...owned,title:'Moonlight (Live)'}]),[owned,stream])
assert.deepEqual(discMatches(null,[owned]),[])
assert.deepEqual(discMatches({title:'أَمَل',artist:'نور'},[{...owned,title:'أمل',artist:'نور'}]).length,1)
console.log('Disc source, credit and version filters passed')
