import React from 'react'
import {Play,Pause,SkipBack,SkipForward,Shuffle,Repeat,Repeat1,Volume2,VolumeX,ListMusic,X,LoaderCircle,SquarePlay,Music2} from 'lucide-react'
import {Art,Badge,Icon,Like,useMusic} from './Music'
import {clock} from '../hooks/queue'

export function Player(){
  const {p,open}=useMusic(),t=p.song, duration=Number.isFinite(p.duration)?p.duration:0
  return <>
    <div className="videoDock" hidden={!p.video}>
      <div className="flex items-center justify-between gap-2"><span className="truncate">{p.video?.title}</span>
        <Icon label="Close YouTube" onClick={p.closeVideo}><X/></Icon></div>
      <div id="yt-host"/>
    </div>
    <div className={'player '+(!t?'idle':'')} aria-label="Playback">
      {p.error && <p className="playerError" role="alert">{p.error} <button onClick={p.closeVideo}>Dismiss</button></p>}
      <div className="identity">
        {t?<><Art item={t}/><div className="meta"><strong>{t.title}</strong><small>{t.by}</small></div>{t.source!=='yt'&&<Like track={t}/>}</>:
          <><span className="idleArt"><Music2/></span><div className="meta"><strong>Nothing playing</strong><small>Pick a track to start</small></div></>}
      </div>
      <div className="transport">
        <div className="buttons">
          <Icon label="Shuffle" aria-pressed={p.shuffle} active={p.shuffle} onClick={p.flipShuffle}><Shuffle/></Icon>
          <Icon label="Previous" disabled={!t} onClick={()=>p.move(-1)}><SkipBack fill="currentColor"/></Icon>
          <button className="play" aria-label={p.playing?'Pause':'Play'} disabled={!t || p.busy} onClick={p.toggle}>
            {p.busy?<LoaderCircle className="animate-spin"/>:p.playing?<Pause fill="currentColor"/>:<Play fill="currentColor"/>}
          </button>
          <Icon label="Next" disabled={!t} onClick={()=>p.move(1)}><SkipForward fill="currentColor"/></Icon>
          <Icon label={'Repeat '+p.repeat} active={p.repeat!=='off'} onClick={p.cycle}>{p.repeat==='one'?<Repeat1/>:<Repeat/>}</Icon>
        </div>
        <div className="seek"><span>{clock(p.time)}</span>
          <input aria-label="Seek" type="range" min="0" max={duration||1} step=".1" disabled={!duration}
            value={Math.min(p.time,duration)} onChange={e=>p.seek(+e.target.value)}/>
          <span>{clock(duration)}</span></div>
      </div>
      <div className="playerTools">
        {t?.source==='dz' ? <button className="full" disabled={p.busy} onClick={()=>p.start(p.queue,p.index,!p.full)}>
          {p.full?<Music2/>:<SquarePlay/>}{p.full?'Preview':'Play full song'}</button>:t&&<Badge track={t}/>}
        <Icon label="Queue" onClick={()=>open({type:'queue'})}><ListMusic/></Icon>
        <Icon label={p.volume?'Mute':'Unmute'} onClick={()=>p.loud(p.volume?0:.75)}>{p.volume?<Volume2/>:<VolumeX/>}</Icon>
        <input className="volume" aria-label="Volume" type="range" min="0" max="1" step=".01" value={p.volume} onChange={e=>p.loud(+e.target.value)}/>
      </div>
    </div>
  </>
}
