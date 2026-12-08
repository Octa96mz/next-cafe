import ToastNotification from "@/components/ui/ToastNotification";
import AdminSidebar from "@/components/admin/AdminSidebar";
import { ReadOnlyProvider } from "@/components/admin/ReadOnlyContext";
import { logout } from "@/actions/auth-actions";
import { readSession } from "@/src/lib/auth";

export default async function AdminLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    const session = await readSession()

    return (
        <ReadOnlyProvider readOnly={session?.role !== 'admin'}>
            <div className="md:flex">
                <aside className="md:w-72 md:h-screen bg-white">
                    <AdminSidebar />
                    <form action={logout} className="p-5">
                        <button type="submit" className="w-full p-3 uppercase font-bold text-sm text-gray-600 cursor-pointer">
                            Cerrar sesión
                        </button>
                    </form>
                </aside>

                <main className="md:flex-1 md:h-screen md:overflow-y-scroll bg-gray-100 p-5">
                    {session?.role === 'demo' && (
                        <p role="status" className="bg-amber-100 text-amber-900 text-center font-bold p-3 mb-5">
                            Modo demo, solo lectura
                        </p>
                    )}
                    {children}
                </main>
            </div>

            <ToastNotification />
        </ReadOnlyProvider>
    )
}
