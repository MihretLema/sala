import type { Metadata, Viewport } from "next";
import "@fontsource/noto-sans-ethiopic/400.css";
import "@fontsource/noto-sans-ethiopic/500.css";
import "@fontsource/noto-sans-ethiopic/600.css";
import "@fontsource/noto-sans-ethiopic/700.css";
import "./globals.css";
import { brand } from "@/locales/am";
import { Providers } from "@/components/shared/providers";
export const metadata:Metadata={
  title:{default:brand.application,template:"%s | "+brand.application},
  description:brand.businessAm+" · "+brand.applicationAm,
  applicationName:brand.application,
  creator:brand.business,
  openGraph:{title:brand.application,description:brand.businessAm,siteName:brand.business,locale:"am_ET",type:"website"},
  icons:{icon:"/sala.svg"},
  robots:{index:false,follow:false},
};
export const viewport:Viewport={themeColor:"#166534"};
export default function RootLayout({children}:{children:React.ReactNode}){
  return <html lang="am"><body><Providers>{children}</Providers></body></html>;
}
