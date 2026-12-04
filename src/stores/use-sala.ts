"use client";
import { create } from "zustand";
import type { Data } from "@/lib/model";
import { readData, storageKey, transact } from "@/services/mock/repository";
const sessionKey="sala-demo-session";
interface State {
  data:Data|null;
  employeeId:string|null;
  ready:boolean;
  init:()=>()=>void;
  setEmployee:(id:string|null)=>void;
  save:<T>(change:(data:Data)=>T)=>Promise<T>;
}
export const useSala=create<State>((set)=>({
  data:null,employeeId:null,ready:false,
  init:()=>{
    const sync=()=>set({data:readData()});
    set({data:readData(),employeeId:sessionStorage.getItem(sessionKey),ready:true});
    const onStorage=(event:StorageEvent)=>{if(event.key===storageKey||event.key===null) sync();};
    window.addEventListener("storage",onStorage);
    return ()=>window.removeEventListener("storage",onStorage);
  },
  setEmployee:(employeeId)=>{
    if(employeeId) sessionStorage.setItem(sessionKey,employeeId);
    else sessionStorage.removeItem(sessionKey);
    set({employeeId});
  },
  save:async change=>{
    const result=await transact(change);
    set({data:result.data});
    return result.value;
  },
}));
