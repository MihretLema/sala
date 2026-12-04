import assert from "node:assert/strict";
import { test } from "node:test";
import { demoData } from "../src/data/demo";
import { day } from "../src/lib/format";
import { aggregate,periodRange,within } from "../src/features/reports/metrics";
import { authorize,balance,cancelOrder,checkout,collect,moveStock,paymentStatus,refundSale,requestPayment,submitOrder,tableState,total,updateKitchen,visibleNotices } from "../src/services/mock/operations";
import { login,readData,storageKey,transact } from "../src/services/mock/repository";

test("restaurant order, staged preparation, additional items, split payment and reports",()=>{
  const data=demoData(), [admin,waiter,chef]=data.employees;
  const food=data.menu.find(m=>m.kitchen)!;
  const drink=data.menu.find(m=>!m.kitchen&&m.active)!;
  const tableId="t5";
  const originalPrice=food.price;
  const orderId=submitOrder(data,waiter,tableId,[{itemId:food.id,quantity:2,note:"ቃሪያ ያንስ"},{itemId:drink.id,quantity:1}],"first");
  const order=data.orders.find(o=>o.id===orderId)!;
  const first=order.items[0],second=order.items[1];
  assert.equal(tableState(data,tableId),"occupied");
  assert.equal(first.status,"pending");
  assert.equal(first.note,"ቃሪያ ያንስ");
  assert.equal(second.status,"ready");
  assert.equal(visibleNotices(data.notices,chef).length,1);
  assert.throws(()=>submitOrder(data,waiter,tableId,[{itemId:food.id,quantity:1}],"first"));
  assert.throws(()=>requestPayment(data,waiter,orderId));
  assert.throws(()=>updateKitchen(data,waiter,orderId,[first.id],"preparing"));
  assert.throws(()=>updateKitchen(data,chef,orderId,[second.id],"ready"));
  updateKitchen(data,chef,orderId,[first.id],"preparing");
  updateKitchen(data,chef,orderId,[first.id],"ready");
  assert.equal(visibleNotices(data.notices,waiter).length,1);
  updateKitchen(data,waiter,orderId,[first.id,second.id],"delivered");

  food.price+=5000;
  submitOrder(data,waiter,tableId,[{itemId:food.id,quantity:1}],"addition",orderId);
  const added=order.items[2];
  assert.notEqual(added.ticket,first.ticket);
  assert.equal(first.status,"delivered");
  assert.equal(first.price,originalPrice);
  assert.equal(added.price,food.price);
  assert.equal(added.status,"pending");
  assert.equal(balance(order),originalPrice*2+drink.price+food.price);
  updateKitchen(data,chef,orderId,[added.id],"preparing");
  updateKitchen(data,chef,orderId,[added.id],"ready");
  updateKitchen(data,waiter,orderId,[added.id],"delivered");
  requestPayment(data,waiter,orderId);
  assert.equal(tableState(data,tableId),"awaiting");
  assert.throws(()=>collect(data,waiter,orderId,{method:"cbe",received:5000,reference:"",confirmed:false},"unconfirmed"));
  collect(data,waiter,orderId,{method:"cbe",received:5000,reference:"DEMO-01",confirmed:true},"partial");
  assert.equal(paymentStatus(order),"partial");
  assert.equal(order.status,"awaiting");
  assert.throws(()=>collect(data,waiter,orderId,{method:"cash",received:5000,reference:"",confirmed:true},"partial"));
  const remaining=balance(order);
  const cash=collect(data,admin,orderId,{method:"cash",received:remaining+1000,reference:"",confirmed:false},"finish");
  assert.equal(cash.received-cash.amount,1000);
  assert.equal(paymentStatus(order),"paid");
  assert.equal(order.status,"completed");
  assert.equal(tableState(data,tableId),"free");
  assert.throws(()=>submitOrder(data,waiter,tableId,[{itemId:food.id,quantity:1}],"after-completion",orderId));
  const report=aggregate(data,"restaurant",periodRange("today"));
  const sale=report.sales.find(s=>s.id===orderId)!;
  assert.equal(sale.lines[0].price,originalPrice);
  assert.equal(total(sale.lines),remaining+5000);
  assert.equal(sale.payments.length,2);
});

