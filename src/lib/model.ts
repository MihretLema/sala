export type Role = "admin" | "waiter" | "chef";
export type Method = "cash" | "cbe" | "telebirr";
export type Unit = "piece" | "kg" | "litre" | "packet" | "carton";
export type Business = "restaurant" | "market" | "shared";
export type KitchenStatus = "pending" | "preparing" | "ready" | "delivered" | "cancelled";
export type OrderStatus = "open" | "awaiting" | "completed" | "cancelled";
export type PaymentStatus = "unpaid" | "partial" | "paid";
export type MovementKind = "in" | "outflow" | "damaged" | "expired" | "saleMovement";
export interface Employee { id:string; name:string; username:string; phone:string; role:Role; active:boolean; date:string }
export interface Category { id:string; name:string; active:boolean }
export interface MenuItem { id:string; name:string; description:string; category:string; price:number; image:string; active:boolean; kitchen:boolean; kind:"food"|"drink" }
export interface Product { id:string; name:string; category:string; cost:number; price:number; stock:number; minimum:number; unit:Unit; barcode:string; expiry:string; active:boolean }
export interface DiningTable { id:string; number:number; active:boolean }
export interface Line { id:string; itemId:string; name:string; price:number; cost:number; quantity:number; kind:"food"|"drink"|"product" }
export interface OrderItem extends Line { kitchen:boolean; note:string; preparedBy?:string; status:KitchenStatus; ticket:string; date:string }
export interface Order { id:string; number:number; tableId:string; waiterId:string; date:string; status:OrderStatus; items:OrderItem[]; payments:Payment[] }
export interface Payment { id:string; date:string; method:Method; amount:number; received:number; reference:string; refunded?:boolean }
export interface Sale { id:string; number:number; business:"restaurant"|"market"; date:string; waiterId?:string; lines:Line[]; payments:Payment[]; refunded?:boolean }
export interface Expense { id:string; category:string; description:string; amount:number; date:string; business:Business; method:Method }
export interface Movement { id:string; itemId:string; kind:MovementKind; quantity:number; date:string }
export interface Notice { id:string; role:Role; userId?:string; message:string; date:string; readBy:string[] }
export interface Data { employees:Employee[]; categories:Category[]; marketCategories:Category[]; menu:MenuItem[]; products:Product[]; tables:DiningTable[]; orders:Order[]; sales:Sale[]; expenses:Expense[]; movements:Movement[]; notices:Notice[]; requests:string[] }
export const methods:Method[] = ["cash","cbe","telebirr"];
export const units:Unit[] = ["piece","kg","litre","packet","carton"];
