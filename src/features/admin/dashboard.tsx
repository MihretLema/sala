"use client";
import Link from "next/link";
import { Archive,CalendarDays,ChartNoAxesColumnIncreasing,CheckCircle2,Clock3,ListOrdered,Receipt,ShoppingBasket,Utensils,Wallet } from "lucide-react";
import { useState } from "react";
import { Badge,Card,DataTable,PageTitle } from "@/components/shared/ui";
import { dateTime,day,money } from "@/lib/format";
import type { Data,Employee } from "@/lib/model";
import { am } from "@/locales/am";
import { activeOrder,total } from "@/services/mock/operations";
import { PaymentChart,SalesChart } from "@/features/reports/charts";
import { aggregate,expenseTotal,periodRange } from "@/features/reports/metrics";
export function Dashboard({data,user}:{data:Data;user:Employee}){
  const [period,setPeriod]=useState<"last7"|"last30">("last7");
  const today=aggregate(data,"combined",periodRange("today"));
  const trend=aggregate(data,"combined",periodRange(period));
  const open=data.orders.filter(activeOrder).length;
  const todayOrders=data.orders.filter(order=>day(order.date)===day()).length+today.sales.filter(s=>s.business==="market").length;
  const low=data.products.filter(p=>p.active&&p.stock<=p.minimum).length;
  const metrics=[
    {label:"የዛሬ ጠቅላላ ሽያጭ",value:money(today.revenue),icon:Wallet,tone:"green",lead:true},
    {label:"የምግብ ቤት ሽያጭ",value:money(today.restaurant),icon:Utensils,tone:"green"},
    {label:"የሚኒ ማርኬት ሽያጭ",value:money(today.market),icon:ShoppingBasket,tone:"blue"},
    {label:"የዛሬ ግብይቶች",value:todayOrders,icon:ListOrdered,tone:"purple"},
    {label:"ክፍት ትዕዛዞች",value:open,icon:Clock3,tone:"amber"},
    {label:"የተጠናቀቁ ትዕዛዞች",value:today.sales.filter(s=>s.business==="restaurant").length,icon:CheckCircle2,tone:"green"},
    {label:"የዛሬ ወጪዎች",value:money(expenseTotal(today.expenses)),icon:Receipt,tone:"blue"},
    {label:am.low,value:low,icon:Archive,tone:"amber"},
  ];
  const recent=[...data.sales].sort((a,b)=>Date.parse(b.date)-Date.parse(a.date)).slice(0,7);
  return <div className="dashboard">
    <PageTitle title={"እንኳን ደህና መጡ፣ "+user.name.split(" ")[0]} description="የዛሬውን የንግድ እንቅስቃሴ በአንድ ቦታ ይከታተሉ።" action={<div className="date-pill"><CalendarDays size={17}/><span suppressHydrationWarning>{new Intl.DateTimeFormat("am-ET",{timeZone:"Africa/Addis_Ababa",dateStyle:"long",calendar:"gregory"}).format(new Date())}</span></div>}/>
    <div className="section-head"><h2>የዛሬ አጠቃላይ እይታ</h2><Link href="/admin/reports" className="subtle-link"><ChartNoAxesColumnIncreasing size={17}/>{am.reports}</Link></div>
    <div className="metric-grid">{metrics.map(({label,value,icon:Icon,tone,lead})=><Card key={label} className={"metric"+(lead?" metric-lead":"")}><span className={"metric-icon tone-"+tone}><Icon size={20}/></span><span>{label}</span><strong>{value}</strong></Card>)}</div>
    <div className="chart-grid"><SalesChart data={trend.daily} action={<select aria-label="የሽያጭ ጊዜ" value={period} onChange={e=>setPeriod(e.target.value as typeof period)}><option value="last7">{am.last7}</option><option value="last30">{am.last30}</option></select>}/><PaymentChart data={today.payments}/></div>
    <Card title="የቅርብ ጊዜ ግብይቶች" action={<Link href="/admin/payments" className="subtle-link">ሁሉንም ይመልከቱ</Link>}>
      <DataTable headers={["ግብይት","የንግድ ክፍል",am.date,am.method,am.amount,am.status]} rows={recent.map(sale=>["#"+sale.number,am[sale.business],dateTime(sale.date),sale.payments.map(p=>am[p.method]).join("፣ "),money(total(sale.lines)),<Badge key="status" status={sale.refunded?"cancelled":"paid"}/>])}/>
    </Card>
  </div>;
}
