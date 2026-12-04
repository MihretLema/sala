"use client";
import { useRef } from "react";
import { useForm, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Button, Field, Modal, feedback } from "@/components/shared/ui";
import { am } from "@/locales/am";
export interface Column { key:string; label:string; required?:boolean; type?:"text"|"number"|"date"|"checkbox"|"select"|"url"|"tel"; options?:{value:string; label:string}[]; step?:string; min?:string }
export type Values=Record<string,string|boolean>;
export function Editor({title,fields,initial={},onSave,close}:{title:string;fields:Column[];initial?:Values;onSave:(values:Values)=>Promise<unknown>;close:()=>void}){
  const shape=Object.fromEntries(fields.map(field=>{
    if(field.type==="checkbox")return [field.key,z.boolean()];
    let schema=z.string().trim();
    if(field.required)schema=schema.min(1,"ይህን መረጃ ያስገቡ።");
    if(field.type==="number")return [field.key,schema.refine(value=>!value||(Number.isFinite(Number(value))&&Number(value)>=Number(field.min??0)),"ትክክለኛ ቁጥር ያስገቡ።")];
    if(field.type==="url")return [field.key,schema.refine(value=>!value||/^https?:\/\//i.test(value),"በ http:// ወይም https:// የሚጀምር የምስል አድራሻ ያስገቡ።")];
    return [field.key,schema];
  }));
  const defaults=Object.fromEntries(fields.map(f=>[f.key,initial[f.key]??(f.type==="checkbox"?false:"")]));
  const {register,handleSubmit,formState:{errors,isSubmitting}}=useForm<Values>({defaultValues:defaults,resolver:zodResolver(z.object(shape)) as Resolver<Values>});
  const busy=useRef(false);
  return <Modal title={title} close={close}><form className="stack" noValidate onSubmit={event=>void handleSubmit(async values=>{
    if(busy.current)return;
    busy.current=true;
    try{await onSave(values);toast.success(am.saved);close();}catch(error){feedback(error);}finally{busy.current=false;}
  })(event)}>
    <div className="form-grid">{fields.map(field=><div key={field.key}>
      <Field label={field.label}>{field.options?<select {...register(field.key)}><option value="">ይምረጡ</option>{field.options.map(option=><option key={option.value} value={option.value}>{option.label}</option>)}</select>:<input {...register(field.key)} type={field.type||"text"} min={field.min} step={field.step} aria-invalid={!!errors[field.key]}/>}</Field>
      {errors[field.key]&&<p className="error-text">{errors[field.key]?.message}</p>}
    </div>)}</div>
    <div className="modal-actions"><Button variant="outline" onClick={close}>{am.close}</Button><Button type="submit" disabled={isSubmitting}>{isSubmitting?am.loading:am.save}</Button></div>
  </form></Modal>;
}
export const asText=(values:Values,key:string)=>String(values[key]??"");
