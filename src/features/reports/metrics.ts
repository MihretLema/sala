import type { Data, Expense, Sale } from "../../lib/model";
import { methods } from "../../lib/model";
import { day,daysAgo } from "../../lib/format";
import { total } from "../../services/mock/operations";
export type Scope="restaurant"|"market"|"combined";
export type Period="today"|"yesterday"|"last7"|"last30"|"custom";
export interface Range { start:string; end:string }
export function periodRange(period:Exclude<Period,"custom">):Range {
  const end=daysAgo(period==="yesterday"?1:0);
  return {start:daysAgo({today:0,yesterday:1,last7:6,last30:29}[period]),end};
}
export const within=(date:string,range:Range)=>{
  const local=date.length===10?date:day(date);
  return local>=range.start&&local<=range.end;
};
export const expenseTotal=(expenses:Expense[])=>expenses.reduce((sum,e)=>sum+e.amount,0);
export const salesTotal=(sales:Sale[])=>sales.reduce((sum,sale)=>sum+total(sale.lines),0);
export function aggregate(data:Data,scope:Scope,range:Range){
  const inScope=(business:string)=>scope==="combined"||business===scope;
  const sales=data.sales.filter(sale=>!sale.refunded&&inScope(sale.business)&&within(sale.date,range));
  const expenses=data.expenses.filter(expense=>inScope(expense.business)&&within(expense.date,range));
  const revenue=salesTotal(sales);
  const lines=sales.flatMap(sale=>sale.lines);
  const groups=new Map<string,{name:string;quantity:number;revenue:number}>();
  for(const line of lines){
    const product=groups.get(line.itemId)||{name:line.name,quantity:0,revenue:0};
    product.quantity+=line.quantity;product.revenue+=total([line]);groups.set(line.itemId,product);
  }
  const items=[...groups.values()].sort((a,b)=>b.quantity-a.quantity||b.revenue-a.revenue);
  const waiters=data.employees.filter(e=>e.role==="waiter"||sales.some(s=>s.waiterId===e.id)).map(e=>({name:e.name,amount:salesTotal(sales.filter(s=>s.waiterId===e.id))})).filter(e=>e.amount>0);
  const collections=[
    ...data.orders.filter(o=>inScope("restaurant")&&o.status!=="cancelled"&&!data.sales.some(s=>s.id===o.id&&s.refunded)).flatMap(o=>o.payments),
    ...data.sales.filter(s=>s.business==="market"&&!s.refunded&&inScope(s.business)).flatMap(s=>s.payments),
  ].filter(p=>!p.refunded&&within(p.date,range));
  const payments=methods.map(method=>({method,amount:collections.filter(p=>p.method===method).reduce((sum,p)=>sum+p.amount,0)}));
  const dates=new Map<string,{restaurant:number;market:number}>();
  if(range.start&&range.end){
    const end=Date.parse(range.end),start=Date.parse(range.start);
    for(let timestamp=Math.max(start,end-365*86400000);timestamp<=end;timestamp+=86400000){
      dates.set(new Date(timestamp).toISOString().slice(0,10),{restaurant:0,market:0});
    }
  }
  for(const sale of sales){
    const date=day(sale.date), bucket=dates.get(date)||{restaurant:0,market:0};
    bucket[sale.business]+=total(sale.lines);dates.set(date,bucket);
  }
  const daily=[...dates.entries()].sort(([a],[b])=>a.localeCompare(b)).map(([date,amounts])=>({date,...amounts,total:amounts.restaurant+amounts.market}));
  const cost=lines.reduce((sum,line)=>sum+Math.round(line.cost*line.quantity),0);
  return {sales,expenses,revenue,items,waiters,payments,daily,cost,food:total(lines.filter(l=>l.kind==="food")),drink:total(lines.filter(l=>l.kind==="drink")),restaurant:salesTotal(sales.filter(s=>s.business==="restaurant")),market:salesTotal(sales.filter(s=>s.business==="market"))};
}
