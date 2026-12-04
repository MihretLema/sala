"use client";
import { useState } from "react";
import { toast } from "sonner";
import { Badge,Button,Card,DataTable,Field,Modal,PageTitle,SearchBox,Tabs,feedback } from "@/components/shared/ui";
import { asText,Editor,type Column } from "@/components/shared/editor";
import { demoData } from "@/data/demo";
import { cents,dateTime,day,id,money } from "@/lib/format";
import { methods,type Business,type Data,type Employee,type Method,type MovementKind,type Role,type Sale } from "@/lib/model";
import { am,brand } from "@/locales/am";
import { authorize,moveStock,refundSale,requireThat,total } from "@/services/mock/operations";
import { useSala } from "@/stores/use-sala";
import { RangeFilter } from "@/features/reports";
import { periodRange,within,type Period,type Range } from "@/features/reports/metrics";
import { Receipt,ReceiptButton } from "@/features/payments";
import { OrderList } from "@/features/waiter";
import { addButton,editButton } from "./catalog";

type Props={data:Data;user:Employee};
const option=<T extends keyof typeof am>(value:T)=>({value,label:am[value]});
const methodField:Column={key:"method",label:am.method,type:"select",required:true,options:methods.map(option)};
export function Inventory({data,user}:Props){
  const [tab,setTab]=useState("stock"),[query,setQuery]=useState(""),[adjust,setAdjust]=useState(false);
  const save=useSala(s=>s.save);
  const kinds=["in","outflow","damaged","expired"] as const;
  const expired=(expiry:string)=>!!expiry&&expiry<day();
  const products=data.products.filter(p=>(p.name+p.barcode).includes(query.trim())&&(tab==="low"?p.stock>0&&p.stock<=p.minimum:tab==="out"?p.stock===0:tab==="expired"?expired(p.expiry):true));
  return <>
    <PageTitle title={am.inventory} description="ያለውን ክምችት ይመልከቱ እና ገቢና ወጪ ይመዝግቡ።" action={addButton("ክምችት መዝግብ",()=>setAdjust(true))}/>
    <Tabs items={[{id:"stock",label:"ያለ ክምችት"},{id:"low",label:am.low},{id:"out",label:am.out},{id:"expired",label:am.expired},{id:"damaged",label:am.damaged},{id:"history",label:"የክምችት ታሪክ"}]} value={tab} onChange={setTab}/>
    <Card><SearchBox value={query} onChange={setQuery}/>
      {tab==="history"||tab==="damaged"?<DataTable headers={[am.date,am.name,"የእንቅስቃሴ ዓይነት",am.quantity]} rows={[...data.movements].sort((a,b)=>Date.parse(b.date)-Date.parse(a.date)).filter(m=>(tab==="history"||m.kind==="damaged")&&products.some(p=>p.id===m.itemId)).map(m=>[dateTime(m.date),data.products.find(p=>p.id===m.itemId)?.name,am[m.kind],m.quantity])}/>:
        <DataTable headers={[am.name,am.inventory,am.unit,"ዝቅተኛ መጠን","የመጠቀሚያ ጊዜ",am.status]} rows={products.map(p=>[p.name,p.stock,am[p.unit],p.minimum,p.expiry||"—",<Badge key="status" status={expired(p.expiry)?"expired":p.stock===0?"out":p.stock<=p.minimum?"low":"available"}/>])}/>}
    </Card>
    {adjust&&<Editor title="የክምችት እንቅስቃሴ መዝግብ" close={()=>setAdjust(false)} initial={{kind:"in"}} fields={[
      {key:"item",label:"ምርት",type:"select",required:true,options:data.products.map(p=>({value:p.id,label:p.name+" · "+am[p.unit]}))},
      {key:"kind",label:"የእንቅስቃሴ ዓይነት",type:"select",required:true,options:kinds.map(option)},{key:"quantity",label:am.quantity,type:"number",required:true,step:"0.001"},
    ]} onSave={v=>save(d=>moveStock(d,user,asText(v,"item"),asText(v,"kind") as Exclude<MovementKind,"saleMovement">,Number(v.quantity)))}/>}
  </>;
}

