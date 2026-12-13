import { chromium } from "playwright";
import assert from "node:assert/strict";
const b=await chromium.launch({headless:true});
try{
 const page=await b.newPage({viewport:{width:1440,height:900},reducedMotion:"reduce"});
 const errors=[];page.on("pageerror",e=>errors.push(e.message));
 await page.addInitScript(()=>localStorage.setItem("mp8:onboarded","true"));
 await page.goto("http://127.0.0.1:8080/",{waitUntil:"domcontentloaded"});
 await page.getByRole("button",{name:"Your library"}).click();
 // Real generated WAV fixture, used only by this test; never published as catalog content.
 const rate=8000,samples=rate*2,wav=Buffer.alloc(44+samples*2);
 wav.write("RIFF",0);wav.writeUInt32LE(wav.length-8,4);wav.write("WAVEfmt ",8);wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22);wav.writeUInt32LE(rate,24);wav.writeUInt32LE(rate*2,28);wav.writeUInt16LE(2,32);wav.writeUInt16LE(16,34);wav.write("data",36);wav.writeUInt32LE(samples*2,40);
 for(let i=0;i<samples;i++)wav.writeInt16LE(Math.round(500*Math.sin(i*2*Math.PI*440/rate)),44+i*2);
 await page.locator("#files").setInputFiles({name:"QA audio fixture.wav",mimeType:"audio/wav",buffer:wav});
 await page.getByText("QA audio fixture",{exact:true}).first().waitFor();
 await page.getByText("QA audio fixture",{exact:true}).first().click();
 await page.waitForFunction(()=>document.querySelector("#audio").currentTime>0.1);
 await page.locator("#lrc").setInputFiles({name:"test.lrc",mimeType:"text/plain",buffer:Buffer.from("[00:00.00]Test line\n[00:01.00]اختبار")});
 await page.locator("#lyrics").getByText("اختبار").waitFor();
 await page.getByRole("button",{name:"New playlist"}).click();
 await page.getByPlaceholder("Playlist name").fill("QA playlist");
 await page.getByRole("button",{name:"Create",exact:true}).click();
 await page.getByText("QA playlist",{exact:true}).waitFor();
 await page.reload({waitUntil:"domcontentloaded"});
 await page.getByRole("button",{name:"Your library"}).click();
 await page.getByText("QA audio fixture",{exact:true}).first().waitFor();
 await page.getByText("QA playlist",{exact:true}).waitFor();
 await page.setViewportSize({width:390,height:844});
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1),"Mobile layout overflows");
 await page.locator("#mahawi").click();
 await page.getByPlaceholder("Try: play chill music").fill("pause");
 await page.getByRole("button",{name:"Send",exact:true}).click();
 await page.getByText("Playback paused.",{exact:true}).waitFor();
 assert.deepEqual(errors,[]);
 console.log("Browser local audio, LRC, playlist persistence, mobile layout and assistant control passed.");
}finally{await b.close()}
