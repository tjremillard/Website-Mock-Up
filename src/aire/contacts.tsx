import {useState} from "react"
import {Plus} from "lucide-react"
import {type Person,type Fields,company,full,lookup,tenant,scoped,base,stamp,vendors} from "./model"
import {CompanyPicker,resolveCompany} from "./leases"
import {Clear,Empty,Field,Filter,Submit,useSite} from "./ui"
export function Details({id,co}:{id?:string,co?:string}){
 const {d}=useSite()
 if(co)return <><h3>{company(d,co)}</h3><small>Organization directory · {d.organization.name}</small>{d.people.filter(p=>p.company===co).map(p=><article key={p.id}><Details id={p.id}/></article>)}</>
 const p=lookup(d.people,id!),link=d.links.find(l=>l.person===id)
 return <div className="stackA"><b>{full(p)}</b><span>{[p.title,company(d,p.company)].filter(Boolean).join(" · ")}</span><Reach p={p}/>{link&&<span>{link.roles.join(", ")} · {link.notes}</span>}</div>
}
function Reach({p}:{p:Person}){
 return <div>{p.phone&&<div><a href={"tel:"+p.phone}>{p.phone}</a></div>}{p.email&&<a href={"mailto:"+p.email}>{p.email}</a>}</div>
}
export function ContactForm({id,onAdd}:{id?:string,onAdd?:(id:string)=>void}){
 const {d,close,save}=useSite(),p=d.people.find(v=>v.id===id),link=d.links.find(l=>l.person===id)
 const [v,set]=useState<Fields>({"First name":p?.first||"","Last name":p?.last||"","Job title":p?.title||"",Email:p?.email||"",Phone:p?.phone||"",Notes:link?.notes||"",Roles:link?.roles.join(", ")||""})
 const [name,setName]=useState(company(d,p?.company||""))
 return <form onSubmit={e=>{e.preventDefault()
 const pid=p?.id||base().id
 save(onAdd?"Contact created":link?"Contact updated":"Site contact added",next=>{
 const first=v["First name"].trim(),email=v.Email.trim(),phone=v.Phone.trim(),roles=Array.from(new Set(v.Roles.split(",").map(x=>x.trim()).filter(Boolean)))
 if(!first||(!phone&&!email)||phone&&(!/^[+()0-9 .-]+$/.test(phone)||!/^[0-9]{7,15}$/.test(phone.replace(/\D/g,"")))||email&&!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))throw Error("Enter a first name and a valid phone or email.")
 if(!onAdd&&!roles.length)throw Error("Assign a site role.")
 if(email&&next.people.some(x=>x.email.toLowerCase()===email.toLowerCase()&&x.id!==pid))throw Error("Email is already in the directory. Select the existing contact.")
 const row={...base(pid),first,last:v["Last name"].trim(),email,phone,title:v["Job title"],company:name.trim()?resolveCompany(next,name):""}
 if(p)Object.assign(lookup(next.people,pid),row);else next.people.push(row)
 if(!onAdd){
 const rel={...scoped(link?.id),person:pid,notes:v.Notes,roles}
 if(link)Object.assign(lookup(next.links,link.id),rel);else next.links.push(rel)
 }
 },()=>{onAdd?.(pid);close()})
 }}>
 {p&&<small>Directory changes affect all linked WRA sites. Roles and notes apply here only.</small>}
 <div className="pair">{["First name","Last name","Job title","Phone","Email"].map(k=><Field key={k} v={v} set={set} name={k} required={k==="First name"} type={k==="Email"?"email":"text"}/>)}</div>
 <CompanyPicker value={name} set={setName}/>{!onAdd&&<>
 <Field v={v} set={set} name="Roles" label="Site roles (comma-separated)" required/>
 <div className="row wrapA">{["Landlord","Property Manager","Site Access","Emergency Contact"].map(role=><button key={role} type="button" onClick={()=>set({...v,Roles:[v.Roles,role].filter(Boolean).join(", ")})}>+ {role}</button>)}</div>
 <Field name="Notes" v={v} set={set} type="area"/></>}<Submit>{p?"Save changes":"Save contact"}</Submit></form>
}
export function Contacts(){
 const {d,r,go,patch,show,reader,save}=useSite()
 const history=r.view==="vendors",matches=(text:string)=>text.toLowerCase().includes((r.q||"").toLowerCase())
 const links=d.links.filter(l=>{const p=lookup(d.people,l.person);return matches([full(p),p.email,p.phone,p.title,company(d,p.company),...l.roles,l.notes].join(" "))})
 const groups=vendors(d,!!r.work).filter(g=>matches([company(d,g.company),tenant(d,g.tenant),g.contact?full(lookup(d.people,g.contact)):"",g.kind].join(" ")))
 const directory=d.people.filter(p=>!d.links.some(l=>l.person===p.id)&&matches(full(p)+" "+company(d,p.company)+" "+p.email))
 const edit=(id?:string)=>show(id?"Edit site contact":"Add site contact",<ContactForm id={id}/>)
 return <section><header><div className="seg">{["Site Contacts","Vendor History"].map((x,i)=><button key={x} aria-pressed={history===!!i} onClick={()=>go({tab:"Contacts",view:i?"vendors":""})}>{x}</button>)}</div>{!reader&&!history&&<button className="blue" onClick={()=>edit()}><Plus/>Add Contact</button>}</header>
 <div className="pad row wrapA"><Filter placeholder="Search contacts and companies"/>{history&&<label className="checkA"><input type="checkbox" checked={!!r.work} onChange={()=>patch({work:r.work?"":"yes"})}/>Work Performed only</label>}<Clear/></div>
 <div className="scroll"><table><thead><tr>{(history?["Contact / title","Vendor","Tenant","Latest activity","Involvement","Activities",""]:["Role","Name","Company","Job title","Phone / email",""]).map(k=><th key={k}>{k}</th>)}</tr></thead>
 <tbody>{history?groups.map((g,i)=>{
 const p=g.contact?lookup(d.people,g.contact):undefined
 return <tr key={i}><td>{p?<><button onClick={()=>show("Contact details",<Details id={p.id}/>)}>{full(p)}</button><small>{p.title}</small></>:"Company only"}</td><td><button onClick={()=>show("Company",<Details co={g.company}/>)}>{company(d,g.company)}</button></td><td>{tenant(d,g.tenant)}</td><td>{g.items[0].type}<small>{stamp(g.items[0].occurred)}</small></td><td>{g.kind}</td><td><button onClick={()=>go({tab:"Activity",sources:g.items.map(e=>e.id).join(",")})}>{g.items.length}</button></td><td>{p&&!reader&&!d.links.some(l=>l.person===p.id)&&<button onClick={()=>edit(p.id)}>Add to Site Contacts</button>}</td></tr>
 }):links.map(l=>{const p=lookup(d.people,l.person)
 return <tr key={l.id} id={"record-"+p.id} className={r.id===p.id?"inset":""}><td>{l.roles.join(", ")}<small>{l.notes}</small></td><td><button onClick={()=>show("Contact details",<Details id={p.id}/>)}>{full(p)}</button></td><td>{company(d,p.company)}</td><td>{p.title}</td><td><Reach p={p}/></td><td>{!reader&&<div className="stackA"><button onClick={()=>edit(p.id)}>Edit</button><button className="danger" onClick={()=>{if(confirm("Remove from this site? Directory and activity history will remain."))save("Site contact removed",next=>{next.links=next.links.filter(x=>x.id!==l.id)})}}>Remove</button></div>}</td></tr>
 })}</tbody></table></div>
 {!(history?groups:links).length&&<Empty/>}
 {!history&&!reader&&!!directory.length&&<div className="pad stackA"><b>Other directory contacts</b>{directory.map(p=><div className="row" key={p.id}>{full(p)} · {company(d,p.company)} <button onClick={()=>edit(p.id)}>Add to Site Contacts</button></div>)}</div>}
 </section>
}