test("mini-market checkout enforces stock, snapshots prices, and records stock movements",()=>{
  const data=demoData(), [admin,waiter]=data.employees;
  const product=data.products.find(p=>p.stock===2)!;
  const price=product.price,cost=product.cost;
  const tender={method:"cash" as const,received:price*2+1000,reference:"",confirmed:false};
  assert.throws(()=>checkout(data,waiter,[{itemId:product.id,quantity:1}],tender,"forbidden"));
  assert.throws(()=>checkout(data,admin,[{itemId:product.id,quantity:3}],tender,"too-many"));
  assert.equal(product.stock,2);
  const sale=checkout(data,admin,[{itemId:product.id,quantity:2}],tender,"checkout");
  assert.equal(product.stock,0);
  assert.equal(sale.payments[0].received-sale.payments[0].amount,1000);
  assert.equal(data.movements[0].kind,"saleMovement");
  assert.equal(visibleNotices(data.notices,admin).length,2);
  assert.throws(()=>checkout(data,admin,[{itemId:product.id,quantity:2}],tender,"checkout"));
  assert.throws(()=>moveStock(data,admin,product.id,"damaged",1));
  moveStock(data,admin,product.id,"in",4);
  moveStock(data,admin,product.id,"damaged",1);
  assert.equal(product.stock,3);
  product.price+=1234;product.cost+=500;
  assert.equal(sale.lines[0].price,price);
  assert.equal(sale.lines[0].cost,cost);
  assert.throws(()=>refundSale(data,waiter,sale.id));
  refundSale(data,admin,sale.id);
  assert.equal(aggregate(data,"market",periodRange("today")).sales.some(s=>s.id===sale.id),false);
});

test("market split tender records two methods and deducts stock once",()=>{
  const data=demoData(), [admin]=data.employees;
  const item=data.products.find(p=>p.stock===2)!;
  const sale=checkout(data,admin,[{itemId:item.id,quantity:1}],[{method:"cbe",received:2000,reference:"DEMO-02",confirmed:true},{method:"cash",received:item.price-1000,reference:"",confirmed:false}],"split-market");
  assert.equal(item.stock,1);
  assert.equal(sale.payments.length,2);
  assert.equal(sale.payments[1].received-sale.payments[1].amount,1000);
  assert.equal(sale.payments.reduce((sum,payment)=>sum+payment.amount,0),item.price);
});

test("role authorization, unavailable menu items, cancellation, and Addis Ababa date boundary",()=>{
  const data=demoData(),[admin,waiter,chef]=data.employees;
  const order=data.orders.find(o=>o.status==="open")!;
  const unavailable=data.menu.find(m=>!m.active)!;
  assert.throws(()=>submitOrder(data,waiter,"t5",[{itemId:unavailable.id,quantity:1}],"unavailable"));
  assert.throws(()=>cancelOrder(data,waiter,order.id));
  assert.throws(()=>authorize(data,chef,"admin"));
  cancelOrder(data,admin,order.id);
  assert.equal(tableState(data,order.tableId),"free");
  assert.equal(order.status,"cancelled");
  assert.equal(day("2026-12-03T22:01:00Z"),"2026-12-04");
  assert.equal(within("2026-12-03T22:01:00Z",{start:"2026-12-04",end:"2026-12-04"}),true);
  const historical=aggregate(data,"combined",periodRange("last30"));
  assert.equal(historical.daily.length,30);
  assert.equal(historical.restaurant+historical.market,historical.revenue);
});

test("mock repository authenticates roles, keeps saved changes across reads and rolls back failed writes",async()=>{
  const values=new Map<string,string>();
  Object.defineProperty(globalThis,"localStorage",{configurable:true,value:{
    getItem:(key:string)=>values.get(key)??null,
    setItem:(key:string,value:string)=>values.set(key,value),
  }});
  try{
    for(const role of ["admin","waiter","chef"] as const){
      assert.equal((await login(role,role+"123")).role,role);
    }
    await assert.rejects(login("waiter","wrong"));
    const administrator=await login("admin","admin123");
    await transact(data=>{
      authorize(data,administrator,"admin");
      data.menu.push({...data.menu[0],id:"demo-new",name:"የሙከራ ምግብ"});
    });
    await transact(data=>{
      const food=data.menu.find(m=>m.id==="demo-new")!;
      food.price=27500;
      food.name="የተሻሻለ ምግብ";
    });
    assert.equal(readData().menu.find(m=>m.id==="demo-new")?.price,27500);
    const previous=values.get(storageKey);
    await assert.rejects(transact(data=>{
      const original=data.products.find(p=>p.stock>2)!;
      checkout(data,administrator,[{itemId:original.id,quantity:1},{itemId:"missing",quantity:1}],{method:"cash",received:500000,reference:"",confirmed:true},"rollback");
    }));
    assert.equal(values.get(storageKey),previous);
    await transact(data=>{data.employees.find(e=>e.role==="chef")!.active=false;});
    await assert.rejects(login("chef","chef123"));
  }finally{
    Reflect.deleteProperty(globalThis,"localStorage");
  }
});
