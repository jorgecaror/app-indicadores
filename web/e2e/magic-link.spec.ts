import { expect, test } from '@playwright/test'

const MAILPIT = process.env.MAILPIT_URL ?? 'http://127.0.0.1:54324'
const EMAIL = 'lector.norte@example.com'

/** Extrae el enlace de acceso del último correo enviado a EMAIL (Mailpit). */
async function magicLinkFor(email: string): Promise<string> {
  for (let i = 0; i < 30; i++) {
    const res = await fetch(`${MAILPIT}/api/v1/search?query=to:${encodeURIComponent(email)}`)
    const { messages } = (await res.json()) as { messages?: { ID: string }[] }
    if (messages?.[0]) {
      const msg = (await (await fetch(`${MAILPIT}/api/v1/message/${messages[0].ID}`)).json()) as {
        HTML: string
      }
      const href = msg.HTML.match(/href="([^"]+\/auth\/v1\/verify[^"]+)"/)?.[1]
      if (href) return href.replace(/&amp;/g, '&')
    }
    await new Promise((r) => setTimeout(r, 500))
  }
  throw new Error(`No llegó el enlace para ${email}`)
}

test('el enlace funciona abierto en otro navegador y es de un solo uso', async ({ browser }) => {
  await fetch(`${MAILPIT}/api/v1/messages`, { method: 'DELETE' })

  // Navegador A: solicita el acceso
  const a = await browser.newContext()
  const pageA = await a.newPage()
  await pageA.goto('/login')
  await pageA.getByLabel('Correo electrónico').fill(EMAIL)
  await pageA.getByRole('button', { name: 'Enviar código de acceso' }).click()
  await expect(pageA.getByText('enlace de acceso')).toBeVisible()
  const link = await magicLinkFor(EMAIL)

  // Navegador B (sin almacenamiento compartido): abre el enlace del correo
  const b = await browser.newContext()
  const pageB = await b.newPage()
  await pageB.goto(link)
  await expect(pageB.getByRole('navigation', { name: 'Navegación principal' })).toBeVisible()

  // Reutilizar el enlace: mensaje claro en español
  const c = await browser.newContext()
  const pageC = await c.newPage()
  await pageC.goto(link)
  await expect(pageC.getByText(/ya fue usado o expiró/)).toBeVisible()

  await Promise.all([a.close(), b.close(), c.close()])
})
