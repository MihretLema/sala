import Link from "next/link";
import { brand } from "@/locales/am";
export default function NotFound(){return <main className="center-screen"><div><strong>{brand.short}</strong><h1>ገጹ አልተገኘም</h1><Link className="btn btn-primary" href="/">ወደ መነሻ ይመለሱ</Link></div></main>;}
