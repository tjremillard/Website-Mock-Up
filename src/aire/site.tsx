"use client"
import {Contacts} from "./contacts"
import {Leases} from "./leases"
import {useEffect,useState,useRef,type ReactNode} from "react"
import {Layers,LayoutDashboard,Users,FolderOpen,Activity,ContactRound,ChevronDown,Plus,MapPin,History,RotateCcw,Download,Building2,DollarSign,Ticket,BriefcaseBusiness,ChevronRight,Pencil,Phone,Eye,Ellipsis,RadioTower,CheckCircle2} from "lucide-react"
import {load,authorize,audit,persist,type Files,fileData} from "./store"
import {type Data,type Task,day,offset,date,open,rent,overdue,users,lookup,latest,full,stamp,timeline,tenant} from "./model"
import {Context,useSite,type Modal,Dialog,type Route,EditFields} from "./ui"
function route(){return {tab:"Overview",...Object.fromEntries(new URLSearchParams(location.hash.slice(1)))}}
export default function Site(){
 const [data,setData]=useState<Data>(),[r,setRoute]=useState<Route>({}),[modals,set]=useState<Modal[]>([]),[err,fail]=useState(""),[toast,note]=useState<{message:string,view?:Route}>(),[reader,role]=useState(false),[busy,working]=useState(false)
 const lock=useRef(false)
 useEffect(()=>{
 let live=true
 const change=()=>{setRoute(route());role(new URLSearchParams(location.search).get("role")==="reader")}
 change();addEventListener("hashchange",change)
 load().then(v=>{if(live)setData(v)}).catch(e=>fail(String(e)))
 return ()=>{live=false;removeEventListener("hashchange",change)}
 },[])
 useEffect(()=>{if(!toast)return;const id=setTimeout(()=>note(undefined),5000);return()=>clearTimeout(id)},[toast])
 useEffect(()=>{if(data&&r.id)document.getElementById("record-"+r.id)?.scrollIntoView({block:"nearest"})},[r.id,!!data])
 if(!data)return <div className="aire empty">{err?<>{err}<button onClick={()=>location.reload()}>Retry</button></>:"Opening AIRe…"}</div>
 const d=data,s=d.sites[0].fields,p=d.properties[0].fields
 function go(params:Route,replace=false){
 const next={tab:"Overview",...params}
 const url="#"+new URLSearchParams(Object.entries(next).filter(([,v])=>!!v))
 if(replace)history.replaceState(null,"",url);else history.pushState(null,"",url)
 if(next.tab!==r.tab)window.scrollTo({top:0,behavior:"instant"})
 setRoute(next);fail("")
 }
 function patch(params:Route,replace=false){go({...r,...params},replace)}
 function show(title:string,body:ReactNode,wide=false){fail("");set(m=>[...m,{title,body,wide}])}
 function close(){fail("");set(m=>m.slice(0,-1))}
 async function save(action:string,change:(next:Data,files:Files)=>void,done?:()=>void,view?:Route){
 if(lock.current)return false
 lock.current=true;working(true);fail("")
 try{
 authorize(d,reader)
 const next=structuredClone(d),files=new Map<string,Blob>()
 change(next,files);audit(d,next,action)
 if(next.changes.length!==d.changes.length){await persist(next,files,reader);setData(next);note({message:action,view})}
 done?.();return true
 }catch(e){fail(e instanceof Error?e.message:"Unable to save. Retry.");return false}
 finally{lock.current=false;working(false)}
 }
 function log(task="",tenant=""){go({tab:"Activity",id:task,tenantDraft:tenant})}
 function preview(id:string){const doc=lookup(d.docs,id);show(doc.name,<Photo id={id}/>,true)}
 const tabs=[LayoutDashboard,Users,FolderOpen,Activity,ContactRound]
 const menu=(fn:()=>void)=>()=>{document.querySelector(".aire details")?.removeAttribute("open");fn()}
 return <Context.Provider value={{d,r,go,patch,reader,show,close,save,busy,err,fail,log,preview}}><main className="aire" onKeyDown={e=>{if(e.key==="Escape")document.querySelector(".aire details")?.removeAttribute("open")}}>
 <div className="top"><div className="wrap row"><div className="brandA"><Layers/>AIRe</div><b className="product">Asset Management</b><span className="demo">Demo • Saved in this browser</span><span className="grow"/><span className="org">{d.organization.name}</span><b className="avatar">JH</b><b>{users.james}</b></div></div>
 <div className="band"><div className="wrap">
 <div className="row identity"><div className="grow"><h1>{s["Site name"]} <span>{s["Site number"]}</span></h1><div className="row sub"><MapPin/>{p["Street address"]}, {p.City}, {p.State} {p.ZIP}</div></div>
 {reader?<b>Read-only</b>:<button className="blue" onClick={()=>log(r.tab==="Activity"&&d.tasks.some(t=>t.id===r.id&&!t.closed)?r.id:"",r.tab==="Tenants"?d.leases.find(l=>l.id===r.id)?.tenant:"")}><Plus/>Log Activity</button>}
 <details onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))e.currentTarget.open=false}}><summary aria-label="Site menu"><Ellipsis/></summary><div className="popover">
 <button onClick={menu(()=>show("Change History",<Changes/>))}><History/>Change History</button>
 <a href="/aire/revision.pdf" download="Verizon-C-Band-v2.pdf"><Download/>Sample revision v2</a>
 <a href={reader?"?role=manager":"?role=reader"}><Eye/>{reader?"Manager mode":"Read-only mode"}</a>
 {!reader&&<button onClick={menu(async()=>{if(confirm("Reset demo? All local AIRe changes and uploads in this browser will be removed."))try{await load(true);location.replace(location.pathname);location.reload()}catch(e){fail(String(e))}})}><RotateCcw/>Reset demo</button>}
 </div></details></div>
 <nav>{["Overview","Tenants","Documents","Activity","Contacts"].map((tab,i)=>{const Icon=tabs[i];return <button aria-current={r.tab===tab?"page":undefined} key={tab} onClick={()=>go({tab})}><Icon/>{tab}</button>})}</nav>
 </div></div>
 <div className="wrap bodyA">{err&&!modals.length&&<div role="alert" className="error">{err}</div>}
 {r.tab==="Overview"?<Overview/>:r.tab==="Tenants"?<Leases/>:r.tab==="Contacts"?<Contacts/>:<Initial/>}</div>
 {modals.map((modal,i)=><Dialog key={i} modal={modal}/>)}{toast&&<div role="status" className="toast"><CheckCircle2/>{toast.message}{toast.view&&<button onClick={()=>{go(toast.view!);note(undefined)}}>View activity</button>}</div>}
 </main></Context.Provider>
}
function Initial(){
 const {d,r}=useSite()
 return <section><header><h2>{r.tab}</h2></header>{(r.tab==="Tenants"?d.leases.map(l=>tenant(d,l.tenant)+" · "+rent([l]).total):r.tab==="Documents"?d.docs.map(f=>f.name):r.tab==="Contacts"?d.people.map(full):r.view?d.tasks.filter(t=>t.type===r.view).map(t=>t.subject+" · "+t.next+" · "+timeline(d,t.id).length+" activities"):d.entries.map(e=>e.subject)).map((x,i)=><div key={i} className="line">{x}</div>)}</section>
}
function Changes(){
 const {d}=useSite()
 return d.changes.map(c=><article key={c.id}><small>{stamp(c.time)} · {users[c.actor]}</small><b>{c.record} · {c.action}</b>{c.fields.map(([key,a,b])=><div key={key}>{key} · {a||"—"} → {b||"—"}</div>)}</article>)
}
export function Photo({id}:{id:string}){
 const {d}=useSite(),[url,set]=useState("")
 useEffect(()=>{let live=true,src="";fileData(d,latest(lookup(d.docs,id)).id).then(b=>{if(live){src=URL.createObjectURL(b);set(src)}}).catch(()=>set(""))
 return()=>{live=false;if(src)URL.revokeObjectURL(src)}},[d,id])
 return url?<div className="photo" role="img" aria-label={lookup(d.docs,id).name} style={{backgroundImage:"url("+url+")"}}/>:null
}
export function Due({task:t}:{task:Task}){
 return <span className={overdue(t)?"late":t.due===day()?"today":"sub"}>{overdue(t)?"Overdue · "+date(t.due):t.due===day()?"Due today":t.due===offset(1)?"Tomorrow":t.due?date(t.due):"No due date"}</span>
}
function Overview(){
 const {d,reader,go,show,preview}=useSite(),s=d.sites[0],rentA=rent(d.leases),tickets=open(d,"Ticket"),projects=open(d,"Project"),access=d.links.find(l=>l.roles.includes("Site Access")),p=access&&lookup(d.people,access.person)
 const stats=[["Monthly base rent",rentA.total],["Active leases",rentA.count],["Open tickets",tickets.length],["Open projects",projects.length]]
 return <>
 <section className="metrics">{stats.map(([label,value],i)=>{const Icon=[DollarSign,Building2,Ticket,BriefcaseBusiness][i],n=[[],[],tickets,projects][i].filter(overdue).length;return <button key={label} onClick={()=>i<2?go({tab:"Tenants",status:"Active"}):go({tab:"Activity",view:i===2?"Ticket":"Project"})}><i><Icon/></i><div>{label}<strong>{value} {!!n&&<em>{n} overdue</em>}{!i&&!!rentA.missing&&<em>Partial total · {rentA.missing} missing</em>}</strong></div></button>})}</section>
 <div className="overview"><section><header><h2>Needs attention</h2><button onClick={()=>go({tab:"Activity",view:"Ticket"})}>View tickets <ChevronRight/></button></header>
 {open(d).slice(0,3).map(t=><button key={t.id} className="obligation" onClick={()=>go({tab:"Activity",view:t.type,id:t.id})}><Ticket/><div className="grow"><b>{t.subject}</b><small>{t.next}</small></div><span className="assignee">{users[t.assignee]}</span><Due task={t}/><ChevronRight/></button>)}{!open(d).length&&<div className="empty">No open obligations</div>}</section>
 <section className="access">{s.primary&&<button className="image" aria-label="Preview site photo" onClick={()=>preview(s.primary)}><Photo id={s.primary}/></button>}<div className="row pad"><div className="grow"><small>Site Access</small><button onClick={()=>go({tab:"Contacts",id:p?.id||""})}>{p?full(p):"Site Contacts"}<ChevronRight/></button></div>{p?.phone&&<a href={"tel:"+p.phone}><Phone/>{p.phone}</a>}</div></section></div>
 <div className="pair">{(["sites","structures"] as const).map((g,i)=>{const fields=i?d.structures[0].fields:{...s.fields,...d.properties[0].fields},title=i?"Structure Information":"Site Information";return <section key={g}><header><h2>{i?<RadioTower/>:<Building2/>}{title}</h2>{!reader&&<button onClick={()=>show("Edit "+title,<EditFields fields={fields} group={g}/>)}><Pencil/>Edit</button>}</header><dl className="pair pad">{Object.entries(fields).map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v||"—"}</dd></div>)}</dl></section>})}</div>
 </>
}
