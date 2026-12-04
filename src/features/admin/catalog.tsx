"use client";
import { useState } from "react";
import { LayoutGrid, Pencil, Plus, ScanBarcode, Utensils } from "lucide-react";
import { Badge,Button,Card,DataTable,Empty,Field,PageTitle,SearchBox,Tabs } from "@/components/shared/ui";
import { asText,Editor,type Column,type Values } from "@/components/shared/editor";
import { cents,id,money } from "@/lib/format";
import { units,type Category,type Data,type Employee,type Unit } from "@/lib/model";
import { am } from "@/locales/am";
import { authorize,requireThat,sellable,tableState } from "@/services/mock/operations";
import { useSala } from "@/stores/use-sala";
import { MarketPOS } from "./market-pos";

const nameField:Column={key:"name",label:am.name,required:true};
const activeField:Column={key:"active",label:am.active,type:"checkbox"};
const priceField:Column={key:"price",label:"የመሸጫ ዋጋ (ብር)",type:"number",required:true,step:"0.01",min:"0"};
const options=(categories:Category[])=>categories.map(category=>({value:category.id,label:category.name}));
export const addButton=(label:string,onClick:()=>void)=><Button onClick={onClick}><Plus size={18}/>{label}</Button>;
export const editButton=(onClick:()=>void)=><Button variant="outline" onClick={onClick}><Pencil size={16}/>{am.edit}</Button>;

