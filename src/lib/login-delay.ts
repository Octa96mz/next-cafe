const LOGIN_DELAY_MS = 1000

export function loginDelay() {
    return new Promise<void>(resolve => setTimeout(resolve, LOGIN_DELAY_MS))
}
