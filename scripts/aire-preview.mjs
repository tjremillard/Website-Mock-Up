// Explicitly scoped Vercel preview. No link to the marketing project or production target.
import {execFileSync} from "node:child_process"
import {readFileSync} from "node:fs"
const name="aire-asset-management-prototype"
const team=process.env.VERCEL_TEAM_ID
const token=process.env.VERCEL_TOKEN
if(!token)throw Error("VERCEL_TOKEN is not available in this session.")
async function api(path,body){
 const url=new URL(path,"https://api.vercel.com")
 if(team)url.searchParams.set("teamId",team)
 const res=await fetch(url,{redirect:"error",headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},body:body?JSON.stringify(body):undefined,method:body?"POST":"GET",signal:AbortSignal.timeout(45000)})
 const data=await res.json()
 if(res.status===404&&!body&&path==="/v9/projects/"+name)return null
 if(!res.ok)throw Error(res.status+" "+(data.error?.message??"Vercel request failed"))
 return data
}
const project=await api("/v9/projects/"+name)??await api("/v11/projects",{name,framework:"nextjs"})
if(project.name!==name||!project.id||team&&project.accountId!==team)throw Error("Project mismatch")
const paths=execFileSync("git",["ls-files","src/aire","src/app/sites/ma-1304","src/app/layout.tsx","src/app/globals.css","public/aire","package-lock.json","package.json","next.config.ts","tsconfig.json"],{encoding:"utf8"}).trim().split("\n")
const files=paths.map(file=>({file,data:readFileSync(file).toString("base64"),encoding:"base64"}))
files.push({file:"src/app/page.tsx",data:'export { default, metadata } from "./sites/ma-1304/page"',encoding:"utf-8"})
const result=await api("/v13/deployments",{name,project:project.id,files,target:null,projectSettings:{framework:"nextjs"}})
if(result.target==="production"||result.projectId!==project.id)throw Error("Unexpected project or target")
console.log("Preview build",result.id)
for(let i=0;i<90;i++){
 const status=await api("/v13/deployments/"+result.id)
 if(status.readyState==="READY"){console.log("https://"+status.url+"/sites/ma-1304");process.exit(0)}
 if(["ERROR","CANCELED"].includes(status.readyState))throw Error(status.errorMessage||status.readyState)
 await new Promise(resolve=>setTimeout(resolve,4000))
}
throw Error("Build still pending. Check the deployment in Vercel.")
