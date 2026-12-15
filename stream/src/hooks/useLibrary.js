import {useEffect,useState} from 'react'
const storageKey='mahawi.stream.v1'
export const has=(list,t)=>list.some(x=>x.id===t?.id)
export function metadata({preview,...rest}) {return rest}
function load(){
  const parsed=JSON.parse(localStorage.getItem(storageKey)||'{"likes":[],"lists":[]}')
  if(!Array.isArray(parsed.likes)|| !Array.isArray(parsed.lists)||parsed.lists.some(l=>!Array.isArray(l.tracks))) throw Error()
  return parsed
}
export function useLibrary(){
  const [store,set]=useState(()=>{try{return load()}catch{return {likes:[],lists:[],failed:true}}})
  const [warning,warn]=useState(false)
  useEffect(()=>{
    try {
      if (store.failed) throw Error()
      localStorage.setItem(storageKey,JSON.stringify(store))
      warn(false)
    }catch{warn(true)}
  },[store])
  function change(id,fn){
    set(s=>({...s,lists:s.lists.map(p=>p.id===id?fn(p):p)}))
  }
  function create(name,track){
    const id=crypto.randomUUID()
    set(s=>({...s,lists:[{id,name,tracks:track?[metadata(track)]:[]},...s.lists]}))
    return id
  }
  return {...store,warning,create,
    like:t=>set(s=>({...s,likes:has(s.likes,t)?s.likes.filter(x=>x.id!==t.id):[metadata(t),...s.likes]})),
    rename:(id,name)=>change(id,p=>({...p,name})),
    remove:id=>set(s=>({...s,lists:s.lists.filter(p=>p.id!==id)})),
    add:(id,t)=>change(id,p=>has(p.tracks,t)?p:{...p,tracks:[...p.tracks,metadata(t)]}),
    drop:(id,t)=>change(id,p=>({...p,tracks:p.tracks.filter(x=>x.id!==t.id)}))
  }
}
