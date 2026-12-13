/* Mahawi expressive companion: native browser animation and Web Speech APIs. GPL-3.0-or-later. */
export function setupCompanion({audio,submit,recognize,read,write,notice}){
 const $=id=>document.getElementById(id),stage=$("companionStage"),chat=$("chat");
 const defaults={nickname:"Babe",language:"en",voice:"",volume:.8,greeting:"session",intensity:1,reduced:false,mute:false,speakReplies:true};
 let beatContext=null,beatFrame=0,beatStream=null;
 let settings={...defaults,...read("voiceSettings",{})},speech=null,utterance=null,epoch=0,timers=[],blinkTimer=0,opened=false,lastGreeting=0,sessionGreeted=false,mode="idle",express="idle",audioVolume=null;
 const synth=window.speechSynthesis;
 const schedule=(fn,ms)=>{const n=epoch;const id=setTimeout(()=>{if(n===epoch&&chat.open)fn()},ms);timers.push(id)};
 function emotion(e){express=e;stage.dataset.expression=e}
 function setMode(m){mode=m;stage.dataset.mode=m;$("voiceStop").disabled=m==="idle";$("voiceStart").disabled=m==="recognition"}
 function stop(){epoch++;timers.forEach(clearTimeout);timers=[];clearTimeout(blinkTimer);if(speech){const s=speech;speech=null;s.onend=null;s.onresult=null;s.onerror=null;try{s.abort()}catch{}}if(synth){utterance=null;synth.cancel()}if(audioVolume!==null){audio.volume=audioVolume;audioVolume=null}setMode("idle");stage.classList.remove("waking","blink","wink");emotion("idle");if(chat.open)randomBlink()}
 function randomBlink(){clearTimeout(blinkTimer);if(!chat.open)return;blinkTimer=setTimeout(()=>{if(!chat.open)return;stage.classList.add("blink");setTimeout(()=>stage.classList.remove("blink"),150);randomBlink()},2800+Math.random()*4500)}
 function voices(){return synth?.getVoices()||[]}
 function pickVoice(lang){const available=voices().filter(v=>v.lang.toLowerCase().startsWith(lang));return available.find(v=>v.voiceURI===settings.voice)||available.find(v=>/female|zira|samantha|aria|jenny|sonia/i.test(v.name))||available[0]}
 function say(text,{greeting=false}={}){
  if(!chat.open||!synth||!window.SpeechSynthesisUtterance){$("voiceStatus").textContent="Speech output is unavailable in this browser.";return}
  if(greeting&&settings.mute)return;
  const voice=pickVoice(settings.language);
  if(settings.language==="so"&&!voice){$("voiceStatus").textContent="No Somali voice is installed. Text conversation remains available.";return}
  if(mode==="recognition"||mode==="listening")return;
  if(utterance){utterance=null;synth.cancel()}
  const u=new SpeechSynthesisUtterance(text);u.lang=settings.language==="so"?"so-SO":"en-US";if(voice)u.voice=voice;u.volume=settings.volume;u.rate=.94;u.pitch=1.04;
  utterance=u;
  u.onstart=()=>{if(utterance!==u)return;setMode("speaking");$("voiceStatus").textContent="Mahawi is speaking…";if(!audio.paused&&audioVolume===null){audioVolume=audio.volume;audio.volume=Math.min(audio.volume,.2)}};
  u.onboundary=()=>{if(utterance!==u)return;stage.classList.remove("syllable");void stage.offsetWidth;stage.classList.add("syllable")};
  const done=(error)=>{if(utterance!==u)return;utterance=null;if(audioVolume!==null){audio.volume=audioVolume;audioVolume=null}setMode("idle");if(error)$("voiceStatus").textContent="Voice could not start. Tap Talk or enable an installed voice.";else{$("voiceStatus").textContent="Ready";if(greeting){stage.classList.add("wink");schedule(()=>stage.classList.remove("wink"),420)}}};
  u.onend=()=>done(false);u.onerror=()=>done(true);synth.speak(u);
 }
 function stopBeat(){cancelAnimationFrame(beatFrame);if(beatContext){beatContext.close().catch(()=>{});beatContext=null}beatStream=null;stage.style.setProperty("--beat","0")}
 function startBeat(){
  stopBeat();if(settings.reduced||!chat.open||audio.paused)return;
  const capture=audio.captureStream||audio.mozCaptureStream,AudioCtx=window.AudioContext||window.webkitAudioContext;
  if(!capture||!AudioCtx)return;
  try{const stream=capture.call(audio);if(!stream.getAudioTracks().length)return;beatStream=stream;const context=new AudioCtx();beatContext=context;const analyser=context.createAnalyser();analyser.fftSize=1024;context.createMediaStreamSource(stream).connect(analyser);const bins=new Uint8Array(analyser.frequencyBinCount);let average=0,pulse=0;
  context.resume().catch(()=>{});const draw=()=>{if(beatContext!==context||!chat.open||audio.paused){stopBeat();return}analyser.getByteFrequencyData(bins);const end=Math.min(bins.length,Math.max(2,Math.ceil(180*analyser.fftSize/context.sampleRate)));let bass=0;for(let i=1;i<end;i++)bass+=bins[i];bass/=Math.max(1,end-1);average=.92*average+.08*bass;pulse=Math.max(pulse*.85,Math.max(0,(bass-average-8)/70));stage.style.setProperty("--beat",String(Math.min(1,pulse)*settings.intensity));beatFrame=requestAnimationFrame(draw)};draw()}catch{stopBeat()}
 }
 function reaction(text){const t=String(text).toLowerCase();if(/^(play|search|find|ii daar|ii raadi)\b/.test(t))return "attentive";if(/could not|couldn't|unavailable|not configured|no match/.test(t))return "curious";if(/sad|lonely|murug|upset|hurt|cry|sorry/.test(t))return "caring";if(/sleepy|tired|hurdo/.test(t))return "sleepy";if(/excited|amazing|fantastic/.test(t))return "excited";if(/happy|love|farxad|great/.test(t))return "happy";if(/relax|calm|sleep|chill|degan/.test(t))return "calm";return "attentive"}
 function open(){stop();opened=true;startBeat();stage.style.setProperty("--motion",String(settings.intensity));stage.classList.toggle("reduce-motion",settings.reduced);stage.classList.add("waking");stage.dataset.expression="closed";$("wakeText").textContent="";$("voiceStatus").textContent="Waking up…";const should=settings.greeting==="always"?(Date.now()-lastGreeting>30000):settings.greeting==="session"?!sessionGreeted:settings.greeting==="hourly"?Date.now()-lastGreeting>3600000:false;
 if(!should&&sessionGreeted){stage.classList.remove("waking");stage.classList.add("bloom");emotion("attentive");$("wakeText").textContent="What are we listening to today?";$("voiceStatus").textContent="Ready";randomBlink();return}
 schedule(()=>{emotion("attentive");stage.classList.add("blink");schedule(()=>stage.classList.remove("blink"),130)},550);
 schedule(()=>{stage.classList.add("blink");schedule(()=>stage.classList.remove("blink"),140)},1200);
 schedule(()=>{emotion("happy");stage.classList.add("bloom")},1550);
 schedule(()=>{stage.classList.remove("waking");if(should){lastGreeting=Date.now();sessionGreeted=true;const text=settings.language==="so"?"Haye "+settings.nickname+", maanta maxaynu dhegaysanaynaa?":"Hey "+settings.nickname+", what are we listening to today?";$("wakeText").textContent=text;say(text,{greeting:true});if(settings.mute)$("voiceStatus").textContent="Greeting muted"}else{$("wakeText").textContent="What are we listening to today?";$("voiceStatus").textContent="Ready"}randomBlink()},2500)
 }
 function close(){opened=false;stopBeat();stop();stage.classList.remove("bloom");$("wakeText").textContent=""}
 function startSpeech(){
  stop();if(!chat.open)return;
  const Speech=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!Speech){$("voiceStatus").textContent="Speech recognition is not supported by this browser. Type your message instead.";return}
  if(!read("speechConsent",false)){if(!confirm("Allow voice conversation? Your browser's speech service may process microphone audio."))return;write("speechConsent",true)}
  const rec=new Speech();speech=rec;rec.lang=settings.language==="so"?"so-SO":"en-US";rec.continuous=false;rec.interimResults=true;let final="";
  rec.onstart=()=>{if(!audio.paused&&audioVolume===null){audioVolume=audio.volume;audio.volume=Math.min(audio.volume,.12)}setMode("listening");emotion("attentive");$("voiceStatus").textContent="Listening to your voice…"};
  rec.onresult=e=>{let partial="";for(let i=e.resultIndex;i<e.results.length;i++){const t=e.results[i][0].transcript;if(e.results[i].isFinal)final+=t;else partial+=t}$("voiceStatus").textContent=final+partial;stage.classList.add("heard");schedule(()=>stage.classList.remove("heard"),180)};
  rec.onerror=e=>{$("voiceStatus").textContent=e.error==="not-allowed"?"Microphone access was denied. You can type instead.":"Voice input unavailable. You can type instead.";speech=null;if(audioVolume!==null){audio.volume=audioVolume;audioVolume=null}setMode("idle");randomBlink()};
  rec.onend=()=>{if(speech!==rec)return;speech=null;if(audioVolume!==null){audio.volume=audioVolume;audioVolume=null}setMode("idle");randomBlink();if(!chat.open||!final.trim())return;const q=final.trim();if(/find (a |this |the )?song|what song is (this|playing)|heestan raadi/i.test(q)){recognize();return}submit(q,true)};
  try{rec.start()}catch{$("voiceStatus").textContent="Could not start microphone.";setMode("idle")}
 }
 function settingsDialog(){const d=document.createElement("dialog");d.className="voice-preferences";const h=document.createElement("h2");h.textContent="Mahawi preferences";d.append(h);function field(name,type,value,change,opts=[]){const l=document.createElement("label");l.textContent=name;const i=document.createElement(type==="select"?"select":"input");if(type==="select"){for(const [v,t] of opts){const o=document.createElement("option");o.value=v;o.textContent=t;i.append(o)}i.value=value}else{i.type=type;if(type==="checkbox")i.checked=value;else i.value=value;if(type==="range"){i.min=0;i.max=1;i.step=.1}if(type==="text")i.maxLength=40}i.onchange=()=>{change(type==="checkbox"?i.checked:type==="range"?Number(i.value):i.value);write("voiceSettings",settings);stage.style.setProperty("--motion",String(settings.intensity));stage.classList.toggle("reduce-motion",settings.reduced)};l.append(i);d.append(l)}
 field("Nickname","text",settings.nickname,v=>settings.nickname=v.trim().slice(0,40)||"Babe");
 field("Language","select",settings.language,v=>settings.language=v,[["en","English"],["so","Somali (if installed)"]]);
 field("Voice","select",settings.voice,v=>settings.voice=v,[["","Automatic"],...voices().filter(v=>/^(en|so)/i.test(v.lang)).map(v=>[v.voiceURI,v.name+" ("+v.lang+")"])]);
 field("Voice volume","range",settings.volume,v=>settings.volume=v);
 field("Greeting frequency","select",settings.greeting,v=>settings.greeting=v,[["session","Once per session"],["hourly","At most once per hour"],["always","On open (30s minimum)"],["never","Never"]]);
 field("Animation intensity","range",settings.intensity,v=>settings.intensity=v);
 field("Reduced motion","checkbox",settings.reduced,v=>settings.reduced=v);
 field("Mute greetings","checkbox",settings.mute,v=>settings.mute=v);
 field("Speak text replies","checkbox",settings.speakReplies,v=>settings.speakReplies=v);
 const b=document.createElement("button");b.textContent="Done";b.className="primary";b.onclick=()=>d.close();d.append(b);d.onclose=()=>d.remove();document.body.append(d);d.showModal()}
 $("voiceStart").onclick=startSpeech;$("voiceStop").onclick=()=>{stop();$("voiceStatus").textContent="Voice stopped."};$("voiceSettings").onclick=settingsDialog;
 $("findSong").onclick=()=>{stop();recognize()};
 document.addEventListener("visibilitychange",()=>{if(document.hidden)stop()});
 audio.addEventListener("play",()=>{stage.classList.add("music-active");if(chat.open&&mode==="idle")emotion("happy");if(chat.open)startBeat()});audio.addEventListener("pause",()=>{stage.classList.remove("music-active");stopBeat()});audio.addEventListener("playing",()=>{if(chat.open)startBeat()});
 return {open,close,stop,settingsDialog,get epoch(){return epoch},react(text){emotion(reaction(text))},thinking(){emotion("thinking");setMode("thinking")},reply(text,spoken){emotion(reaction(text));setMode("idle");randomBlink();if(spoken||settings.speakReplies)say(text);},setMode,get mode(){return mode}};
}
