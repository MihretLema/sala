"use client";
import { useSala } from "@/stores/use-sala";
import { OrderList } from "@/features/waiter";
import { Reports } from "@/features/reports";
import type { Scope } from "@/features/reports/metrics";
import { Dashboard } from "./dashboard";
import { Catalog } from "./catalog";
import { Employees,Expenses,Inventory,Payments,Settings } from "./operations";
export function Admin({section,scope="combined"}:{section:string;scope?:Scope}){
  const {data,employeeId}=useSala();
  const user=data?.employees.find(e=>e.id===employeeId);
  if(!data||!user)return null;
  const props={data,user};
  switch(section){
    case "restaurant":return <Catalog {...props}/>;
    case "market":return <Catalog {...props} market/>;
    case "orders":return <OrderList {...props} section="orders"/>;
    case "payments":return <Payments {...props}/>;
    case "inventory":return <Inventory {...props}/>;
    case "expenses":return <Expenses {...props}/>;
    case "employees":return <Employees {...props}/>;
    case "settings":return <Settings {...props}/>;
    case "reports":return <Reports data={data} scope={scope}/>;
    default:return <Dashboard {...props}/>;
  }
}
