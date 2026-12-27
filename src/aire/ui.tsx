import {createContext,useContext,useEffect,useRef,useState,type ReactNode} from "react"
import {X,Search,Inbox} from "lucide-react"
import {type Data,type Fields,tenant} from "./model"
import type {Files} from "./store"
export type Route=Record<string,string>
export type Content=ReactNode
export type Modal={title:string,body:Content,wide?:boolean}
export const Context=createContext<{
 d:Data,r:Route,reader:boolean,busy:boolean,err:string,
 go:(params:Route,replace?:boolean)=>void,patch:(params:Route,replace?:boolean)=>void,
 show:(title:string,body:Content,wide?:boolean)=>void,close:()=>void,fail:(message:string)=>void,
 save:(action:string,change:(data:Data,files:Files)=>void,done?:()=>void,view?:Route)=>Promise<boolean>,
 log:(task?:string,tenant?:string)=>void,preview:(doc:string,ver?:string)=>void
}>(null!)
export const useSite=()=>useContext(Context)
export function Dialog({modal}:{modal:Modal}){
 const {close,err,busy}=useSite(),ref=useRef<HTMLDialogElement>(null),dirty=useRef(false)
 function cancel(){if(!busy&&(!dirty.current||confirm("Discard unsaved changes?")))close()}
 useEffect(()=>{const el=ref.current!;el.showModal();return ()=>el.close()},[])
 return <dialog ref={ref} className={modal.wide?"wide":""} aria-label={modal.title} onInput={()=>dirty.current=true} onCancel={e=>{e.preventDefault();cancel()}}><header><h2>{modal.title}</h2><button aria-label="Cancel" onClick={cancel}><X/></button></header><div className="pad">{modal.body}</div>{err&&<div className="error" role="alert">{err}</div>}</dialog>
}
export function Field({name,v,set,options,type="text",required=false,label=name}:{name:string,v:Fields,set:(v:Fields)=>void,options?:string[],type?:string,required?:boolean,label?:string}){
 const props={value:v[name]??"",required,onChange:(e:{target:{value:string}})=>set({...v,[name]:e.target.value})}
 return <label>{label}{required?" *":""}{options?<select {...props}>{options.map(o=><option key={o} value={o}>{o||"Select…"}</option>)}</select>:type==="area"?<textarea {...props}/>:<input {...props} type={type} step={type==="number"?"any":undefined}/>}</label>
}
export function TenantSelect({value,onChange,all=false,disabled=false}:{value:string,onChange:(v:string)=>void,all?:boolean,disabled?:boolean}){
 const {d}=useSite()
 return <select aria-label="Tenant" disabled={disabled} value={value} onChange={e=>onChange(e.target.value)}>{all&&<option value="">All tenants</option>}<option value={all?"site":""}>Site-Wide</option>{d.tenants.map(t=><option key={t.id} value={t.id}>{tenant(d,t.id)}</option>)}</select>
}
export function Filter({placeholder="Search"}:{placeholder?:string}){
 const {r,patch}=useSite()
 return <div className="searchBox"><Search/><input aria-label={placeholder} placeholder={placeholder} type="search" value={r.q||""} onChange={e=>patch({q:e.target.value},true)}/></div>
}
export function Clear(){const {r,go}=useSite();return <button onClick={()=>go({tab:r.tab,view:r.view||""})}>Clear filters</button>}
export function Empty({children="No matching records"}:{children?:Content}){return <div className="empty"><Inbox/>{children} <Clear/></div>}
export function Submit({children="Save changes"}:{children?:Content}){const {busy}=useSite();return <button type="submit" className="blue" disabled={busy}>{busy?"Saving…":children}</button>}
export function EditFields({fields,group}:{fields:Fields,group:"sites"|"structures"}){
 const {save,close,fail}=useSite(),[v,set]=useState(fields)
 return <form onSubmit={e=>{e.preventDefault()
 const clean=Object.fromEntries(Object.entries(v).map(([k,x])=>[k,x.trim()]))
 if(group==="sites"&&(!clean["Site number"]||!clean["Site name"]))return fail("Site name and number are required.")
 if(Math.abs(+v.Latitude)>90||Math.abs(+v.Longitude)>180)return fail("Latitude must be within ±90 and longitude within ±180.")
 if((v.Stories&&(!Number.isInteger(+v.Stories)||+v.Stories<0))||(v["Height (AGL, ft)"]&&+v["Height (AGL, ft)"]<=0))return fail("Use a positive height and a whole, nonnegative story count.")
 save("Information updated",d=>{for(const row of group==="sites"?[d.sites[0],d.properties[0]]:[d.structures[0]])for(const k in row.fields)row.fields[k]=clean[k]},close)
 }}><div className="pair">{Object.keys(v).map(k=><Field key={k} name={k} v={v} set={set} type={/Latitude|Longitude|ft\)|Stories/.test(k)?"number":"text"} required={["Site name","Site number"].includes(k)}/>)}</div><Submit/></form>
}
