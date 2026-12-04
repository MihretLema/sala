import type { Data, Line, MenuItem, Payment, Product, Sale } from "../lib/model";
import { methods, units } from "../lib/model";
import { daysAgo } from "../lib/format";

export function demoData(): Data {
  const employees = [
    {id:"admin",name:"ሃና ተስፋዬ",role:"admin" as const,username:"admin"},
    {id:"waiter",name:"ሚኪያስ በቀለ",role:"waiter" as const,username:"waiter"},
    {id:"chef",name:"ሳራ ጌታቸው",role:"chef" as const,username:"chef"},
  ].map(employee=>({...employee,active:true,phone:"",date:daysAgo(60)}));
  const categories = ["ዋና ምግቦች","ቁርስ","ትኩስ መጠጦች","ቀዝቃዛ መጠጦች"].map((name,index)=>({id:"c"+index,name,active:true}));
  const marketCategories = ["ጥራጥሬና ዱቄት","መጠጦች","የቤት ዕቃዎች","መክሰስና ወተት"].map((name,index)=>({id:"m"+index,name,active:true}));
  const dishes = [
    ["ሽሮ ወጥ",180,0],["የበሬ ጥብስ",420,0],["የፆም በያይነት",250,0],["ፍርፍር",170,1],["እንቁላል ፍርፍር",150,1],
    ["ቡና",50,2],["ሻይ",35,2],["ውሃ",30,3],["ለስላሳ",65,3],["ዶሮ ወጥ",480,0],["ምስር ወጥ",190,0],
    ["ቅንጬ",120,1],["ገንፎ",140,1],["ፉል",160,1],["ማኪያቶ",75,2],["የወተት ሻይ",60,2],["የማንጎ ጭማቂ",100,3],
    ["የአቮካዶ ጭማቂ",110,3],["ፓስታ",220,0],["ቲማቲም ሰላጣ",110,0],["ቂጣ",80,1],
  ] as const;
  const menu:MenuItem[] = dishes.map(([name,price,category],index)=>({id:"f"+index,name,price:price*100,category:"c"+category,description:"",image:"",active:index!==20,kitchen:category!==3,kind:category<2?"food":"drink"}));
  const goods = [
    ["ሩዝ","ስኳር","የስንዴ ዱቄት","የጤፍ ዱቄት","ምስር","ሽንብራ","ባቄላ","ጨው"],
    ["ሚኒራል ውሃ","የፍራፍሬ ጭማቂ","ለስላሳ መጠጥ","ሻይ ቅጠል","ቡና ፍሬ","የፈሳሽ ወተት","የሎሚ ጭማቂ","የማልት መጠጥ"],
    ["የልብስ ሳሙና","የእጅ ሳሙና","የወረቀት ሶፍት","የጥርስ ሳሙና","የጥርስ ብሩሽ","ሻማ","ክብሪት","የዕቃ ማጠቢያ"],
    ["ብስኩት","የበቆሎ ፍንድሻ","ጣፋጭ ዳቦ","እርጎ","ቅቤ","ማር","ቸኮሌት","ፓስታ"],
  ];
  const products:Product[] = goods.flatMap((group,category)=>group.map((name,index)=>({id:"p"+(category*8+index),name,category:"m"+category,cost:(32+index*15+category*10)*100,price:(52+index*20+category*12)*100,stock:index===0?category*2:15+index*5,minimum:5,unit:units[(index+category)%units.length],barcode:String(62001000+category*8+index),expiry:category===3&&index===7?daysAgo(2):"",active:true})));
  const tables = Array.from({length:10},(_,i)=>({id:"t"+(i+1),number:i+1,active:true}));
  const sales:Sale[] = [];
  const orders:Data["orders"] = [];
  const movements:Data["movements"] = [];
  for(let offset=34;offset>=0;offset--) {
    for(let index=0;index<(offset===0?14:4+offset%6);index++) {
      const number = 1001+sales.length;
      const market = index%3===1;
      const date = daysAgo(offset)+"T"+String(8+index%10).padStart(2,"0")+":15:00+03:00";
      const items = market ? [products[(offset+index+1)%products.length],products[(offset*2+index+5)%products.length]] : [menu[(offset+index)%5],menu[5+index%4]];
      const lines:Line[] = items.map((item,i)=>({id:"l"+number+"-"+i,itemId:item.id,name:item.name,price:item.price,cost:"cost" in item?item.cost:0,quantity:1+(offset+index+i)%4,kind:"kind" in item?item.kind:"product"}));
      const amount = lines.reduce((total,line)=>total+line.price*line.quantity,0);
      const payments:Payment[] = [{id:"pay"+number,date,method:methods[(offset+index)%3],amount,received:amount,reference:""}];
      const sale = {id:"s"+number,number,date,lines,payments,business:market?"market" as const:"restaurant" as const,...(!market?{waiterId:"waiter"}:{})};
      sales.push(sale);
      if(market) lines.forEach(line=>movements.push({id:"mov"+line.id,itemId:line.itemId,kind:"saleMovement",date,quantity:line.quantity}));
      else orders.push({id:sale.id,number,date,tableId:tables[index%10].id,waiterId:"waiter",status:"completed",payments,items:lines.map(line=>({...line,date,kitchen:menu.find(item=>item.id===line.itemId)!.kitchen,note:"",status:"delivered",ticket:sale.id}))});
    }
  }
  for(let index=0;index<3;index++){
    const date = new Date(Date.now()-(37-index*12)*60000).toISOString();
    const item = menu[index];
    orders.push({id:"active"+index,number:1001+sales.length+index,date,tableId:tables[index].id,waiterId:"waiter",status:"open",payments:[],items:[{id:"active-item"+index,itemId:item.id,name:item.name,price:item.price,cost:0,quantity:index+1,kind:item.kind,kitchen:true,note:index===1?"ቃሪያ ያንስ":"",status:index===0?"ready":index===1?"preparing":"pending",ticket:"ticket"+index,date}]});
  }
  const expenses = Array.from({length:18},(_,i)=>({id:"e"+i,date:daysAgo(i*2),category:["የገበያ ግዢ","መጓጓዣ","ኤሌክትሪክ"][i%3],description:["የዕለት ግብዓቶች","የዕቃ ማጓጓዣ","የመብራት ክፍያ"][i%3],amount:(250+i*65)*100,business:(["restaurant","market","shared"] as const)[i%3],method:methods[i%3]}));
  const snapshots = products.map(product=>({id:"opening-"+product.id,itemId:product.id,kind:"in" as const,date:daysAgo(35)+"T07:00:00+03:00",quantity:product.stock+movements.filter(m=>m.itemId===product.id).reduce((sum,m)=>sum+m.quantity,0)}));
  return {employees,categories,marketCategories,menu,products,tables,orders,sales,expenses,movements:[...snapshots,...movements],notices:[],requests:[]};
}
