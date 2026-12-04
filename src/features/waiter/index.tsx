"use client";
import { useRef,useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Coffee, Minus, Plus, ShoppingBag, Utensils } from "lucide-react";
import { toast } from "sonner";
import { Badge, Button, Card, Empty, Field, Modal, PageTitle, SearchBox, Tabs, feedback } from "@/components/shared/ui";
import { dateTime,id,money } from "@/lib/format";
import type { Data,Employee,Order,Sale } from "@/lib/model";
import { am } from "@/locales/am";
import { activeOrder,balance,collect,paid,paymentStatus,requestPayment,submitOrder,tableState,total,updateKitchen,type CartRow } from "@/services/mock/operations";
import { useSala } from "@/stores/use-sala";
import { PaymentForm, Receipt, ReceiptButton } from "@/features/payments";

export function Waiter({section}:{section:string}){
  const {data,employeeId}=useSala();
  const user=data?.employees.find(e=>e.id===employeeId);
  if(!data||!user)return null;
  return section==="home"?<OrderPOS data={data} user={user}/>:<OrderList key={section} data={data} user={user} section={section}/>;
}
function OrderPOS({data,user,order,close}:{data:Data;user:Employee;order?:Order;close?:()=>void}){
  const {save}=useSala(),router=useRouter();
  const [table,setTable]=useState(""),[category,setCategory]=useState("all"),[query,setQuery]=useState(""),[rows,setRows]=useState<CartRow[]>([]),[review,setReview]=useState(false),[busy,setBusy]=useState(false);
  const lock=useRef(false);
  const categories=data.categories.filter(c=>c.active);
  const menu=data.menu.filter(item=>(category==="all"||item.category===category)&&item.name.includes(query.trim()));
  const selections=rows.flatMap(row=>{const item=data.menu.find(m=>m.id===row.itemId);return item?[{row,item}]:[];});
  const subtotal=selections.reduce((sum,{row,item})=>sum+row.quantity*item.price,0);
  const change=(itemId:string,delta:number)=>setRows(current=>{
    const line=current.find(row=>row.itemId===itemId);
    if(!line)return delta>0?[...current,{itemId,quantity:delta}]:current;
    return current.map(row=>row.itemId===itemId?{...row,quantity:Math.min(999,row.quantity+delta)}:row).filter(row=>row.quantity>0);
  });
  const submit=async()=>{
    if(lock.current)return;
    lock.current=true;setBusy(true);
    try{
      await save(d=>submitOrder(d,user,order?.tableId||table,rows,id(),order?.id));
      setRows([]);setReview(false);toast.success("ትዕዛዙ ተልኳል።");
      if(close)close();else router.push("/waiter/orders");
    }catch(error){feedback(error);}finally{setBusy(false);lock.current=false;}
  };
  const cart=<>
    {!selections.length?<Empty text="ትዕዛዙ ባዶ ነው።"/>:selections.map(({row,item})=><div className="cart-line" key={item.id}><div className="total-row"><strong>{row.quantity} × {item.name}</strong><span>{money(row.quantity*item.price)}</span></div>
      <input value={row.note||""} placeholder={am.notes} aria-label={item.name+" · "+am.notes} onChange={e=>setRows(current=>current.map(line=>line.itemId===item.id?{...line,note:e.target.value}:line))} maxLength={200}/>
    </div>)}
    <div className="total-row"><strong>{am.total}</strong><strong>{money(subtotal)}</strong></div>
    <Button className="full-width" disabled={!rows.length||(!order&&!table)||busy} onClick={()=>void submit()}>{busy?am.loading:"ትዕዛዝ ላክ"}</Button>
  </>;
  return <div>
    {!order&&<PageTitle title={am.newOrder} description="ጠረጴዛ ይምረጡ እና የደንበኛውን ትዕዛዝ ያስገቡ።"/>}
    <div className="pos">
      <div className="stack">
        {!order&&<Card><Field label="ጠረጴዛ"><select value={table} onChange={e=>setTable(e.target.value)}><option value="">ጠረጴዛ ይምረጡ</option>{data.tables.filter(t=>t.active&&tableState(data,t.id)==="free").map(t=><option key={t.id} value={t.id}>ጠረጴዛ {t.number}</option>)}</select></Field></Card>}
        <Tabs items={[{id:"all",label:am.all},...categories.map(c=>({id:c.id,label:c.name}))]} value={category} onChange={setCategory}/>
        <SearchBox value={query} onChange={setQuery} placeholder="ምግብ ወይም መጠጥ ይፈልጉ"/>
        <div className="product-grid">{menu.map(item=>{
          const count=rows.find(row=>row.itemId===item.id)?.quantity||0;
          const available=item.active&&categories.some(c=>c.id===item.category);
          return <Card key={item.id} className="menu-card"><div className="menu-visual" style={item.image?{backgroundImage:"url("+JSON.stringify(item.image)+")"}:undefined}>{!item.image&&(item.kind==="food"?<Utensils size={26}/>:<Coffee size={26}/>)}</div>
            <strong>{item.name}</strong><div className="total-row"><span>{money(item.price)}</span><Badge status={available?"available":"unavailable"}/></div>
            <div className="stepper"><Button variant="outline" disabled={!count} aria-label={item.name+" ቀንስ"} onClick={()=>change(item.id,-1)}><Minus size={17}/></Button><strong>{count}</strong><Button variant="outline" disabled={!available} aria-label={item.name+" ጨምር"} onClick={()=>change(item.id,1)}><Plus size={17}/></Button></div>
          </Card>;
        })}</div>
        {!menu.length&&<Empty/>}
      </div>
      <Card className="desktop-cart" title="የአሁኑ ትዕዛዝ">{cart}</Card>
    </div>
    <div className="mobile-cart"><Button disabled={!rows.length} onClick={()=>setReview(true)}><ShoppingBag size={18}/>ትዕዛዝ ይመልከቱ · {money(subtotal)}</Button></div>
    {review&&<Modal title="ትዕዛዝ ይከልሱ" close={()=>setReview(false)}>{cart}</Modal>}
  </div>;
}
export function OrderList({data,user,section}:{data:Data;user:Employee;section:string}){
  const {save}=useSala();
  const [adding,setAdding]=useState<string|null>(null),[paying,setPaying]=useState<string|null>(null),[receipt,setReceipt]=useState<Sale|null>(null);
  const [query,setQuery]=useState("");
  const admin=user.role==="admin";
  const orders=data.orders.filter(o=>(admin||o.waiterId===user.id)&&(section==="ready"?activeOrder(o)&&o.items.some(item=>item.status==="ready"):section==="payment"?o.status==="awaiting"||o.status==="completed":true)&&(!query||String(o.number).includes(query.trim())));
  const sorted=[...orders].sort((a,b)=>Number(activeOrder(b))-Number(activeOrder(a))||Date.parse(b.date)-Date.parse(a.date));
  const addingOrder=data.orders.find(o=>o.id===adding),payingOrder=data.orders.find(o=>o.id===paying);
  const action=(change:(d:Data)=>void)=>void save(change).then(()=>toast.success(am.saved)).catch(feedback);
  return <>
    <PageTitle title={section==="ready"?am.readyOrders:section==="payment"?(admin?am.payments:am.payment):admin?am.orders:am.myOrders}/>
    <SearchBox value={query} onChange={setQuery} placeholder="በትዕዛዝ ቁጥር ይፈልጉ"/>
    <div className="order-grid">{sorted.map(order=>{
      const sale=data.sales.find(s=>s.id===order.id);
      const ready=order.items.filter(item=>item.status==="ready");
      return <Card key={order.id} title={"#"+order.number+" · ጠረጴዛ "+(data.tables.find(t=>t.id===order.tableId)?.number||"")} action={<Badge status={order.status}/>}>
        <div className="order-meta"><span>{dateTime(order.date)}</span><Badge status={paymentStatus(order)}/></div>
        <div className="line-list">{order.items.map(item=><div key={item.id}><strong>{item.quantity} × {item.name}</strong><Badge status={item.status}/></div>)}</div>
        <div className="total-row"><strong>{am.total}</strong><strong>{money(total(order.items.filter(item=>item.status!=="cancelled")))}</strong></div>
        <div className="row-actions">
          {!admin&&order.status==="open"&&ready.length>0&&<Button onClick={()=>action(d=>updateKitchen(d,user,order.id,ready.map(item=>item.id),"delivered"))}><Check size={18}/>ማድረስ አረጋግጥ</Button>}
          {!admin&&order.status==="open"&&<Button variant="outline" onClick={()=>setAdding(order.id)}><Plus size={18}/>ተጨማሪ አክል</Button>}
          {order.status==="open"&&order.items.every(item=>item.status==="delivered"||item.status==="cancelled")&&<Button onClick={()=>void save(d=>requestPayment(d,user,order.id)).then(()=>setPaying(order.id)).catch(feedback)}>ወደ ክፍያ ይሂዱ</Button>}
          {order.status==="awaiting"&&<Button onClick={()=>setPaying(order.id)}>ክፍያ ተቀበል</Button>}
          {sale&&<ReceiptButton onClick={()=>setReceipt(sale)}/>}
          {admin&&activeOrder(order)&&<CancelButton order={order} user={user}/>}
        </div>
      </Card>;
    })}</div>
    {!sorted.length&&<Empty/>}
    {addingOrder&&<Modal wide title={"ተጨማሪ ትዕዛዝ · #"+addingOrder.number} close={()=>setAdding(null)}><OrderPOS data={data} user={user} order={addingOrder} close={()=>setAdding(null)}/></Modal>}
    {payingOrder&&payingOrder.status==="awaiting"&&<Modal title="ክፍያ ተቀበል" close={()=>setPaying(null)}><PaymentForm due={balance(payingOrder)} previous={paid(payingOrder)} number={payingOrder.number} submit={async(input,token)=>{
      await save(d=>collect(d,user,payingOrder.id,input,token)); toast.success("ክፍያ ተመዝግቧል።");
      const sale=useSala.getState().data?.sales.find(s=>s.id===payingOrder.id);
      if(sale){setPaying(null);setReceipt(sale);}
    }}/></Modal>}
    {receipt&&<Receipt sale={receipt} close={()=>setReceipt(null)}/>}
  </>;
}
function CancelButton({order,user}:{order:Order;user:Employee}){
  const [open,setOpen]=useState(false),[busy,setBusy]=useState(false);
  const save=useSala(s=>s.save);
  return <><Button variant="outline" onClick={()=>setOpen(true)}>ሰርዝ</Button>{open&&<Modal title={"ትዕዛዝ #"+order.number+" ሰርዝ"} close={()=>setOpen(false)}>
    <p>{paid(order)>0?"ትዕዛዙ ይሰረዛል እና የተቀበሉት ገንዘብ እንደተመለሰ ይመዘገባል።":"ትዕዛዙን ለመሰረዝ ያረጋግጡ።"}</p><Button variant="destructive" disabled={busy} onClick={async()=>{
      setBusy(true);try{const {cancelOrder}=await import("@/services/mock/operations");await save(d=>cancelOrder(d,user,order.id));setOpen(false);toast.success(am.saved);}catch(error){feedback(error);}finally{setBusy(false);}
    }}>ስረዛ አረጋግጥ</Button>
  </Modal>}</>;
}
