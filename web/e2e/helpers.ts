import { expect, type Page } from '@playwright/test'

const MAILPIT = process.env.MAILPIT_URL ?? 'http://127.0.0.1:54324'

/** Obtiene el código OTP más reciente enviado a `email` desde Mailpit (Supabase local). */
async function otpFor(email: string): Promise<string> {
  for (let i = 0; i < 30; i++) {
    const res = await fetch(`${MAILPIT}/api/v1/search?query=to:${encodeURIComponent(email)}`)
    const { messages } = (await res.json()) as { messages?: { ID: string }[] }
    if (messages?.[0]) {
      const msg = (await (await fetch(`${MAILPIT}/api/v1/message/${messages[0].ID}`)).json()) as {
        Text: string
      }
      const match = msg.Text.match(/\b(\d{6})\b/)
      if (match) return match[1]!
    }
    await new Promise((r) => setTimeout(r, 500))
  }
  throw new Error(`No llegó el código para ${email}`)
}

export async function login(page: Page, email: string) {
  await fetch(`${MAILPIT}/api/v1/messages`, { method: 'DELETE' })
  await page.goto('/login')
  await page.getByLabel('Correo electrónico').fill(email)
  await page.getByRole('button', { name: 'Enviar código de acceso' }).click()
  await expect(page.getByLabel('Código (opcional)')).toBeVisible()
  await page.getByLabel('Código (opcional)').fill(await otpFor(email))
  await page.getByRole('button', { name: 'Ingresar' }).click()
  await expect(page.getByRole('navigation', { name: 'Navegación principal' })).toBeVisible()
}