export function Expenses({data,user}:Props){
  const [open,setOpen]=useState(false),[period,setPeriod]=useState<Period>("last30"),[custom,setCustom]=useState<Range>(()=>periodRange("last30")),[business,setBusiness]=useState("all");
  const save=useSala(s=>s.save);
  const range=period==="custom"?custom:periodRange(period);
  const expenses=data.expenses.filter(e=>within(e.date,range)&&(business==="all"||e.business===business)).sort((a,b)=>b.date.localeCompare(a.date));
  const businesses=["restaurant","market","shared"] as const;
  return <>
    <PageTitle title={am.expenses} description="የንግድ ወጪዎችን በምድብ መዝግበው ይከታተሉ።" action={addButton("ወጪ መዝግብ",()=>setOpen(true))}/>
    <Card><div className="toolbar"><RangeFilter period={period} setPeriod={setPeriod} range={custom} setRange={setCustom}/><Field label="የንግድ ክፍል"><select value={business} onChange={e=>setBusiness(e.target.value)}><option value="all">{am.all}</option>{businesses.map(b=><option value={b} key={b}>{am[b]}</option>)}</select></Field></div>
    <DataTable headers={[am.date,am.category,"መግለጫ","የንግድ ክፍል",am.method,am.amount]} rows={expenses.map(e=>[e.date,e.category,e.description,am[e.business],am[e.method],money(e.amount)])}/>
    <div className="total-row"><strong>{am.total}</strong><strong>{money(expenses.reduce((sum,e)=>sum+e.amount,0))}</strong></div></Card>
    {open&&<Editor title="ወጪ መዝግብ" close={()=>setOpen(false)} initial={{date:day(),business:"restaurant",method:"cash"}} fields={[
      {key:"category",label:am.category,required:true},{key:"description",label:"መግለጫ",required:true},{key:"amount",label:"መጠን (ብር)",type:"number",required:true,step:"0.01"},
      {key:"date",label:am.date,type:"date",required:true},{key:"business",label:"የንግድ ክፍል",type:"select",required:true,options:businesses.map(option)},methodField,
    ]} onSave={v=>save(d=>{
      authorize(d,user,"admin");
      const amount=cents(asText(v,"amount"));
      requireThat(Number.isSafeInteger(amount)&&amount>0);
      d.expenses.unshift({id:id(),category:asText(v,"category"),description:asText(v,"description"),date:asText(v,"date"),business:asText(v,"business") as Business,method:asText(v,"method") as Method,amount});
    })}/>}
  </>;
}
export function Employees({data,user}:Props){
  const [edit,setEdit]=useState<string|null>(null),[query,setQuery]=useState("");
  const save=useSala(s=>s.save);
  const record=data.employees.find(e=>e.id===edit);
  const roles=["admin","waiter","chef"] as const;
  return <>
    <PageTitle title={am.employees} description="የሠራተኞችን መረጃ፣ የሥራ ሚና እና እንቅስቃሴ ይመልከቱ።" action={addButton("ሠራተኛ አክል",()=>setEdit(""))}/>
    <Card><SearchBox value={query} onChange={setQuery}/>
      <DataTable headers={["ሙሉ ስም","የሙከራ ስልክ",am.username,"ሚና",am.status,"የምዝገባ ቀን","የሥራ እንቅስቃሴ",am.edit]} rows={data.employees.filter(e=>(e.name+" "+e.username).includes(query.trim())).map(e=>[e.name,e.phone||"—",e.username,am[e.role],<Badge key="status" status={e.active?"active":"inactive"}/>,e.date,e.role==="chef"?data.orders.flatMap(o=>o.items).filter(i=>i.preparedBy===e.id).length+" የተዘጋጁ ዕቃዎች":e.role==="waiter"?data.orders.filter(o=>o.waiterId===e.id&&o.status==="completed").length+" የተጠናቀቁ ትዕዛዞች":"—",editButton(()=>setEdit(e.id))])}/>
    </Card>
    {edit!==null&&<Editor title={edit?"ሠራተኛ አስተካክል":"ሠራተኛ አክል"} close={()=>setEdit(null)} initial={{name:record?.name||"",username:record?.username||"",phone:record?.phone||"",role:record?.role||"waiter",active:record?.active??true}} fields={[
      {key:"name",label:"የሙከራ ሙሉ ስም",required:true},{key:"username",label:am.username,required:true},{key:"phone",label:"የሙከራ ስልክ (አማራጭ)",type:"tel"},
      {key:"role",label:"ሚና",type:"select",required:true,options:roles.map(option)},{key:"active",label:am.active,type:"checkbox"},
    ]} onSave={v=>save(d=>{
      authorize(d,user,"admin");
      const username=asText(v,"username"), phone=asText(v,"phone"), active=Boolean(v.active), role=asText(v,"role") as Role;
      requireThat(!d.employees.some(e=>e.username.toLowerCase()===username.toLowerCase()&&e.id!==edit),"ይህ የተጠቃሚ ስም ጥቅም ላይ ነው።");
      requireThat(edit!==user.id||(role==="admin"&&active),"የገቡበትን መለያ ማቦዘን ወይም ሚናውን መቀየር አይቻልም።");
      requireThat(!phone||/^0{2,}[0-9 -]*$/.test(phone),"በ 00 የሚጀምር የሙከራ ስልክ ይጠቀሙ።");
      const employee={id:edit||id(),name:asText(v,"name"),username,phone,role,active,date:d.employees.find(e=>e.id===edit)?.date||day()};
      d.employees=edit?d.employees.map(e=>e.id===edit?employee:e):[...d.employees,employee];
    })}/>}
  </>;
}
export function Payments({data,user}:Props){
  const [tab,setTab]=useState("history"),[query,setQuery]=useState(""),[receipt,setReceipt]=useState<Sale|null>(null),[refund,setRefund]=useState<Sale|null>(null),[busy,setBusy]=useState(false);
  const save=useSala(s=>s.save);
  return <>
    <PageTitle title={am.payments} description="የተመዘገቡ ክፍያዎችን እና የሚጠበቁ ሂሳቦችን ይከታተሉ።"/>
    <Tabs value={tab} onChange={setTab} items={[{id:"history",label:"የክፍያ ታሪክ"},{id:"due",label:"የምግብ ቤት ሂሳቦች"}]}/>
    {tab==="due"?<OrderList data={data} user={user} section="payment"/>:<Card><SearchBox value={query} onChange={setQuery} placeholder="በግብይት ቁጥር ይፈልጉ"/>
      <DataTable headers={["ግብይት","የንግድ ክፍል",am.date,am.method,am.total,am.status,am.details]} rows={[...data.sales].sort((a,b)=>Date.parse(b.date)-Date.parse(a.date)).filter(s=>String(s.number).includes(query.trim())).map(s=>["#"+s.number,am[s.business],dateTime(s.date),s.payments.map(p=>am[p.method]).join("፣ "),money(total(s.lines)),<Badge key="status" status={s.refunded?"cancelled":"paid"}/>,<div key="actions" className="row-actions"><ReceiptButton onClick={()=>setReceipt(s)}/>{!s.refunded&&<Button variant="ghost" onClick={()=>setRefund(s)}>ተመላሽ</Button>}</div>])}/>
    </Card>}
    {receipt&&<Receipt sale={receipt} close={()=>setReceipt(null)}/>}
    {refund&&<Modal title="የገንዘብ ተመላሽ መዝግብ" close={()=>setRefund(null)}>
      <p>ግብይት #{refund.number} · {money(total(refund.lines))}</p><p>ገንዘቡን መመለስዎን ያረጋግጡ።</p>
      <Button variant="destructive" disabled={busy} onClick={async()=>{setBusy(true);try{await save(d=>refundSale(d,user,refund.id));toast.success(am.saved);setRefund(null);}catch(error){feedback(error);}finally{setBusy(false);}}}>ተመላሽ አረጋግጥ</Button>
    </Modal>}
  </>;
}
export function Settings({user}:Props){
  const [sound,setSound]=useState(()=>typeof window!=="undefined"&&localStorage.getItem("sala-notification-sound")==="on"),[reset,setReset]=useState(false),[busy,setBusy]=useState(false);
  const {save,setEmployee}=useSala();
  return <>
    <PageTitle title={am.settings}/>
    <div className="stack">
      <Card title={brand.businessAm}><p>{brand.applicationAm}</p><p className="muted">የሰዓት ክልል · አዲስ አበባ</p><p className="muted">የገንዘብ ምንዛሬ · ብር</p></Card>
      <Card title={am.notifications}><Field label="የማሳወቂያ ድምጽ"><input type="checkbox" checked={sound} onChange={e=>{setSound(e.target.checked);localStorage.setItem("sala-notification-sound",e.target.checked?"on":"off");if(e.target.checked){try{const context=new AudioContext();const tone=context.createOscillator(),gain=context.createGain();gain.gain.value=.04;tone.connect(gain);gain.connect(context.destination);tone.onended=()=>void context.close();tone.start();tone.stop(context.currentTime+.12);}catch{/* Optional audio. */}}}}/></Field></Card>
      <Card title="የሙከራ መረጃ"><Button variant="outline" onClick={()=>setReset(true)}>የሙከራ መረጃ ወደ ነበረበት መልስ</Button></Card>
    </div>
    {reset&&<Modal title="የሙከራ መረጃ መመለስ" close={()=>setReset(false)}><p>በዚህ አሳሽ የተመዘገቡ ለውጦች ይጠፋሉ።</p>
      <Button variant="destructive" disabled={busy} onClick={async()=>{setBusy(true);try{await save(d=>{authorize(d,user,"admin");Object.assign(d,demoData());});if(user.id!=="admin")setEmployee(null);setReset(false);toast.success(am.saved);}catch(error){feedback(error);}finally{setBusy(false);}}}>መመለስ አረጋግጥ</Button>
    </Modal>}
  </>;
}
