import { demoData } from "../../data/demo";
import type { Data, Employee } from "../../lib/model";
import { delay, requireThat } from "./operations";

export const storageKey = "sala-data-v1";
let fallbackData:Data|undefined;
export function readData():Data {
  const value=localStorage.getItem(storageKey);
  if(value) return JSON.parse(value) as Data;
  fallbackData ??= demoData();
  return fallbackData;
}
export async function transact<T>(change:(data:Data)=>T):Promise<{data:Data; value:T}> {
  await delay();
  const commit=()=>{
    const data=structuredClone(readData());
    const value=change(data);
    localStorage.setItem(storageKey,JSON.stringify(data));
    return {data,value};
  };
  return typeof window !== "undefined" && navigator.locks ? navigator.locks.request(storageKey,commit) : commit();
}
const accounts:Record<string,string>={admin:"admin123",waiter:"waiter123",chef:"chef123"};
export async function login(username:string,password:string):Promise<Employee> {
  await delay(350);
  const employee=readData().employees.find(e=>e.active&&e.username.toLowerCase()===username.toLowerCase());
  requireThat(employee&&Object.hasOwn(accounts,employee.id)&&accounts[employee.id]===password,"የተጠቃሚ ስም ወይም የይለፍ ቃል ተሳስቷል።");
  return employee;
}
