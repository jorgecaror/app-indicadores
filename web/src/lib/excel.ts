// Exportación a Excel en el navegador (ADR-0007). ExcelJS se carga de forma diferida.
export interface ExcelColumn<T> {
  header: string
  key: string
  width?: number
  value: (row: T) => string | number | boolean | Date | null
  numFmt?: string
}

export interface ExcelSheet<T> {
  name: string
  columns: ExcelColumn<T>[]
  rows: T[]
}

export interface ExportOptions {
  fileName: string
  /** Parámetros mostrados en la hoja "Filtros" */
  filters: [string, string][]
  generatedBy?: string
}

/** Tipa una hoja manteniendo la inferencia de filas; permite mezclar hojas de distinto tipo. */
export function defineSheet<T>(sheet: ExcelSheet<T>): ExcelSheet<unknown> {
  return sheet as unknown as ExcelSheet<unknown>
}

export async function exportToExcel(sheets: ExcelSheet<unknown>[], options: ExportOptions) {
  const { default: ExcelJS } = await import('exceljs')
  const workbook = new ExcelJS.Workbook()
  workbook.creator = 'Plataforma de Indicadores'
  workbook.created = new Date()

  for (const sheet of sheets) {
    const ws = workbook.addWorksheet(sheet.name.slice(0, 31), {
      views: [{ state: 'frozen', ySplit: 1 }],
    })
    ws.columns = sheet.columns.map((c) => ({
      header: c.header,
      key: c.key,
      width: c.width ?? 16,
      style: c.numFmt ? { numFmt: c.numFmt } : {},
    }))
    for (const row of sheet.rows) {
      ws.addRow(Object.fromEntries(sheet.columns.map((c) => [c.key, c.value(row)])))
    }
    const header = ws.getRow(1)
    header.font = { bold: true, color: { argb: 'FFFFFFFF' } }
    header.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF2459B8' } }
    ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: sheet.columns.length } }
  }

  const info = workbook.addWorksheet('Filtros')
  info.columns = [
    { header: 'Parámetro', key: 'k', width: 28 },
    { header: 'Valor', key: 'v', width: 80 },
  ]
  info.getRow(1).font = { bold: true }
  info.addRow({ k: 'Generado', v: new Date().toLocaleString('es-CL') })
  if (options.generatedBy) info.addRow({ k: 'Generado por', v: options.generatedBy })
  for (const [k, v] of options.filters) info.addRow({ k, v })

  const buffer = await workbook.xlsx.writeBuffer()
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = options.fileName.endsWith('.xlsx') ? options.fileName : `${options.fileName}.xlsx`
  a.click()
  URL.revokeObjectURL(url)
}
