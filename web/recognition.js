/* Real microphone capture; no simulated matches. */
export function setupRecognition({cloud,read,write,stopVoice,renderResult}){
 const $=id=>document.getElementById(id),dialog=$("recognition"),canvas=$("recognitionWave"),ctx=canvas.getContext("2d");
 let session=null;
 function status(t){$("recognitionStatus").textContent=t;dialog.dataset.state=t.startsWith("Listening")?"listening":t.startsWith("Song identified")?"found":t.startsWith("Identifying")?"processing":"idle";}
 function cleanup(s){if(!s)return;clearTimeout(s.timer);cancelAnimationFrame(s.frame);if(s.recorder&&s.recorder.state!=="inactive"){s.recorder.onstop=null;try{s.recorder.stop()}catch{}}s.stream?.getTracks().forEach(t=>t.stop());s.context?.close().catch(()=>{});s.controller?.abort()}
 function cancel(){const s=session;session=null;cleanup(s);$("recognitionStart").disabled=false;$("recognitionProgress").value=0;$("recognitionElapsed").textContent="00:00";status("Recognition stopped. Microphone released.");ctx.clearRect(0,0,canvas.width,canvas.height)}
 function history(){const root=$("recognitionHistory");root.replaceChildren();for(const item of read("recognized",[])){const b=document.createElement("button");b.className="recognition-history-item";b.textContent=item.title+" — "+item.artist;b.onclick=()=>renderResult(item,$("recognitionResult"));root.append(b)}}
 function open(){stopVoice();if(!dialog.open)dialog.showModal();$("recognitionResult").replaceChildren();status(cloud.configured&&cloud.user()?"Ready. A 10-second clip will be sent to the recognition provider only when you start.":"Recognition needs an owner-configured AudD service and signed-in account. No microphone is active.");history()}
 async function start(){
  cancel();if(!cloud.configured||!cloud.user()){status("Recognition service or account is not configured. No microphone was activated.");return}
  if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder){status("Microphone recording is not available in this browser.");return}
  if(!confirm("Record up to 10 seconds of nearby audio and send it to AudD for song identification?"))return;
  stopVoice();const s={controller:new AbortController(),chunks:[]};session=s;$("recognitionStart").disabled=true;status("Requesting microphone permission…");
  try{
   const stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false},video:false});
   if(session!==s){stream.getTracks().forEach(t=>t.stop());return}s.stream=stream;
   const type=["audio/webm;codecs=opus","audio/mp4","audio/ogg;codecs=opus"].find(t=>MediaRecorder.isTypeSupported(t));
   const rec=new MediaRecorder(stream,type?{mimeType:type}:{});s.recorder=rec;
   const AudioCtx=window.AudioContext||window.webkitAudioContext;
   if(AudioCtx){s.context=new AudioCtx();await s.context.resume();if(session!==s){cleanup(s);return}const analyser=s.context.createAnalyser();analyser.fftSize=512;s.context.createMediaStreamSource(stream).connect(analyser);const data=new Uint8Array(analyser.fftSize);const draw=()=>{if(session!==s)return;analyser.getByteTimeDomainData(data);ctx.clearRect(0,0,canvas.width,canvas.height);ctx.beginPath();ctx.strokeStyle="#ff85b3";ctx.lineWidth=2;for(let i=0;i<data.length;i++){const x=i/(data.length-1)*canvas.width,y=data[i]/255*canvas.height;i?ctx.lineTo(x,y):ctx.moveTo(x,y)}ctx.stroke();$("recognitionProgress").value=Math.min(10,(performance.now()-s.started)/1000);$("recognitionElapsed").textContent="00:"+String(Math.floor($("recognitionProgress").value)).padStart(2,"0");s.frame=requestAnimationFrame(draw)};s.draw=draw}
   rec.ondataavailable=e=>{if(e.data.size)s.chunks.push(e.data)};
   rec.onerror=()=>{if(session===s){cancel();status("Audio recording failed.")}};
   rec.onstop=async()=>{if(session!==s)return;clearTimeout(s.timer);cancelAnimationFrame(s.frame);stream.getTracks().forEach(t=>t.stop());s.context?.close().catch(()=>{});s.stream=null;s.context=null;status("Identifying audio fingerprint…");$("recognitionProgress").value=10;try{const blob=new Blob(s.chunks,{type:rec.mimeType||"audio/webm"});s.chunks=[];const timeout=setTimeout(()=>s.controller.abort(),35000);let result;try{result=await cloud.identifyAudio(blob,s.controller.signal)}finally{clearTimeout(timeout)}if(session!==s)return;if(!result){status("No song matched this audio. Try again closer to the music.");return}const item={...result,at:Date.now()};write("recognized",[item,...read("recognized",[]).filter(x=>x.title!==item.title||x.artist!==item.artist)].slice(0,100));renderResult(item,$("recognitionResult"));history();status("Song identified by AudD. Found it!")}catch(e){if(session===s)status(e.message||"Recognition failed.")}finally{if(session===s){session=null;$("recognitionStart").disabled=false}}};
   s.started=performance.now();rec.start();s.draw?.();s.timer=setTimeout(()=>{if(session===s&&rec.state==="recording")rec.stop()},10000);status("Listening to nearby music…");
  }catch(e){if(session===s){cancel();status(e.name==="NotAllowedError"?"Microphone permission denied.":"Could not start recording: "+e.message)}}
 }
 $("recognitionStart").onclick=start;$("recognitionCancel").onclick=cancel;$("recognitionClose").onclick=()=>{cancel();dialog.close()};dialog.addEventListener("close",cancel);dialog.addEventListener("cancel",cancel);document.addEventListener("visibilitychange",()=>{if(document.hidden&&session)cancel()});return {open,cancel};
}
