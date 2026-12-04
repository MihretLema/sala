"use client";
import * as Dialog from "@radix-ui/react-dialog";
import { Archive, Search, X } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { am, brand } from "@/locales/am";
import { toast } from "sonner";
export { Button };
export function Logo({light=false}:{light?:boolean}){
  return <div className={"logo"+(light?" logo-light":"")}><span className="logo-mark" aria-hidden="true"><i/><i/><i/></span><span>{brand.short}</span></div>;
}
export function PageTitle({title,description,action}:{title:string;description?:string;action?:ReactNode}){
  return <div className="page-title"><div><h1>{title}</h1>{description&&<p>{description}</p>}</div>{action}</div>;
}
export function Card({title,action,children,className=""}:{title?:string;action?:ReactNode;children:ReactNode;className?:string}){
  return <section className={"card "+className}>{(title||action)&&<div className="card-head"><h2>{title}</h2>{action}</div>}{children}</section>;
}
export function Badge({status}:{status:keyof typeof am}){
  return <span className={"badge status-"+status}><span/>{am[status]}</span>;
}
export function Empty({text=am.empty}:{text?:string}) {
  return <div className="empty"><Archive size={25}/><p>{text}</p></div>;
}
export function SearchBox({value,onChange,placeholder=am.search}:{value:string;onChange:(s:string)=>void;placeholder?:string}){
  return <label className="search"><Search size={18}/><input type="search" value={value} onChange={e=>onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder}/></label>;
}
export function Field({label,children}:{label:string;children:ReactNode}){
  return <label className="field"><span>{label}</span>{children}</label>;
}
export function DataTable({headers,rows}:{headers:string[];rows:ReactNode[][]}){
  if(!rows.length) return <Empty/>;
  return <div className="table-scroll"><table><thead><tr>{headers.map((h,i)=><th key={i} scope="col">{h}</th>)}</tr></thead><tbody>{rows.map((row,i)=><tr key={i}>{row.map((cell,j)=><td key={j}>{cell}</td>)}</tr>)}</tbody></table></div>;
}
export function Modal({title,children,close,wide=false,description=title}:{title:string;children:ReactNode;close:()=>void;wide?:boolean;description?:string}){
  return <Dialog.Root open onOpenChange={open=>{if(!open)close();}}><Dialog.Portal>
    <Dialog.Overlay className="overlay"/>
    <Dialog.Content className={"modal"+(wide?" modal-wide":"")}><div className="modal-head">
      <Dialog.Title>{title}</Dialog.Title><Dialog.Description className="sr-only">{description}</Dialog.Description>
      <Dialog.Close asChild><Button variant="ghost" aria-label={am.close}><X size={20}/></Button></Dialog.Close>
    </div>{children}</Dialog.Content>
  </Dialog.Portal></Dialog.Root>;
}
export function Tabs({items,value,onChange}:{items:{id:string;label:string}[];value:string;onChange:(id:string)=>void}){
  return <div className="tabs no-print">{items.map(item=><Button key={item.id} variant={item.id===value?"default":"outline"} aria-pressed={item.id===value} onClick={()=>onChange(item.id)}>{item.label}</Button>)}</div>;
}
export function feedback(error:unknown){
  toast.error(error instanceof Error&&/[\u1200-\u137f]/.test(error.message)?error.message:am.error);
}
export function PrintBrand(){
  return <div className="print-brand"><Logo/><strong>{brand.businessAm}</strong><small lang="en">{brand.business}</small><small lang="en">{brand.application}</small></div>;
}
