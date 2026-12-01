import { expect, test } from '@playwright/test'
import { login } from './helpers.ts'

test.describe('Editor de barrio', () => {
  test('ingresa datos solo de su barrio y ve informes', async ({ page }) => {
    await login(page, 'editor.norte@example.com')

    // Sin menú de administración
    await expect(page.getByRole('link', { name: 'Auditoría' })).toHaveCount(0)

    // Ingreso de datos: solo su barrio disponible
    await page.getByRole('link', { name: 'Ingreso de datos' }).click()
    const ward = page.getByLabel('Barrio')
    await expect(ward.locator('option')).toHaveText(['Barrio Norte'])

    // Editar una celda del periodo actual
    const cell = page.getByLabel(/^Asistencia a clase, Sem\./).last()
    const next = String((Number(await cell.inputValue()) || 0) + 1)
    await cell.fill(next)
    await cell.press('Enter')
    await expect(page.getByText('Guardado').first()).toBeVisible()

    // Valor inválido muestra validación sin guardar
    await cell.fill('2,5')
    await cell.press('Enter')
    await expect(page.getByText('Solo enteros')).toBeVisible()

    // Informes con gráfico
    await page.getByRole('link', { name: 'Informes' }).click()
    // Un gráfico por indicador (small multiples)
    await expect(page.getByRole('img', { name: 'Gráfico: Asistencia a clase' })).toBeVisible()
  })
})

test.describe('Administrador', () => {
  test('ve auditoría con el cambio del editor y exporta Excel', async ({ page }) => {
    await login(page, 'admin@example.com')
    await page.getByRole('link', { name: 'Auditoría' }).click()
    await page.getByLabel('Usuario (correo)').fill('editor.norte')
    await expect(page.getByRole('cell', { name: 'editor.norte@example.com' }).first()).toBeVisible()

    const download = page.waitForEvent('download')
    await page.getByRole('button', { name: 'Exportar Excel' }).click()
    expect((await download).suggestedFilename()).toMatch(/^auditoria-.*\.xlsx$/)
  })

  test('no puede editar al administrador general', async ({ page }) => {
    await login(page, 'admin@example.com')
    await page.getByRole('link', { name: 'Usuarios' }).click()
    const row = page.getByRole('row', { name: /superadmin@example.com/ })
    await expect(row).toBeVisible()
    await expect(row.getByRole('button', { name: 'Editar' })).toHaveCount(0)
  })

  test('las pantallas de administración cargan', async ({ page }) => {
    await login(page, 'admin@example.com')
    for (const [link, heading] of [
      ['Barrios y organizaciones', 'Barrios y organizaciones'],
      ['Indicadores', 'Indicadores'],
      ['Metas', 'Metas'],
      ['Gráficos', 'Gráficos'],
      ['Tableros', 'Tableros'],
      ['Configuración', 'Configuración'],
    ] as const) {
      await page.getByRole('link', { name: link, exact: true }).click()
      await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible()
    }
    // Inicio con tablero predeterminado
    await page.getByRole('link', { name: 'Inicio' }).click()
    await expect(page.getByText('Asistencia sacramental mensual')).toBeVisible()
  })
})
