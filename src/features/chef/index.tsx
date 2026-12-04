"use client";
import { useEffect,useState } from "react";
import { Check, ChefHat, Clock3 } from "lucide-react";
import { Badge,Button,Card,Empty,PageTitle,feedback } from "@/components/shared/ui";
import { time } from "@/lib/format";
import type { OrderItem } from "@/lib/model";
import { am } from "@/locales/am";
import { activeOrder,updateKitchen } from "@/services/mock/operations";
import { useSala } from "@/stores/use-sala";
const columns=[["pending","አዲስ ትዕዛዞች"],["preparing",am.preparing],["ready","የተዘጋጁ"]] as const;
export function Kitchen(){
  const {data,employeeId,save}=useSala();
  const user=data?.employees.find(e=>e.id===employeeId);
  const [clock,setClock]=useState(()=>Date.now()),[busy,setBusy]=useState("");
  useEffect(()=>{const timer=setInterval(()=>setClock(Date.now()),15000);return()=>clearInterval(timer);},[]);
  if(!data||!user)return null;
  const tickets=data.orders.filter(activeOrder).flatMap(order=>{
    const groups=new Map<string,OrderItem[]>();
    order.items.filter(i=>i.kitchen&&i.status!=="cancelled"&&i.status!=="delivered").forEach(item=>groups.set(item.ticket,[...(groups.get(item.ticket)||[]),item]));
    return Array.from(groups.entries(),([key,items])=>({key,items,order,date:items[0].date}));
  }).sort((a,b)=>Date.parse(a.date)-Date.parse(b.date));
  async function advance(orderId:string,items:OrderItem[],status:"preparing"|"ready"){
    if(!user||busy)return;
    setBusy(orderId);
    try {await save(d=>updateKitchen(d,user,orderId,items.map(i=>i.id),status));}
    catch(error){feedback(error);}finally{setBusy("");}
  }
  return <>
    <PageTitle title="የወጥ ቤት ትዕዛዞች" description="ትዕዛዞችን ይቀበሉ፣ ያዘጋጁ እና ለአስተናጋጁ ያሳውቁ።" action={<div className="date-pill"><ChefHat size={18}/> {tickets.length} ትዕዛዞች</div>}/>
    <div className="kitchen-grid">{columns.map(([status,label])=>{
      const matching=tickets.filter(t=>t.items.some(item=>item.status===status));
      return <section key={status} className={"kitchen-column kitchen-"+status}><h2>{label}<span>{matching.length}</span></h2>
        {!matching.length&&<Empty/>}
        {matching.map(({key,items,order,date})=>{
          const visible=items.filter(item=>item.status===status);
          return <Card key={key} className="ticket" title={"#"+order.number+" · ጠረጴዛ "+(data.tables.find(t=>t.id===order.tableId)?.number||"")}>
            <div className="order-meta"><span>{data.employees.find(e=>e.id===order.waiterId)?.name||am.waiter}</span><span><Clock3 size={15}/> {time(date)} · {Math.max(0,Math.floor((clock-Date.parse(date))/60000))} ደቂቃ</span></div>
            <div className="line-list">{visible.map(item=><div key={item.id}><div><strong>{item.quantity} × {item.name}</strong>{item.note&&<p className="muted">{item.note}</p>}</div>{status==="preparing"?<Button variant="outline" disabled={!!busy} onClick={()=>void advance(order.id,[item],"ready")}><Check size={17}/>ዝግጁ</Button>:<Badge status={status}/>}</div>)}</div>
            {status!=="ready"&&<Button className="full-width" disabled={!!busy} onClick={()=>void advance(order.id,visible,status==="pending"?"preparing":"ready")}>{status==="pending"?"ተቀበል እና ዝግጅት ጀምር":"ሁሉም ተዘጋጅቷል"}</Button>}
          </Card>;
        })}
      </section>;
    })}</div>
  </>;
}
