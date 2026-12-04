import { am } from "../../locales/am";
import { day, id, now, quantity } from "../../lib/format";
import type { Data, Employee, Line, Method, MovementKind, Notice, Order, OrderItem, Payment, PaymentStatus, Role, Sale } from "../../lib/model";
export interface CartRow { itemId:string; quantity:number; note?:string }
export const total = (lines:Line[]) => lines.reduce((sum,line)=>sum+Math.round(line.price*line.quantity),0);
export const paid = (order:Order) => order.payments.filter(p=>!p.refunded).reduce((sum,p)=>sum+p.amount,0);
export const balance = (order:Order) => total(order.items.filter(item=>item.status!=="cancelled"))-paid(order);
export const paymentStatus = (order:Order):PaymentStatus => balance(order)===0?"paid":paid(order)>0?"partial":"unpaid";
export const activeOrder = (order:Order) => order.status==="open"||order.status==="awaiting";
export const tableState = (data:Data,tableId:string) => {
  const order = data.orders.find(o=>o.tableId===tableId&&activeOrder(o));
  return order?.status==="awaiting"?"awaiting":order?"occupied":"free";
};
export const sellable = (product:Data["products"][number]) => product.active&&product.stock>0&&(!product.expiry||product.expiry>=day());
export const delay = (ms=180) => new Promise<void>(resolve=>setTimeout(resolve,ms));
export function requireThat(condition:unknown, message:string=am.invalid): asserts condition {
  if(!condition) throw new Error(message);
}
function notice(data:Data,role:Role,message:string,userId?:string) {
  data.notices.unshift({id:id(),role,message,userId,date:now(),readBy:[]});
}
export const visibleNotices = (notices:Notice[],employee:Employee) => notices.filter(n=>n.role===employee.role&&(!n.userId||n.userId===employee.id));
export function authorize(data:Data,user:Employee,...roles:Role[]) {
  const current = data.employees.find(e=>e.id===user.id);
  requireThat(current?.active&&roles.includes(current.role),"ለዚህ እርምጃ ፈቃድ ያስፈልጋል።");
}
function serial(data:Data) {
  return Math.max(1000,...data.orders.map(o=>o.number),...data.sales.map(s=>s.number))+1;
}
function getOrder(data:Data,actor:Employee,orderId:string,...roles:Role[]) {
  authorize(data,actor,...roles);
  const order = data.orders.find(o=>o.id===orderId);
  requireThat(order && (actor.role!=="waiter"||order.waiterId===actor.id));
  return order;
}
function unique(data:Data,token:string) {
  requireThat(!data.requests.includes(token),"ይህ እርምጃ አስቀድሞ ተመዝግቧል።");
  data.requests.push(token);
}
function checkCart(rows:CartRow[]) {
  requireThat(rows.length && new Set(rows.map(row=>row.itemId)).size===rows.length);
}
export function submitOrder(data:Data,actor:Employee,tableId:string,rows:CartRow[],token:string,orderId?:string) {
  authorize(data,actor,"waiter");
  unique(data,token);
  checkCart(rows);
  const existing = orderId ? getOrder(data,actor,orderId,"waiter") : undefined;
  if(existing) requireThat(existing.status==="open");
  else requireThat(data.tables.some(t=>t.id===tableId&&t.active)&&tableState(data,tableId)==="free","ጠረጴዛው ነፃ አይደለም።");
  const ticket=id();
  const date=now();
  const items:OrderItem[]=rows.map(row=>{
    const item=data.menu.find(m=>m.id===row.itemId);
    requireThat(item?.active&&data.categories.some(c=>c.id===item.category&&c.active),"የተመረጠው ምግብ አሁን የለም።");
    requireThat(Number.isSafeInteger(row.quantity)&&row.quantity>0&&row.quantity<=999);
    return {id:id(),itemId:item.id,name:item.name,price:item.price,cost:0,quantity:row.quantity,kind:item.kind,kitchen:item.kitchen,note:row.note?.trim()||"",ticket,date,status:item.kitchen?"pending":"ready"};
  });
  const order:Order=existing||{id:id(),number:serial(data),tableId,waiterId:actor.id,date,status:"open",items:[],payments:[]};
  order.items.push(...items);
  if(!existing) data.orders.unshift(order);
  if(items.some(item=>item.kitchen)) notice(data,"chef",(existing?"ተጨማሪ ምግብ · ":"አዲስ ትዕዛዝ · ")+"#"+order.number);
  return order.id;
}
export function updateKitchen(data:Data,actor:Employee,orderId:string,itemIds:string[],status:"preparing"|"ready"|"delivered") {
  const order=getOrder(data,actor,orderId,...(status==="delivered"?["waiter" as const]:["chef" as const]));
  requireThat(order.status==="open");
  const items=order.items.filter(item=>itemIds.includes(item.id));
  requireThat(items.length);
  for(const item of items) {
    const allowed=status==="delivered"?item.status==="ready":item.kitchen&&(status==="preparing"?item.status==="pending":item.status==="preparing");
    requireThat(allowed);
    item.status=status;
    if(status==="ready")item.preparedBy=actor.id;
  }
  if(status==="ready") notice(data,"waiter","ምግብ ተዘጋጅቷል · #"+order.number,order.waiterId);
}
export function requestPayment(data:Data,actor:Employee,orderId:string) {
  const order=getOrder(data,actor,orderId,"admin","waiter");
  requireThat(order.status==="open"&&order.items.every(i=>i.status==="delivered"||i.status==="cancelled"),"መጀመሪያ ሁሉንም የታዘዙ ዕቃዎች ያድርሱ።");
  order.status="awaiting";
}
export interface PaymentInput { method:Method; received:number; reference:string; confirmed:boolean }
export function createPayment(input:PaymentInput,remaining:number):Payment {
  requireThat(Number.isSafeInteger(input.received)&&input.received>0&&remaining>0,"ከዜሮ በላይ የሆነ መጠን ያስገቡ።");
  requireThat(input.method==="cash"||(input.confirmed&&input.received<=remaining),"ክፍያውንና ቀሪ ሂሳቡን ያረጋግጡ።");
  return {id:id(),date:now(),method:input.method,received:input.received,amount:Math.min(input.received,remaining),reference:input.reference.trim()};
}
export function collect(data:Data,actor:Employee,orderId:string,input:PaymentInput,token:string) {
  unique(data,token);
  const order=getOrder(data,actor,orderId,"admin","waiter");
  requireThat(order.status==="awaiting");
  const payment=createPayment(input,balance(order));
  order.payments.push(payment);
  if(balance(order)===0){
    order.status="completed";
    data.sales.unshift({id:order.id,number:order.number,date:payment.date,business:"restaurant",waiterId:order.waiterId,lines:order.items.filter(i=>i.status!=="cancelled"),payments:[...order.payments]});
  }
  notice(data,"admin","ክፍያ ተመዝግቧል · #"+order.number);
  notice(data,"waiter","ክፍያ ተመዝግቧል · #"+order.number,order.waiterId);
  return payment;
}
function stockNotice(data:Data,product:Data["products"][number],before:number) {
  if(product.stock===0&&before>0) notice(data,"admin",product.name+" · "+am.out);
  else if(product.stock>0&&product.stock<=product.minimum&&before>product.minimum) notice(data,"admin",product.name+" · "+am.low);
}
export function checkout(data:Data,actor:Employee,rows:CartRow[],input:PaymentInput|PaymentInput[],token:string) {
  authorize(data,actor,"admin");
  unique(data,token);
  checkCart(rows);
  const date=now();
  const lines:Line[]=rows.map(row=>{
    const p=data.products.find(product=>product.id===row.itemId);
    requireThat(p&&sellable(p)&&data.marketCategories.some(c=>c.id===p.category&&c.active)&&row.quantity>0&&quantity(row.quantity)===row.quantity&&row.quantity<=p.stock&&(["kg","litre"].includes(p.unit)||Number.isInteger(row.quantity)),"የተጠየቀው መጠን ወይም ክምችት ይመርመሩ።");
    const before=p.stock;
    p.stock=quantity(p.stock-row.quantity);
    data.movements.unshift({id:id(),itemId:p.id,date,kind:"saleMovement",quantity:row.quantity});
    stockNotice(data,p,before);
    return {id:id(),itemId:p.id,name:p.name,price:p.price,cost:p.cost,quantity:row.quantity,kind:"product"};
  });
  let remaining=total(lines);
  const tenders=Array.isArray(input)?input:[input];
  const payments=tenders.map(tender=>{
    const payment=createPayment(tender,remaining);
    remaining-=payment.amount;
    return payment;
  });
  requireThat(remaining===0,"የተቀበሉት ገንዘብ ከሂሳቡ በታች ነው።");
  const sale:Sale={id:id(),number:serial(data),business:"market",date,lines,payments};
  data.sales.unshift(sale);
  notice(data,"admin","የሚኒ ማርኬት ክፍያ ተመዝግቧል · #"+sale.number);
  return sale;
}
export function moveStock(data:Data,actor:Employee,itemId:string,kind:Exclude<MovementKind,"saleMovement">,amount:number) {
  authorize(data,actor,"admin");
  const product=data.products.find(p=>p.id===itemId);
  requireThat(product&&amount>0&&Number.isFinite(amount)&&quantity(amount)===amount&&(["kg","litre"].includes(product.unit)||Number.isInteger(amount)));
  const before=product.stock;
  const stock=quantity(before+(kind==="in"?amount:-amount));
  requireThat(stock>=0,"በቂ ክምችት የለም።");
  product.stock=stock;
  data.movements.unshift({id:id(),itemId,kind,quantity:amount,date:now()});
  stockNotice(data,product,before);
}
export function cancelOrder(data:Data,actor:Employee,orderId:string) {
  const order=getOrder(data,actor,orderId,"admin");
  requireThat(activeOrder(order));
  order.status="cancelled";
  order.items.forEach(item=>{if(item.status!=="delivered") item.status="cancelled";});
  order.payments.forEach(payment=>{payment.refunded=true;});
  notice(data,"waiter","ትዕዛዝ ተሰርዟል · #"+order.number,order.waiterId);
  notice(data,"chef","ትዕዛዝ ተሰርዟል · #"+order.number);
}
export function refundSale(data:Data,actor:Employee,saleId:string) {
  authorize(data,actor,"admin");
  const sale=data.sales.find(s=>s.id===saleId);
  requireThat(sale&&!sale.refunded);
  sale.refunded=true;
  notice(data,"admin","የገንዘብ ተመላሽ ተመዝግቧል · #"+sale.number);
}