export function Catalog({data,user,market=false}:{data:Data;user:Employee;market?:boolean}){
  const [tab,setTab]=useState(market?"products":"menu");
  const items=market?[{id:"products",label:am.products},{id:"checkout",label:"የሽያጭ መመዝገቢያ"},{id:"categories",label:am.categories}]:[{id:"menu",label:am.menu},{id:"categories",label:am.categories},{id:"tables",label:am.tables}];
  return <>
    <PageTitle title={market?am.market:am.restaurant} description={market?"ምርቶችን፣ ምድቦችን እና የሱቅ ሽያጮችን ያስተዳድሩ።":"ምግቦችን፣ መጠጦችን እና ጠረጴዛዎችን ያስተዳድሩ።"}/>
    <Tabs items={items} value={tab} onChange={setTab}/>
    {tab==="checkout"?<MarketPOS data={data} user={user}/>:<Records key={tab} tab={tab} data={data} user={user} market={market}/>}
  </>;
}
function Records({tab,data,user,market}:{tab:string;data:Data;user:Employee;market:boolean}){
  const [edit,setEdit]=useState<string|null>(null),[query,setQuery]=useState(""),[filter,setFilter]=useState("all"),[availability,setAvailability]=useState("all");
  const save=useSala(s=>s.save);
  const collection=market?"marketCategories":"categories";
  const categories=data[collection];
  const categoryField:Column={key:"category",label:am.category,type:"select",options:options(categories),required:true};
  const menuRecord=data.menu.find(item=>item.id===edit), productRecord=data.products.find(item=>item.id===edit), categoryRecord=categories.find(item=>item.id===edit), tableRecord=data.tables.find(item=>item.id===edit);
  const filtered=(s:string)=>s.toLowerCase().includes(query.trim().toLowerCase());
  const allowed=(category:string)=>filter==="all"||category===filter;
  const availabilityMatches=(active:boolean)=>availability==="all"||(availability==="yes")===active;
  let fields:Column[],initial:Values,title:string;
  if(tab==="categories"){
    fields=[nameField,activeField];
    initial={name:categoryRecord?.name||"",active:categoryRecord?.active??true};title=am.category;
  }else if(tab==="tables"){
    fields=[{key:"number",label:"የጠረጴዛ ቁጥር",type:"number",required:true,min:"1",step:"1"},activeField];
    initial={number:tableRecord?String(tableRecord.number):"",active:tableRecord?.active??true}; title="ጠረጴዛ";
  }else if(tab==="menu"){
    fields=[nameField,categoryField,priceField,{key:"description",label:"መግለጫ"},{key:"image",label:"የምስል አድራሻ (አማራጭ)",type:"url"},{key:"kind",label:"ዓይነት",type:"select",required:true,options:[{value:"food",label:am.food},{value:"drink",label:am.drink}]},{key:"kitchen",label:"የወጥ ቤት ዝግጅት ይፈልጋል",type:"checkbox"},{...activeField,label:"ለሽያጭ ክፍት ነው"}];
    initial={name:menuRecord?.name||"",category:menuRecord?.category||categories[0]?.id||"",price:menuRecord?String(menuRecord.price/100):"",description:menuRecord?.description||"",image:menuRecord?.image||"",kind:menuRecord?.kind||"food",kitchen:menuRecord?.kitchen??true,active:menuRecord?.active??true};title="ምግብ ወይም መጠጥ";
  }else{
    fields=[nameField,categoryField,priceField,{...priceField,key:"cost",label:"የግዢ ዋጋ (ብር)"},{key:"minimum",label:"ዝቅተኛ የክምችት ወሰን",required:true,type:"number",step:"0.001"},{key:"unit",label:am.unit,type:"select",required:true,options:units.map(unit=>({value:unit,label:am[unit]}))},{key:"barcode",label:am.barcode},{key:"expiry",label:"የመጠቀሚያ ጊዜ",type:"date"},activeField];
    initial={name:productRecord?.name||"",category:productRecord?.category||categories[0]?.id||"",price:productRecord?String(productRecord.price/100):"",cost:productRecord?String(productRecord.cost/100):"",minimum:String(productRecord?.minimum??5),unit:productRecord?.unit||"piece",barcode:productRecord?.barcode||"",expiry:productRecord?.expiry||"",active:productRecord?.active??true};title="ምርት";
  }
  const persist=(values:Values)=>save(d=>{
    authorize(d,user,"admin");
    const recordId=edit||id(), name=asText(values,"name"), active=Boolean(values.active);
    if(tab==="categories"){
      requireThat(!d[collection].some(c=>c.name===name&&c.id!==edit),"ይህ ምድብ አስቀድሞ አለ።");
      const item={id:recordId,name,active};
      d[collection]=edit?d[collection].map(c=>c.id===edit?item:c):[...d[collection],item];
    }else if(tab==="tables"){
      const number=Number(values.number);
      requireThat(Number.isSafeInteger(number)&&number>0&&!d.tables.some(t=>t.number===number&&t.id!==edit),"ልዩ የሆነ የጠረጴዛ ቁጥር ያስገቡ።");
      requireThat(!edit||active||tableState(d,edit)==="free","ጠረጴዛው ጥቅም ላይ ነው።");
      const item={id:recordId,number,active};
      d.tables=edit?d.tables.map(t=>t.id===edit?item:t):[...d.tables,item];
    }else{
      const category=asText(values,"category"),price=cents(asText(values,"price"));
      requireThat(Number.isSafeInteger(price)&&price>0&&d[collection].some(c=>c.id===category));
      if(tab==="menu"){
        const kind=values.kind==="drink"?"drink" as const:"food" as const;
        const item={id:recordId,name,active,category,price,kind,kitchen:Boolean(values.kitchen),description:asText(values,"description"),image:asText(values,"image")};
        d.menu=edit?d.menu.map(m=>m.id===edit?item:m):[...d.menu,item];
      }else{
        const cost=cents(asText(values,"cost")), minimum=Number(values.minimum),barcode=asText(values,"barcode"),unit=asText(values,"unit") as Unit;
        requireThat(Number.isSafeInteger(cost)&&cost>=0&&Number.isFinite(minimum)&&minimum>=0&&units.includes(unit));
        requireThat(!barcode||!d.products.some(p=>p.barcode===barcode&&p.id!==edit),"ይህ የምርት ኮድ አስቀድሞ ጥቅም ላይ ነው።");
        const stock=d.products.find(p=>p.id===edit)?.stock||0;
        requireThat(["kg","litre"].includes(unit)||Number.isInteger(stock),"ያለው ክምችት ከአዲሱ መለኪያ ጋር አይስማማም።");
        const item={id:recordId,name,active,category,price,cost,minimum,barcode,unit,stock,expiry:asText(values,"expiry")};
        d.products=edit?d.products.map(p=>p.id===edit?item:p):[...d.products,item];
      }
    }
  });
  const status=(active:boolean)=><Badge status={active?"active":"inactive"}/>;
  const categoryName=(id:string)=>categories.find(c=>c.id===id)?.name||"—";
  const isAvailable=(category:string)=>categories.some(c=>c.id===category&&c.active);
  const modal=edit!==null&&<Editor title={edit?title+" አስተካክል":title+" አክል"} fields={fields} initial={initial} close={()=>setEdit(null)} onSave={persist}/>;
  if(tab==="tables"){
    const tables=data.tables.filter(t=>filtered(String(t.number)));
    return <><div className="toolbar"><SearchBox value={query} onChange={setQuery}/>{addButton("ጠረጴዛ አክል",()=>setEdit(""))}</div><div className="table-grid">{tables.map(t=><Card key={t.id} className="table-tile"><LayoutGrid size={23}/><strong>ጠረጴዛ {t.number}</strong><Badge status={t.active?tableState(data,t.id):"inactive"}/>{editButton(()=>setEdit(t.id))}</Card>)}</div>{!tables.length&&<Empty/>}{modal}</>;
  }
  return <Card title={tab==="categories"?am.categories:tab==="menu"?am.menu:am.products} action={addButton(title+" አክል",()=>setEdit(""))}>
    <div className="toolbar"><SearchBox value={query} onChange={setQuery}/>
      {tab!=="categories"&&<><Field label={am.category}><select value={filter} onChange={e=>setFilter(e.target.value)}><option value="all">{am.all}</option>{categories.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></Field><Field label={am.status}><select value={availability} onChange={e=>setAvailability(e.target.value)}><option value="all">{am.all}</option><option value="yes">{am.available}</option><option value="no">{am.unavailable}</option></select></Field></>}
    </div>
    {tab==="categories"?<DataTable headers={[am.name,am.status,am.edit]} rows={categories.filter(c=>filtered(c.name)).map(c=>[c.name,status(c.active),editButton(()=>setEdit(c.id))])}/>:
      tab==="menu"?<DataTable headers={[am.name,am.category,am.price,"የወጥ ቤት ዝግጅት",am.status,am.edit]} rows={data.menu.filter(m=>allowed(m.category)&&filtered(m.name+" "+m.description)&&availabilityMatches(m.active&&isAvailable(m.category))).map(m=>[<span key="name" className="table-name"><Utensils size={16}/><span>{m.name}{m.description&&<small>{m.description}</small>}</span></span>,categoryName(m.category),money(m.price),m.kitchen?"አዎ":"አይ",<Badge key="status" status={m.active&&isAvailable(m.category)?"available":"unavailable"}/>,editButton(()=>setEdit(m.id))])}/>:
      <DataTable headers={["የምርት መለያ",am.name,am.category,"የግዢ ዋጋ",am.price,am.inventory,"ዝቅተኛ መጠን","የመጠቀሚያ ጊዜ",am.status,am.edit]} rows={data.products.filter(p=>allowed(p.category)&&filtered(p.name+" "+p.barcode)&&availabilityMatches(sellable(p)&&isAvailable(p.category))).map(p=>[p.id,<span key="name" className="table-name"><ScanBarcode size={16}/><span>{p.name}{p.barcode&&<small>{p.barcode}</small>}</span></span>,categoryName(p.category),money(p.cost),money(p.price),p.stock+" "+am[p.unit],p.minimum,p.expiry||"—",<Badge key="status" status={sellable(p)&&isAvailable(p.category)?"available":"unavailable"}/>,editButton(()=>setEdit(p.id))])}/>}
    {modal}
  </Card>;
}
