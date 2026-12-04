"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Archive, Bell, ChartNoAxesColumnIncreasing, ChefHat, CirclePlus, CreditCard, LayoutDashboard, ListOrdered, LogOut, Menu, Receipt, Settings, ShoppingBasket, Users, Utensils, X } from "lucide-react";
import { toast } from "sonner";
import { Button, Empty, Logo, Modal, feedback } from "@/components/shared/ui";
import { am,brand } from "@/locales/am";
import { dateTime } from "@/lib/format";
import type { Role } from "@/lib/model";
import { visibleNotices } from "@/services/mock/operations";
import { useSala } from "@/stores/use-sala";
export const navigation={
  admin:[
    ["",am.dashboard,LayoutDashboard],["/restaurant",am.restaurant,Utensils],["/market",am.market,ShoppingBasket],
    ["/orders",am.orders,ListOrdered],["/payments",am.payments,CreditCard],["/inventory",am.inventory,Archive],
    ["/expenses",am.expenses,Receipt],["/employees",am.employees,Users],["/reports",am.reports,ChartNoAxesColumnIncreasing],["/settings",am.settings,Settings],
  ],
  waiter:[["",am.newOrder,CirclePlus],["/orders",am.myOrders,ListOrdered],["/ready",am.readyOrders,Utensils],["/payment",am.payment,CreditCard]],
  chef:[["","የወጥ ቤት ትዕዛዞች",ChefHat]],
} as const;
export function Workspace({role,children}:{role:Role;children:ReactNode}){
  const router=useRouter(), path=usePathname();
  const {ready,data,employeeId,setEmployee,save}=useSala();
  const user=data?.employees.find(e=>e.id===employeeId&&e.active);
  const [drawer,setDrawer]=useState(false),[showNotices,setShowNotices]=useState(false);
  const seen=useRef<Set<string>|null>(null);
  const target=ready&&user?.role!==role?(user?"/"+user.role:"/login"):null;
  const unread=user&&data?visibleNotices(data.notices,user).filter(n=>!n.readBy.includes(user.id)).length:0;
  const nav=navigation[role];
  const current=nav.find(([suffix])=>suffix?path.startsWith("/"+role+suffix):path==="/"+role)?.[1]||am[role];
  useEffect(()=>{if(target)router.replace(target);},[target,router]);
  useEffect(()=>{
    if(!data||!user)return;
    const notices=visibleNotices(data.notices,user);
    if(seen.current) {
      const recent=notices.filter(n=>!seen.current!.has(n.id)&&!n.readBy.includes(user.id));
      recent.slice(0,3).reverse().forEach(n=>toast.info(n.message));
      if(recent.length&&localStorage.getItem("sala-notification-sound")==="on"){
        try{
          const context=new AudioContext();
          void context.resume().then(()=>{
            if(context.state!=="running"){void context.close();return;}
            const oscillator=context.createOscillator(), gain=context.createGain();
            gain.gain.value=.045;
            oscillator.connect(gain); gain.connect(context.destination);
            oscillator.frequency.value=650; oscillator.onended=()=>void context.close();
            oscillator.start(); oscillator.stop(context.currentTime+.18);
          }).catch(()=>void context.close());
        }catch{/* Browser audio is optional. */}
      }
    }
    seen.current=new Set(notices.map(n=>n.id));
  },[data,user]);
  if(!ready||target||!user||!data)return <main className="center-screen" aria-live="polite"><div><Logo/><p>{am.loading}</p></div></main>;
  return <div className={"workspace role-"+role}>
    {drawer&&<button className="mobile-scrim" aria-label={am.close} onClick={()=>setDrawer(false)}/>}
    <aside className={"sidebar no-print"+(drawer?" sidebar-open":"")}>
      <div className="sidebar-brand"><Logo light/><p>{brand.applicationAm}</p></div>
      <div className="sidebar-business">{brand.businessAm}</div>
      <nav aria-label="ዋና ማውጫ">{nav.map(([suffix,label,Icon])=>{
        const href="/"+role+suffix, active=suffix?path.startsWith(href):path===href;
        return <Link key={href} href={href} className={active?"active":""} aria-current={active?"page":undefined} onClick={()=>setDrawer(false)}><Icon size={20}/><span>{label}</span></Link>;
      })}</nav>
      <div className="sidebar-footer"><Button variant="ghost" onClick={()=>{setEmployee(null);router.replace("/login");}}><LogOut size={19}/>{am.signOut}</Button></div>
    </aside>
    <div className="main-area">
      <header className="topbar no-print">
        <div className="top-path"><Button className="mobile-menu" variant="ghost" aria-label={drawer?am.close:"ማውጫ"} aria-expanded={drawer} onClick={()=>setDrawer(!drawer)}>{drawer?<X size={22}/>:<Menu size={22}/>}</Button><span>{brand.short}</span><span className="top-divider">/</span><strong>{current}</strong></div>
        <div className="header-actions"><Button className="notification-button" variant="outline" aria-label={am.notifications+(unread?" "+unread:"")} onClick={()=>setShowNotices(true)}><Bell size={19}/>{unread>0&&<b>{unread}</b>}</Button>
          <div className="profile"><span className="avatar">{user.name[0]}</span><div><strong>{user.name}</strong><small>{am[role]}</small></div></div>
        </div>
      </header>
      <main className="content">{children}</main>
    </div>
    {showNotices&&<Modal title={am.notifications} close={()=>setShowNotices(false)}>
      {unread>0&&<Button variant="outline" onClick={()=>void save(d=>visibleNotices(d.notices,user).forEach(n=>{if(!n.readBy.includes(user.id))n.readBy.push(user.id);})).catch(feedback)}>ሁሉንም እንደተነበበ ምልክት አድርግ</Button>}
      <div className="notice-list">{visibleNotices(data.notices,user).length===0?<Empty/>:visibleNotices(data.notices,user).map(notice=><div key={notice.id} className={notice.readBy.includes(user.id)?"":"unread"}><strong>{notice.message}</strong><small>{dateTime(notice.date)}</small></div>)}</div>
    </Modal>}
  </div>;
}
