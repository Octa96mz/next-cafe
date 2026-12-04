import React from "react";
import OrderSidebar from "../../components/order/OrderSidebar";
import OrderSummary from "@/components/order/OrderSummary";
import ToastNotification from "@/components/ui/ToastNotification";

export const dynamic = "force-dynamic"

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>){
    return(
        <>
            <div className="md:flex">

              <OrderSidebar />  
            
        
            <main className="md:flex-1 md:h-screen md:overflow-y-scroll">
                {children}
            </main>
            <OrderSummary />
            </div>

            <ToastNotification />
        </>

    )
} 