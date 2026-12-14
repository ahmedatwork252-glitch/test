import assert from "node:assert/strict";
import {parseLRC,lineAt,matched} from "../web/lyrics.js";
const rows=parseLRC("[offset:+200]\n[00:01.00][00:03.50]اختبار\n[00:02.3]Test");
assert.deepEqual(rows.map(x=>x.at),[1.2,2.5,3.7]);
assert.equal(lineAt(rows,1),-1);
assert.equal(lineAt(rows,1,200),0);
assert.equal(lineAt(rows,3),1);
assert.equal(matched({title:"Fixture",artist:"Artist",album:"Album"},{trackName:"fixture",artistName:"artist",albumName:"album",duration:102},100),true);
assert.equal(matched({title:"Fixture",artist:"Artist",album:"Album"},{trackName:"fixture",artistName:"artist",albumName:"wrong",duration:100},100),false);
assert.equal(matched({title:"Fixture",artist:"Artist"},{trackName:"fixture",artistName:"artist",duration:104},100),false);
console.log("LRC timestamp, offset, active line and exact metadata checks passed.");
import {parts,romanize} from '../web/lyrics.js'
assert.equal(romanize('قَلَم'),'qalam')
const voices=parts([{at:1},{at:1,background:true},{at:3}])
assert.equal(voices.harmony[0].index,1)
assert.equal(voices.main[1].index,2)

import {credit} from '../web/credits.js'
import {lyricCandidate} from '../web/video-karaoke.js'
assert.deepEqual(lyricCandidate(credit({title:'Moonlight (Official Audio)',artist:'Kite - Topic'})),{title:'Moonlight',artist:'Kite'})
assert.deepEqual(lyricCandidate(credit({title:'Kite - Moonlight [Official Video]',artist:'Label'})),{title:'Moonlight',artist:'Kite'})
assert.equal(lyricCandidate(credit({title:'Unknown',artist:'Label'})),null)
