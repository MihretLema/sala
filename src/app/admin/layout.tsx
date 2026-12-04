import { Workspace } from "@/components/layouts/workspace";
export const metadata={title:"አስተዳዳሪ"};
export default function Layout({children}:{children:React.ReactNode}){return <Workspace role="admin">{children}</Workspace>;}
