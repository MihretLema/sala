"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { ChefHat, Eye, EyeOff, LockKeyhole, ShieldCheck, ShoppingBasket, User, Utensils } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button, Field, Logo } from "@/components/shared/ui";
import { am, brand } from "@/locales/am";
import { login } from "@/services/mock/repository";
import { useSala } from "@/stores/use-sala";
const schema=z.object({username:z.string().trim().min(1,"የተጠቃሚ ስም ያስገቡ።"),password:z.string().min(1,"የይለፍ ቃል ያስገቡ።")});
export function Login(){
  const router=useRouter();
  const [show,setShow]=useState(false);
  const employee=useSala(s=>s.data?.employees.find(e=>e.id===s.employeeId&&e.active));
  const setEmployee=useSala(s=>s.setEmployee);
  const {register,handleSubmit,setError,formState:{errors,isSubmitting}}=useForm<z.infer<typeof schema>>({resolver:zodResolver(schema)});
  useEffect(()=>{if(employee) router.replace("/"+employee.role);},[employee,router]);
  return <main className="login">
    <aside className="login-brand">
      <Logo light/>
      <div className="login-emblem" aria-hidden="true"><div><Utensils size={55}/></div><div><ShoppingBasket size={38}/></div><div><ChefHat size={38}/></div></div>
      <div className="login-brand-copy"><h2>{brand.businessAm}</h2><p>{brand.applicationAm}</p></div>
    </aside>
    <section className="login-form">
      <form onSubmit={handleSubmit(async values=>{
        try{const user=await login(values.username,values.password);setEmployee(user.id);router.replace("/"+user.role);}
        catch(error){const message=error instanceof Error&&/[\u1200-\u137f]/.test(error.message)?error.message:am.error;setError("root",{message});}
      })} noValidate>
        <div className="mobile-logo"><Logo/><p>{brand.businessAm}</p></div>
        <div className="login-icon"><ShieldCheck size={24}/></div>
        <h1>እንኳን ደህና መጡ</h1>
        <p className="muted">ወደ የሳላ አስተዳደር ስርዓት ይግቡ።</p>
        <Field label={am.username}><div className="login-input"><User size={18}/><input autoComplete="username" {...register("username")} aria-invalid={!!errors.username}/></div></Field>
        {errors.username&&<p className="error-text">{errors.username.message}</p>}
        <Field label={am.password}><div className="login-input"><LockKeyhole size={18}/><input type={show?"text":"password"} autoComplete="current-password" {...register("password")} aria-invalid={!!errors.password}/><Button variant="ghost" aria-label={show?"የይለፍ ቃል ደብቅ":"የይለፍ ቃል አሳይ"} onClick={()=>setShow(!show)}>{show?<EyeOff size={19}/>:<Eye size={19}/>}</Button></div></Field>
        {errors.password&&<p className="error-text">{errors.password.message}</p>}
        {errors.root&&<p className="error-text" role="alert">{errors.root.message}</p>}
        <Button type="submit" disabled={isSubmitting}>{isSubmitting?"በመግባት ላይ…":"ግባ"}</Button>
      </form>
      <footer>{brand.short} · {brand.applicationAm}</footer>
    </section>
  </main>;
}
