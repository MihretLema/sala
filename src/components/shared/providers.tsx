"use client";
import { useEffect } from "react";
import { Toaster } from "sonner";
import { am } from "@/locales/am";
import { useSala } from "@/stores/use-sala";
export function Providers({children}:{children:React.ReactNode}){
  const init=useSala(s=>s.init);
  useEffect(()=>init(),[init]);
  return <>{children}<Toaster containerAriaLabel={am.notifications} position="top-center" richColors toastOptions={{style:{fontFamily:"inherit"}}}/></>;
}
