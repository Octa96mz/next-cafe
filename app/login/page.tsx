import { loginAdmin, loginDemo } from "@/actions/auth-actions"
import Heading from "@/components/ui/Heading"
import { isDemoLoginEnabled } from "@/src/lib/session"

export const dynamic = "force-dynamic"

export default async function LoginPage({
    searchParams,
}: {
    searchParams: Promise<{ error?: string }>
}) {
    const { error } = await searchParams

    return (
        <main className="max-w-md mx-auto p-5 space-y-8">
            <Heading>Acceso al panel</Heading>

            {error && <p role="alert" className="text-center text-red-600">No se pudo iniciar sesión</p>}

            <form action={loginAdmin} className="space-y-3 bg-white p-5 rounded-md shadow-md">
                <label className="text-slate-800 block" htmlFor="password">Contraseña de administrador:</label>
                <input
                    id="password"
                    name="password"
                    type="password"
                    required
                    autoComplete="current-password"
                    className="block w-full p-3 bg-slate-100"
                />
                <button type="submit" className="bg-indigo-600 hover:bg-indigo-800 text-white w-full p-3 uppercase font-bold cursor-pointer">
                    Entrar
                </button>
            </form>

            {isDemoLoginEnabled() && (
                <form action={loginDemo}>
                    <button type="submit" className="bg-amber-400 w-full p-3 uppercase font-bold cursor-pointer">
                        Entrar como visitante
                    </button>
                </form>
            )}
        </main>
    )
}
