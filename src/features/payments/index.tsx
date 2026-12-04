"use client";
import { useRef,useState } from "react";
import { Printer, ReceiptText } from "lucide-react";
import { Badge, Button, DataTable, Field, Modal, PrintBrand, feedback } from "@/components/shared/ui";
import { cents,dateTime,id,money } from "@/lib/format";
import { methods, type Method, type Sale } from "@/lib/model";
import { am } from "@/locales/am";
import { total,type PaymentInput } from "@/services/mock/operations";

export function PaymentForm({due,previous=0,number,submit,full=false}:{due:number;previous?:number;number?:number;submit:(input:PaymentInput,token:string)=>Promise<void>;full?:boolean}){
  const [method,setMethod]=useState<Method>("cash"),[received,setReceived]=useState(""),[reference,setReference]=useState(""),[confirmed,setConfirmed]=useState(false),[busy,setBusy]=useState(false);
  const lock=useRef(false);
  const parsed=cents(received);
  return <form className="stack" onSubmit={async event=>{
    event.preventDefault();
    if(lock.current)return;
    lock.current=true;setBusy(true);
    try { await submit({method,received:parsed,reference,confirmed},id()); setReceived("");setReference("");setConfirmed(false); }
    catch(error){feedback(error);}finally{lock.current=false;setBusy(false);}
  }}>
    {number!==undefined&&<strong>ትዕዛዝ #{number}</strong>}
    <div className="payment-summary"><span>ጠቅላላ ሂሳብ <strong>{money(previous+due)}</strong></span>{!full&&<span>የተከፈለ <strong>{money(previous)}</strong></span>}<span>ቀሪ ሂሳብ <strong>{money(due)}</strong></span></div>
    <Field label={am.method}><select value={method} onChange={e=>{setMethod(e.target.value as Method);setConfirmed(false);}}>{methods.map(m=><option key={m} value={m}>{am[m]}</option>)}</select></Field>
    <div className="inline-fields"><Field label="የተቀበሉት መጠን"><input inputMode="decimal" required value={received} onChange={e=>setReceived(e.target.value)}/></Field><Button variant="outline" onClick={()=>setReceived(String(due/100))}>ሙሉ መጠን</Button></div>
    <Field label={am.reference+" (አማራጭ)"}><input value={reference} onChange={e=>setReference(e.target.value)} maxLength={80}/></Field>
    {method==="cash"?<div className="total-row"><span>ተመላሽ ገንዘብ</span><strong>{money(parsed>due?parsed-due:0)}</strong></div>:<Field label="ገንዘቡ መግባቱን አረጋግጫለሁ"><input type="checkbox" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/></Field>}
    <Button type="submit" disabled={busy||due<=0}>{busy?am.loading:"ክፍያ አረጋግጥ"}</Button>
  </form>;
}
export function Receipt({sale,close}:{sale:Sale;close:()=>void}){
  return <Modal title={am.receipt} close={close} wide>
    <article className="print-surface receipt">
      <PrintBrand/>
      <h3>{am.receipt} #{sale.number}</h3>
      <p>{am[sale.business]} · {dateTime(sale.date)}</p>
      {sale.refunded&&<Badge status="cancelled"/>}
      <DataTable headers={[am.name,am.quantity,am.price,am.total]} rows={sale.lines.map(line=>[line.name,line.quantity,money(line.price),money(total([line]))])}/>
      <div className="total-row"><strong>{am.total}</strong><strong>{money(total(sale.lines))}</strong></div>
      {sale.payments.map(payment=><div key={payment.id} className="total-row"><span>{am[payment.method]} {payment.reference}</span><span>{money(payment.amount)}</span></div>)}
      <small>የማሳያ ደረሰኝ · ለግብር ማስረጃ አይውልም።</small>
    </article>
    <div className="modal-actions"><Button onClick={()=>window.print()}><Printer size={18}/>{am.print}</Button></div>
  </Modal>;
}
export function ReceiptButton({onClick}:{onClick:()=>void}) {
  return <Button variant="outline" onClick={onClick}><ReceiptText size={17}/>{am.receipt}</Button>;
}
