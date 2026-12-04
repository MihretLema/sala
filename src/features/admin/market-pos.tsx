"use client";
import { useState } from "react";
import { ShoppingBasket,Plus,Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Badge,Button,Card,Empty,SearchBox } from "@/components/shared/ui";
import { money,quantity } from "@/lib/format";
import type { Data,Employee,Sale } from "@/lib/model";
import { am } from "@/locales/am";
import { checkout,createPayment,sellable,type CartRow,type PaymentInput } from "@/services/mock/operations";
import { useSala } from "@/stores/use-sala";
import { PaymentForm,Receipt } from "@/features/payments";

export function MarketPOS({data,user}:{data:Data;user:Employee}){
  const [query,setQuery]=useState(""),[cart,setCart]=useState<CartRow[]>([]),[receipt,setReceipt]=useState<Sale|null>(null);
  const [split,setSplit]=useState(false),[tenders,setTenders]=useState<PaymentInput[]>([]);
  const save=useSala(s=>s.save);
  const add=(itemId:string,stock:number)=>setCart(rows=>{
    const existing=rows.find(row=>row.itemId===itemId);
    return existing?rows.map(row=>row.itemId===itemId?{...row,quantity:Math.min(stock,quantity(row.quantity+1))}:row):[...rows,{itemId,quantity:Math.min(1,stock)}];
  });
  const shown=data.products.filter(p=>p.name.includes(query.trim())||p.barcode.includes(query.trim()));
  const rows=cart.flatMap(line=>{const product=data.products.find(p=>p.id===line.itemId);return product?[{line,product}]:[];});
  const due=rows.reduce((sum,{line,product})=>sum+Math.round(line.quantity*product.price),0);
  const previous=tenders.reduce((sum,tender)=>sum+tender.received,0);
  return <div className="pos">
    <div className="stack"><SearchBox value={query} onChange={setQuery} placeholder="በምርት ስም ወይም ኮድ ይፈልጉ"/>
      <div className="product-grid">{shown.map(p=>{
        const available=sellable(p)&&data.marketCategories.some(c=>c.id===p.category&&c.active);
        return <Card key={p.id} className="menu-card"><div className="menu-visual"><ShoppingBasket size={26}/></div><strong>{p.name}</strong><div className="total-row"><span>{money(p.price)}</span><Badge status={available?"available":"unavailable"}/></div>
          <Button variant="outline" disabled={!!tenders.length||!available||(cart.find(row=>row.itemId===p.id)?.quantity||0)>=p.stock} onClick={()=>add(p.id,p.stock)}><Plus size={17}/>{am.add}</Button>
        </Card>;
      })}</div>{!shown.length&&<Empty/>}
    </div>
    <Card title="የግዢ ቅርጫት" className="market-cart">
      {!rows.length&&<Empty text="ቅርጫቱ ባዶ ነው።"/>}
      {rows.map(({line,product})=><div key={product.id} className="cart-line">
        <strong>{product.name}</strong><div className="total-row"><input type="number" disabled={!!tenders.length} value={line.quantity||""} min={["kg","litre"].includes(product.unit)?.001:1} max={product.stock} step={["kg","litre"].includes(product.unit)?.001:1} aria-label={product.name+" · "+am.quantity} onChange={e=>{
          const value=Number(e.target.value);setCart(current=>current.map(row=>row.itemId===product.id?{...row,quantity:value}:row));
        }}/><span>{money(Math.round(product.price*line.quantity))}</span><Button disabled={!!tenders.length} variant="ghost" aria-label={product.name+" አስወግድ"} onClick={()=>setCart(cart.filter(row=>row.itemId!==product.id))}><Trash2 size={17}/></Button></div>
      </div>)}
      {rows.length>0&&<>
        <Button variant="outline" onClick={()=>{setSplit(!split);setTenders([]);}}>{split?"የተከፋፈለ ክፍያ አቁም":"ክፍያ ከፋፍል"}</Button>
        <PaymentForm key={String(split)} full={!split} due={due-previous} previous={previous} submit={async(input,token)=>{
          if(split&&input.received<due-previous){
            createPayment(input,due-previous);
            setTenders([...tenders,input]);
            toast.success("ከፊል ክፍያ ወደ ሂሳቡ ተጨምሯል።");
            return;
          }
          const sale=await save(d=>checkout(d,user,cart,[...tenders,input],token));
          setCart([]);setTenders([]);setSplit(false);setReceipt(sale);toast.success("ሽያጩ ተመዝግቧል።");
        }}/>
      </>}
    </Card>
    {receipt&&<Receipt sale={receipt} close={()=>setReceipt(null)}/>}
  </div>;
}
