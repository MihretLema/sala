"use client";
import Link from "next/link";
import { useState } from "react";
import { Download,Printer } from "lucide-react";
import { Button,Card,DataTable,Field,PageTitle,PrintBrand } from "@/components/shared/ui";
import { money } from "@/lib/format";
import type { Data } from "@/lib/model";
import { am,brand } from "@/locales/am";
import { aggregate,expenseTotal,periodRange,type Period,type Range,type Scope } from "./metrics";
import { PaymentChart,SalesChart } from "./charts";
const periods:Period[]=["today","yesterday","last7","last30","custom"];
const scopes:Scope[]=["combined","restaurant","market"];
export function RangeFilter({period,setPeriod,range,setRange}:{period:Period;setPeriod:(value:Period)=>void;range:Range;setRange:(range:Range)=>void}){
  return <div className="toolbar no-print"><Field label="የቀን ማጣሪያ"><select value={period} onChange={e=>setPeriod(e.target.value as Period)}>{periods.map(value=><option key={value} value={value}>{am[value]}</option>)}</select></Field>
    {period==="custom"&&<><Field label="ከቀን"><input type="date" value={range.start} max={range.end} onChange={e=>setRange({...range,start:e.target.value})}/></Field><Field label="እስከ ቀን"><input type="date" value={range.end} min={range.start} onChange={e=>setRange({...range,end:e.target.value})}/></Field></>}
  </div>;
}
function csv(rows:(string|number)[][],filename:string){
  const quote=(value:string|number)=>{
    let text=String(value);
    if(typeof value==="string"&&/^[\s]*[=+\-@]/.test(text))text="'"+text;
    return '"'+text.replaceAll('"','""')+'"';
  };
  const url=URL.createObjectURL(new Blob(["\ufeff",rows.map(row=>row.map(quote).join(",")).join("\r\n")],{type:"text/csv;charset=utf-8"}));
  const link=document.createElement("a");link.href=url;link.download=filename;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
export function Reports({data,scope}:{data:Data;scope:Scope}){
  const [period,setPeriod]=useState<Period>("last30"),[custom,setCustom]=useState<Range>(()=>periodRange("last30"));
  const range=period==="custom"?custom:periodRange(period);
  const result=aggregate(data,scope,range);
  const stock=data.products.filter(p=>p.stock>0).length,low=data.products.filter(p=>p.stock<=p.minimum).length;
  const metrics:([string,number,"count"?])[]=[
    ["ጠቅላላ ሽያጭ",result.revenue],["የተጠናቀቁ ግብይቶች",result.sales.length,"count"],
    ...(scope==="combined"?[[am.restaurant,result.restaurant],[am.market,result.market],["የተመዘገቡ ወጪዎች",expenseTotal(result.expenses)],...result.payments.map(p=>[am[p.method],p.amount])]:
      scope==="restaurant"?[["የምግብ ሽያጭ",result.food],["የመጠጥ ሽያጭ",result.drink],[am.expenses,expenseTotal(result.expenses)]]:
        [["የተሸጡ ምርቶች የግዢ ዋጋ",result.cost],["ጠቅላላ ትርፍ",result.revenue-result.cost],["ክምችት ያላቸው ምርቶች",stock,"count"],[am.low,low,"count"]]) as ([string,number,"count"?])[],
  ];
  const exportReport=()=>csv([
    [brand.businessAm],[brand.business],[brand.application],[am[scope]+" "+am.reports,range.start,range.end],[],
    ["መለኪያ",am.amount],...metrics.map(([label,value,unit])=>[label,unit?value:value/100]),[],
    [am.date,am.restaurant,am.market,am.total],...result.daily.map(d=>[d.date,d.restaurant/100,d.market/100,d.total/100]),[],
    [am.method,am.amount],...result.payments.map(p=>[am[p.method],p.amount/100]),[],
    [am.name,am.quantity,am.sale],...result.items.map(row=>[row.name,row.quantity,row.revenue/100]),[],
    ...(scope==="restaurant"?[[am.waiter,am.sale],...result.waiters.map(w=>[w.name,w.amount/100]),[]]:[]),
    [am.date,am.category,am.expenses,am.method],...result.expenses.map(e=>[e.date,e.category,e.amount/100,am[e.method]]),
  ],"SALA-"+am[scope]+"-"+range.start+".csv");
  return <>
    <div className="no-print"><PageTitle title={am.reports} description="የሽያጭ፣ የክፍያ እና የወጪ ሪፖርቶች።" action={<div className="row-actions"><Button variant="outline" onClick={exportReport}><Download size={17}/>ሰንጠረዥ አውርድ</Button><Button onClick={()=>window.print()}><Printer size={17}/>{am.print}</Button></div>}/>
    <nav className="tabs" aria-label={am.reports}>{scopes.map(s=><Link key={s} className={"btn "+(s===scope?"btn-primary":"btn-outline")} aria-current={s===scope?"page":undefined} href={"/admin/reports/"+s}>{am[s]}</Link>)}</nav>
    <RangeFilter period={period} setPeriod={setPeriod} range={custom} setRange={setCustom}/></div>
    <article className="print-surface report-body">
      <div className="report-brand"><PrintBrand/></div>
      <div className="section-head"><h2>{am[scope]} {am.reports}</h2><span>{range.start} – {range.end}</span></div>
      <div className="metric-grid">{metrics.map(([label,value,unit])=><Card key={label} className="metric"><span>{label}</span><strong>{unit?value:money(value)}</strong></Card>)}</div>
      <div className="chart-grid"><SalesChart data={result.daily} split={scope==="combined"} bars={scope!=="combined"}/><PaymentChart data={result.payments}/></div>
      <div className="report-tables"><Card title="ከፍተኛ ሽያጭ ያላቸው ዕቃዎች"><DataTable headers={[am.name,am.quantity,am.sale]} rows={result.items.map(row=>[row.name,row.quantity,money(row.revenue)])}/></Card>
      {scope==="restaurant"&&<Card title="ሽያጭ በአስተናጋጅ"><DataTable headers={[am.waiter,am.sale]} rows={result.waiters.map(row=>[row.name,money(row.amount)])}/></Card>}</div>
      <Card title={am.expenses}><DataTable headers={[am.date,am.category,am.amount,am.method]} rows={result.expenses.map(e=>[e.date,e.category,money(e.amount),am[e.method]])}/></Card>
    </article>
  </>;
}
