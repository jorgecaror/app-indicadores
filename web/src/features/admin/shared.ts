import { useMutation, useQueryClient, type QueryKey } from '@tanstack/react-query'
import { unwrap } from '@/lib/errors'
import { supabase } from '@/lib/supabase'
import type { Database } from '@/types/database'

type TableName = keyof Database['public']['Tables']
type Insert<T extends TableName> = Database['public']['Tables'][T]['Insert']

/**
 * Guardar (insert/update por id) y eliminar filas de una tabla, invalidando las
 * consultas indicadas. La autorización la impone RLS en la BD.
 */
export function useTableMutations<T extends TableName>(table: T, invalidate: QueryKey[]) {
  const queryClient = useQueryClient()
  const onSuccess = () =>
    Promise.all(invalidate.map((queryKey) => queryClient.invalidateQueries({ queryKey })))

  const save = useMutation({
    mutationFn: async ({ id, values }: { id?: string; values: Insert<T> }) => {
      // El cliente tipado no infiere bien tablas genéricas: se usa un cliente sin tipos aquí.
      const client = supabase as unknown as { from: (t: string) => any }
      if (id) {
        const rows = unwrap(
          await client.from(table).update(values).eq('id', id).select('id'),
        ) as unknown[]
        if (rows.length === 0) throw { code: '42501' }
        return id
      }
      const row = unwrap(await client.from(table).insert(values).select('id').single()) as {
        id: string
      }
      return row.id
    },
    onSuccess,
  })

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const client = supabase as unknown as { from: (t: string) => any }
      const rows = unwrap(await client.from(table).delete().eq('id', id).select('id')) as unknown[]
      if (rows.length === 0) throw { code: '42501' }
    },
    onSuccess,
  })

  return { save, remove }
}

/** Convierte strings vacíos en null (inputs de formulario → columnas opcionales). */
export function emptyToNull<T extends Record<string, unknown>>(obj: T): T {
  return Object.fromEntries(Object.entries(obj).map(([k, v]) => [k, v === '' ? null : v])) as T
}
