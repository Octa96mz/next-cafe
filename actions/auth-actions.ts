"use server"
import { redirect } from "next/navigation"
import { createSession, destroySession } from "@/src/lib/auth"
import { loginDelay } from "@/src/lib/login-delay"
import { isDemoLoginEnabled, passwordMatches } from "@/src/lib/session"

export async function loginAdmin(formData: FormData) {
    await loginDelay()
    const password = formData.get('password')
    if (typeof password !== 'string' || !(await passwordMatches(password))) redirect('/login?error=1')
    if (!(await createSession('admin'))) redirect('/login?error=1')
    redirect('/admin/orders')
}

export async function loginDemo() {
    if (!isDemoLoginEnabled()) redirect('/login?error=1')
    if (!(await createSession('demo'))) redirect('/login?error=1')
    redirect('/admin/orders')
}

export async function logout() {
    await destroySession()
    redirect('/login')
}
