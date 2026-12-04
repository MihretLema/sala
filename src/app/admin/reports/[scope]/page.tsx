import { notFound } from "next/navigation";
import { Admin } from "@/features/admin";
import { am } from "@/locales/am";
import type { Scope } from "@/features/reports/metrics";
const scopes:Scope[]=["combined","restaurant","market"];
export function generateStaticParams(){return scopes.map(scope=>({scope}));}
export async function generateMetadata({params}:{params:Promise<{scope:string}>}){
  const {scope}=await params;
  return {title:scopes.includes(scope as Scope)?am[scope as Scope]+" "+am.reports:am.reports};
}
export default async function Page({params}:{params:Promise<{scope:string}>}){
  const {scope}=await params;
  if(!scopes.includes(scope as Scope))notFound();
  return <Admin section="reports" scope={scope as Scope}/>;
}
