"use client";
import { Button } from "@/components/ui/button";
import { am } from "@/locales/am";
export default function ErrorPage({reset}:{reset:()=>void}){return <main className="center-screen"><div><h1>{am.error}</h1><Button onClick={reset}>እንደገና ሞክር</Button></div></main>;}
