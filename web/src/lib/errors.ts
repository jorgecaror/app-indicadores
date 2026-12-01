// Traduce errores de Supabase/Postgres a mensajes en español para el usuario.
interface PgLikeError {
  message?: string
  code?: string
  details?: string | null
}

const CODE_MESSAGES: Record<string, string> = {
  '42501': 'No tienes permisos para realizar esta acción.',
  '23505': 'Ya existe un registro con esos datos.',
  '23503': 'El registro está relacionado con otros datos y no se puede eliminar o referenciar.',
  PGRST116: 'No se encontró el registro.',
}

export function errorMessage(error: unknown): string {
  if (!error) return 'Error desconocido.'
  if (typeof error === 'string') return error
  const e = error as PgLikeError
  // Errores de reglas de negocio (raise exception con errcode 23514/42501 y mensaje propio en español)
  if (e.code === '23514' && e.message) return e.message
  if (e.code === '42501' && e.message && !e.message.startsWith('new row violates')) {
    return e.message.startsWith('permission denied') ? CODE_MESSAGES['42501']! : e.message
  }
  if (e.code && CODE_MESSAGES[e.code]) return CODE_MESSAGES[e.code]!
  if (e.message) return e.message
  return 'Error inesperado.'
}

/**
 * Lanza si la respuesta de Supabase trae error; devuelve data tipada.
 * Si no hay error, data solo es null en operaciones sin retorno (delete/update sin select).
 */
export function unwrap<T>(result: { data: T | null; error: unknown }): T {
  if (result.error) throw result.error
  return result.data as T
}
