"use client";
import { Area,AreaChart,Bar,BarChart,CartesianGrid,Cell,Pie,PieChart,ResponsiveContainer,Tooltip,XAxis,YAxis } from "recharts";
import { Card,Empty } from "@/components/shared/ui";
import { money } from "@/lib/format";
import { am } from "@/locales/am";
import type { Method } from "@/lib/model";
const colors=["#166534","#59a575","#b8d9a5"];
const tooltip=(value:unknown)=>typeof value==="number"?money(value):String(value);
export function SalesChart({data,bars=false,title="የሽያጭ አዝማሚያ",split=true,action}:{data:{date:string;restaurant:number;market:number;total:number}[];bars?:boolean;title?:string;split?:boolean;action?:React.ReactNode}){
  const series=split?[["restaurant",am.restaurant,colors[0]],["market",am.market,colors[1]]] as const:[["total",am.sale,colors[0]]] as const;
  const axes=<><CartesianGrid vertical={false} stroke="#e8eeea" strokeDasharray="4 4"/><XAxis dataKey="date" tickFormatter={(d:string)=>d.slice(5).replace("-","/")} tickLine={false} axisLine={false} tickMargin={10} minTickGap={20}/><YAxis width={54} tickFormatter={(n:number)=>new Intl.NumberFormat("am-ET",{notation:"compact"}).format(n/100)} tickLine={false} axisLine={false}/><Tooltip formatter={tooltip} labelFormatter={(label)=>String(label)}/></>;
  return <Card title={title} action={action}><div className="chart">
    {!data.length?<Empty/>:<ResponsiveContainer width="100%" height="100%" minWidth={0} initialDimension={{width:480,height:250}}>
      {bars?<BarChart data={data}>{axes}{series.map(([key,label,fill])=><Bar key={key} name={label} dataKey={key} fill={fill} radius={[4,4,0,0]}/>)}</BarChart>:<AreaChart data={data} margin={{top:12,right:10,bottom:3,left:0}}>{axes}{series.map(([key,label,color])=><Area key={key} name={label} type="monotone" dataKey={key} stroke={color} strokeWidth={2.5} fill={color} fillOpacity={.09} activeDot={{r:5}}/>)}</AreaChart>}
    </ResponsiveContainer>}
  </div><div className="chart-legend">{series.map(([key,label,color])=><span key={key}><i style={{background:color}}/>{label}</span>)}</div></Card>;
}
export function PaymentChart({data}:{data:{method:Method;amount:number}[]}){
  const sum=data.reduce((acc,row)=>acc+row.amount,0);
  const entries=data.map(entry=>({...entry,label:am[entry.method]}));
  return <Card title="የክፍያ ዘዴዎች"><div className="donut">
    {sum>0?<><ResponsiveContainer width="100%" height="100%" minWidth={0} initialDimension={{width:240,height:185}}><PieChart>
      <Pie data={entries} dataKey="amount" nameKey="label" innerRadius="66%" outerRadius="84%" stroke="#fff" strokeWidth={4} startAngle={90} endAngle={-270}>{entries.map((entry,i)=><Cell key={entry.method} fill={colors[i]}/>)}</Pie>
      <Tooltip formatter={tooltip}/>
    </PieChart></ResponsiveContainer><div className="donut-label"><strong>{money(sum)}</strong><small>ጠቅላላ ክፍያ</small></div></>:<Empty/>}
  </div><div className="payment-legend">{entries.map((entry,i)=><div key={entry.method}><span><i style={{background:colors[i]}}/>{entry.label}</span><strong>{sum?Math.round(entry.amount/sum*100):0}%</strong></div>)}</div></Card>;
}
