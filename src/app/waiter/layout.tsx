import { Workspace } from "@/components/layouts/workspace";
export const metadata={title:"አስተናጋጅ"};
export default function Layout({children}:{children:React.ReactNode}){return <Workspace role="waiter">{children}</Workspace>;}
