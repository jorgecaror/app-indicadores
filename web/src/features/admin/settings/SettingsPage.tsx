import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Alert, Button, Card, Field, Input, Loading, PageHeader, Select } from '@/components/ui'
import { errorMessage, unwrap } from '@/lib/errors'
import { supabase } from '@/lib/supabase'
import { catalogKeys, useSettings, type AppSettings } from '../../catalog/hooks'

const DAYS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado']

export default function SettingsPage() {
  const { data, isPending } = useSettings()
  if (isPending || !data) return <Loading />
  return <SettingsForm initial={data} />
}

function SettingsForm({ initial }: { initial: AppSettings }) {
  const queryClient = useQueryClient()
  const [form, setForm] = useState<AppSettings>(initial)
  const [saved, setSaved] = useState(false)

  const save = useMutation({
    mutationFn: async (s: AppSettings) => {
      unwrap(
        await supabase.from('app_settings').upsert([
          {
            key: 'week_start',
            value: s.week_start,
            description: 'Día de inicio de semana (0 = domingo ... 6 = sábado)',
          },
          { key: 'timezone', value: s.timezone, description: 'Zona horaria para mostrar fechas' },
          {
            key: 'stake_display_name',
            value: s.stake_display_name,
            description: 'Nombre visible en la aplicación',
          },
        ]),
      )
    },
    onSuccess: async () => {
      setSaved(true)
      await queryClient.invalidateQueries({ queryKey: catalogKeys.settings })
    },
  })

  return (
    <>
      <PageHeader title="Configuración" description="Parámetros generales de la plataforma." />
      <Card className="max-w-xl">
        <div className="space-y-4">
          {save.error && <Alert>{errorMessage(save.error)}</Alert>}
          {saved && !save.isPending && <Alert variant="success">Configuración guardada.</Alert>}
          <Field label="Nombre de la estaca" htmlFor="s-name">
            <Input
              id="s-name"
              value={form.stake_display_name}
              onChange={(e) => setForm({ ...form, stake_display_name: e.target.value })}
            />
          </Field>
          <Field
            label="Inicio de semana"
            htmlFor="s-week"
            hint="Afecta cómo se agrupan los datos semanales. Cambiarlo con datos existentes puede desalinear semanas ya registradas."
          >
            <Select
              id="s-week"
              value={form.week_start}
              onChange={(e) => setForm({ ...form, week_start: Number(e.target.value) })}
            >
              {DAYS.map((d, i) => (
                <option key={d} value={i}>
                  {d}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Zona horaria" htmlFor="s-tz">
            <Input
              id="s-tz"
              value={form.timezone}
              onChange={(e) => setForm({ ...form, timezone: e.target.value })}
            />
          </Field>
          <Button
            onClick={() => {
              setSaved(false)
              save.mutate(form)
            }}
            loading={save.isPending}
          >
            Guardar
          </Button>
        </div>
      </Card>
    </>
  )
}
