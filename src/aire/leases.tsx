import {useState} from "react"
import {ChevronDown,Plus,Paperclip} from "lucide-react"
import {type Fields,type Lease,type Data,tenant,scoped,base,cents,money,expiration,rent,life,date,lookup} from "./model"
import {useSite,Field,Submit,Empty} from "./ui"
const statuses=["Pending","Active","Holdover","Expired","Terminated"]
export function resolveCompany(d:Data,name:string){
 const trimmed=name.trim()
 if(!trimmed||trimmed.toLowerCase()==="other")throw Error("Enter a company name.")
 const match=d.companies.find(c=>c.name.toLowerCase()===trimmed.toLowerCase())
 if(match)return match.id
 const norm=(v:string)=>v.toLowerCase().replace(/\b(inc|corp|llc|ltd)\b|[^a-z0-9]/g,"")
 const similar=d.companies.find(c=>norm(c.name)===norm(trimmed))
 if(similar)throw Error("Possible duplicate. Select "+similar.name+" or use a distinct name.")
 const co={...base(),name:trimmed,group:"Site directory"}
 d.companies.push(co);return co.id
}
export function CompanyPicker({value,set,required=false}:{value:string,set:(x:string)=>void,required?:boolean}){
 const {d}=useSite(),[add,toggle]=useState(false)
 const list=d.companies.filter(c=>c.name.toLowerCase().includes(value.toLowerCase()))
 return <div><label>{required?"Tenant name *":"Company"}<input required={required} placeholder={add?"New company name":"Search companies"} value={value} onChange={e=>set(e.target.value)}/></label>
 {!add&&<select aria-label="Select company" value={list.find(c=>c.name===value)?.name||""} onChange={e=>{if(e.target.value==="other"){toggle(true);set("")}else set(e.target.value)}}>
 <option value="">Choose a company</option>{Array.from(new Set(list.map(c=>c.group))).map(group=><optgroup key={group} label={group}>{list.filter(c=>c.group===group).map(c=><option key={c.id}>{c.name}</option>)}</optgroup>)}<option value="other">Other (Specify)</option></select>}
 <button type="button" onClick={()=>toggle(!add)}>{add?"Use directory":"Add New Company"}</button>{value&&!d.companies.some(c=>c.name.toLowerCase()===value.trim().toLowerCase())&&<small>Creates a new company when saved</small>}</div>
}
function LeaseForm({lease:l}:{lease?:Lease}){
 const {d,save,close}=useSite()
 const [name,setName]=useState(l?tenant(d,l.tenant):"")
 const [v,set]=useState<Fields>({...l?.terms,Infrastructure:l?.terms.Infrastructure||"Wireless",Status:l?.terms.Status||"Active",Billing:l?.terms.Billing||"Monthly",Rent:l?.rent!=null?String(l.rent/100):"",Amount:l?.dollar!=null?String(l.dollar/100):""})
 function f(name:string,type:string|string[]="text",required=false,label=name){return <Field name={name} v={v} set={set} required={required} label={label} type={typeof type==="string"?type:"text"} options={Array.isArray(type)?type:undefined}/>}
 const esc=v.Escalator,applies=esc&&esc!=="None"
 return <form onSubmit={e=>{e.preventDefault()
 save(l?"Lease updated":"Lease added",next=>{
 const co=resolveCompany(next,name)
 let t=next.tenants.find(x=>x.company===co)
 if(!t){t={...scoped(),company:co};next.tenants.push(t)}
 const terms={...v}
 delete terms.Rent;delete terms.Amount
 if(!applies){delete terms.Cadence;delete terms["Next escalation"]}
 if(terms.Cadence!=="Other")delete terms["Other cadence"]
 if(esc!=="CPI"){delete terms.Floor;delete terms.Cap}
 if(esc!=="Fixed Percentage")delete terms["Rate %"]
 if(esc!=="Other")delete terms["Other escalation"]
 if(terms.Floor&&terms.Cap&&+terms.Floor>+terms.Cap)throw Error("CPI floor must not exceed cap.")
 const dates=[v["Lease effective"],v["Rent commencement"],v["Current term expiration"]].filter(Boolean)
 if(dates.some((x,i)=>i&&x<dates[i-1]))throw Error("Check effective, commencement and expiration date order.")
 const count=v["Remaining options"],years=v["Renewal years"],kind=v["Renewal type"]
 if(count&&(!Number.isInteger(+count)||+count<0)||years&&(+years<=0||!Number.isInteger(+years*12))||kind==="None"&&(+count>0||years)||years&&count==="0"||+count*+years>500)throw Error("Check renewal options and length. Enter whole months in years, and no term for zero options.")
 const row={...scoped(l?.id),tenant:t.id,rent:cents(v.Rent),dollar:esc==="Fixed Dollar Amount"?cents(v.Amount):null,terms}
 if(l)Object.assign(lookup(next.leases,l.id),row);else next.leases.push(row)
 },close)
 }}>
 <CompanyPicker required value={name} set={setName}/>
 <div className="pair">{f("Tenant Site ID")}{f("Infrastructure",["Wireless","Solar","Battery Energy Storage","Fiber","EV Charging","Other"],true)}{f("Status",statuses,true)}{f("Rent","number",false,"Current rent (USD per period)")}{f("Billing",["Monthly","Quarterly","Semiannually","Annually"],!!v.Rent)}{f("Escalator",["","Fixed Percentage","Fixed Dollar Amount","CPI","Other","None"])}
 {esc==="Fixed Percentage"&&f("Rate %","number",true)}{esc==="Fixed Dollar Amount"&&f("Amount","number",true,"USD per period")}{esc==="CPI"&&<>{f("Floor","number",false,"CPI floor %")}{f("Cap","number",false,"CPI cap %")}</>}{esc==="Other"&&f("Other escalation","text",true)}
 {applies&&<>{f("Cadence",["","Annually","Every 2 Years","Every 3 Years","Every 5 Years","Upon Renewal","Other"],true)}{v.Cadence==="Other"&&f("Other cadence","text",true)}{f("Next escalation","date")}</>}
 {f("Lease effective","date")}{f("Rent commencement","date")}{f("Current term expiration","date")}{f("Remaining options","number")}{f("Renewal years","number")}{f("Renewal type",["","Automatic","Tenant Option","Mutual Agreement","None","Other"])}</div>{f("Notes","area")}<Submit>{l?"Save changes":"Save lease"}</Submit></form>
}
export function Leases(){
 const {d,reader,r,patch,show,preview}=useSite(),active=rent(d.leases),hold=rent(d.leases,"Holdover")
 const rows=d.leases.filter(l=>!r.status||r.status===l.terms.Status)
 return <section><header><h2>Tenant leases · {rows.length}</h2><select aria-label="Lease status" value={r.status||""} onChange={e=>patch({status:e.target.value})}><option value="">All statuses</option>{statuses.map(s=><option key={s}>{s}</option>)}</select>{!reader&&<button className="blue" onClick={()=>show("Add Tenant Lease",<LeaseForm/>)}><Plus/>Add Tenant Lease</button>}</header>
 <div className="pad row wrapA"><b>Site total · {active.total} / month</b>{!!active.missing&&<span className="late">Partial total · {active.missing} missing</span>}<span>Active base rent only</span> · Holdover {hold.total} {hold.missing>0&&" · "+hold.missing+" missing"}</div>
 <div className="scroll"><div className="leaseRow headA">{["Tenant","Monthly Rent","Escalator","Cadence","Current Term Expiration","Status"].map(x=><span key={x}>{x}</span>)}</div>
 {rows.map(l=>{
 const a=l.terms,end=a["Current term expiration"],potential=expiration(end,a["Remaining options"],a["Renewal years"],a["Renewal type"]),files=d.docs.filter(f=>!f.deleted&&f.tenants.includes(l.tenant))
 return <div key={l.id} id={"record-"+l.id}><button className="leaseRow" aria-expanded={r.id===l.id} onClick={()=>patch({id:r.id===l.id?"":l.id})}><div><b>{tenant(d,l.tenant)}</b><small>{a["Tenant Site ID"]}</small></div><span>{rent([l],a.Status).total}</span><span>{a["Rate %"]?a["Rate %"]+"%":l.dollar!=null?money(l.dollar):a.Escalator||"Unknown"}</span><span>{a.Cadence||"—"}</span><span>{date(end)}</span><span className={a.Status==="Active"?"pill ok":"pill"}>{a.Status}</span><ChevronDown/></button>
 {r.id===l.id&&<div className="pad stackA inset"><div className="row"><b>Payment terms · {money(l.rent)} {a.Billing}</b>{!reader&&<button onClick={()=>show("Edit lease",<LeaseForm lease={l}/>)}>Edit lease</button>}</div>
 <dl className="pair">{Object.entries({...a,"Remaining current term":life(end),"Potential expiration":date(potential)||"Unknown","Potential life if all options renew":life(potential)}).map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v||"Unknown"}</dd></div>)}</dl>
 <b>Linked documents · {files.length}</b>{files.map(f=><button key={f.id} onClick={()=>preview(f.id)}><Paperclip/>{f.name} · v{f.versions.length}</button>)}</div>}</div>
 })}</div>{!rows.length&&<Empty/>}</section>
}
