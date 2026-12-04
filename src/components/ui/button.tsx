import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";
const variants=cva("btn",{variants:{variant:{default:"btn-primary",outline:"btn-outline",ghost:"btn-ghost",destructive:"btn-danger"}},defaultVariants:{variant:"default"}});
export function Button({className,variant,type="button",...props}:ComponentProps<"button">&VariantProps<typeof variants>){
  return <button type={type} className={cn(variants({variant}),className)} {...props}/>;
}
