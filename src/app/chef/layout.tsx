import { Workspace } from "@/components/layouts/workspace";
export const metadata={title:"የወጥ ቤት ትዕዛዞች"};
export default function Layout({children}:{children:React.ReactNode}){return <Workspace role="chef">{children}</Workspace>;}
