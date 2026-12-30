
import { useEffect, useState } from 'react'
import {
  getTvContent,
  createTvContent,
  updateTvContent,
  deleteTvContent
} from '../../services/tvService.js'

const EMPTY = {
  titulo: '',
  subtitulo: '',
  tipo: 'texto',
  url_media: '',
  color_fondo: '#38251D',
  color_texto: '#FFF4DF',
  duracion_seg: 10,
  orden: 0,
  inicio_utc: '',
  fin_utc: '',
  activo: true
}

function toLocalInput(value) {
  if (!value) return ''

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''

  const local = new Date(
    date.getTime() - date.getTimezoneOffset() * 60000
  )

  return local.toISOString().slice(0, 16)
}

function toUtc(value) {
  return value ? new Date(value).toISOString() : null
}

function normalizeError(err) {
  return err.response?.data?.error ||
    err.error ||
    'Ocurrió un error'
}

export default function TvPanel() {
  const [items, setItems] = useState([])
  const [form, setForm] = useState(EMPTY)
  const [editingId, setEditingId] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  async function load() {
    setLoading(true)

    try {
      const data = await getTvContent()
      setItems(data)
      setError('')
    } catch (err) {
      setError(normalizeError(err))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  function reset() {
    setEditingId(null)
    setForm({ ...EMPTY })
  }

  function edit(item) {
    setEditingId(item.id)

    setForm({
      titulo: item.titulo,
      subtitulo: item.subtitulo || '',
      tipo: item.tipo,
      url_media: item.url_media || '',
      color_fondo: item.color_fondo,
      color_texto: item.color_texto,
      duracion_seg: item.duracion_seg,
      orden: item.orden,
      inicio_utc: toLocalInput(item.inicio_utc),
      fin_utc: toLocalInput(item.fin_utc),
      activo: Boolean(item.activo)
    })

    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  async function save(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    setMessage('')

    try {
      const payload = {
        titulo: form.titulo.trim(),
        subtitulo: form.subtitulo.trim() || null,
        tipo: form.tipo,
        url_media:
          form.tipo === 'texto'
            ? null
            : form.url_media.trim() || null,
        color_fondo: form.color_fondo,
        color_texto: form.color_texto,
        duracion_seg: Number(form.duracion_seg),
        orden: Number(form.orden),
        inicio_utc: toUtc(form.inicio_utc),
        fin_utc: toUtc(form.fin_utc),
        activo: form.activo
      }

      if (payload.inicio_utc && payload.fin_utc &&
          payload.fin_utc <= payload.inicio_utc) {
        throw new Error('La fecha final debe ser posterior a la inicial')
      }

      if (editingId) {
        await updateTvContent(editingId, payload)
      } else {
        await createTvContent(payload)
      }

      reset()
      await load()
      setMessage('Anuncio guardado correctamente')
    } catch (err) {
      setError(err.message || normalizeError(err))
    } finally {
      setSaving(false)
    }
  }

  async function toggle(item) {
    try {
      setError('')
      await updateTvContent(item.id, {
        activo: !item.activo
      })
      await load()
    } catch (err) {
      setError(normalizeError(err))
    }
  }

  async function deactivate(item) {
    if (!window.confirm(`¿Desactivar "${item.titulo}"?`)) return

    try {
      setError('')
      await deleteTvContent(item.id)
      await load()
      setMessage('Anuncio desactivado')
    } catch (err) {
      setError(normalizeError(err))
    }
  }

  return (
    <div className="space-y-6">

      {/* FORMULARIO */}
      <section className="rounded-2xl border border-wheat/40 bg-cream p-6 shadow-lg">
        <h2 className="font-display text-2xl font-bold text-espresso">
          {editingId ? 'Editar anuncio' : 'Nuevo anuncio Smart TV'}
        </h2>

        <p className="mt-2 text-sm text-roast/70">
          Administra el contenido que se reproducirá en Breadest TV.
        </p>

        {error && (
          <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
            {error}
          </p>
        )}

        {message && (
          <p className="mt-4 rounded-lg bg-green-50 p-3 text-sm text-green-800">
            {message}
          </p>
        )}

        <form onSubmit={save} className="mt-6 space-y-5">
          <div className="grid gap-4 md:grid-cols-2">
            <label className="space-y-2 text-sm text-espresso">
              <span>Título</span>
              <input
                required
                maxLength={150}
                value={form.titulo}
                onChange={e => setForm({
                  ...form,
                  titulo: e.target.value
                })}
                className="w-full rounded-lg border border-wheat bg-white p-3"
                placeholder="Ej. Promoción de Navidad"
              />
            </label>

            <label className="space-y-2 text-sm text-espresso">
              <span>Tipo de contenido</span>
              <select
                value={form.tipo}
                onChange={e => setForm({
                  ...form,
                  tipo: e.target.value
                })}
                className="w-full rounded-lg border border-wheat bg-white p-3"
              >
                <option value="texto">Diseño con texto</option>
                <option value="imagen">Imagen</option>
                <option value="video">Video</option>
              </select>
            </label>
          </div>

          <label className="block space-y-2 text-sm text-espresso">
            <span>Subtítulo o descripción</span>
            <textarea
              rows={2}
              maxLength={500}
              value={form.subtitulo}
              onChange={e => setForm({
                ...form,
                subtitulo: e.target.value
              })}
              className="w-full rounded-lg border border-wheat bg-white p-3"
              placeholder="Ej. 2x1 en croissants"
            />
          </label>

          {form.tipo !== 'texto' && (
            <label className="block space-y-2 text-sm text-espresso">
              <span>URL del archivo multimedia (HTTPS)</span>
              <input
                type="url"
                required
                maxLength={1000}
                value={form.url_media}
                onChange={e => setForm({
                  ...form,
                  url_media: e.target.value
                })}
                className="w-full rounded-lg border border-wheat bg-white p-3"
                placeholder="https://..."
              />
            </label>
          )}

          <div className="grid gap-4 md:grid-cols-2">
            <label className="space-y-2 text-sm text-espresso">
              <span>Color de fondo</span>
              <input
                type="color"
                value={form.color_fondo}
                onChange={e => setForm({
                  ...form,
                  color_fondo: e.target.value
                })}
                className="h-12 w-full cursor-pointer rounded-lg border border-wheat"
              />
            </label>

            <label className="space-y-2 text-sm text-espresso">
              <span>Color de texto</span>
              <input
                type="color"
                value={form.color_texto}
                onChange={e => setForm({
                  ...form,
                  color_texto: e.target.value
                })}
                className="h-12 w-full cursor-pointer rounded-lg border border-wheat"
              />
            </label>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <label className="space-y-2 text-sm text-espresso">
              <span>Inicio de publicación</span>
              <input
                type="datetime-local"
                value={form.inicio_utc}
                onChange={e => setForm({
                  ...form,
                  inicio_utc: e.target.value
                })}
                className="w-full rounded-lg border border-wheat bg-white p-3"
              />
            </label>

            <label className="space-y-2 text-sm text-espresso">
              <span>Fin de publicación</span>
              <input
                type="datetime-local"
                value={form.fin_utc}
                onChange={e => setForm({
                  ...form,
                  fin_utc: e.target.value
                })}
                className="w-full rounded-lg border border-wheat bg-white p-3"
              />
            </label>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <label className="space-y-2 text-sm text-espresso">
              <span>Duración en segundos</span>
              <input
                type="number"
                min={3}
                max={300}
                required
                value={form.duracion_seg}
                onChange={e => setForm({
                  ...form,
                  duracion_seg: e.target.value
                })}
                className="w-full rounded-lg border border-wheat bg-white p-3"
              />
            </label>

            <label className="space-y-2 text-sm text-espresso">
              <span>Orden de reproducción</span>
              <input
                type="number"
                min={0}
                max={100000}
                required
                value={form.orden}
                onChange={e => setForm({
                  ...form,
                  orden: e.target.value
                })}
                className="w-full rounded-lg border border-wheat bg-white p-3"
              />
            </label>
          </div>

          <label className="flex items-center gap-3 text-sm font-medium text-espresso">
            <input
              type="checkbox"
              checked={form.activo}
              onChange={e => setForm({
                ...form,
                activo: e.target.checked
              })}
            />
            Anuncio habilitado
          </label>

          {/* VISTA PREVIA */}
          <div>
            <p className="mb-3 text-sm font-semibold text-espresso">
              Vista previa aproximada (16:9)
            </p>

            <div
              className="relative flex aspect-video w-full items-center justify-center overflow-hidden rounded-xl"
              style={{
                backgroundColor: form.color_fondo,
                color: form.color_texto
              }}
            >
              {form.tipo === 'imagen' && form.url_media ? (
                <img
                  src={form.url_media}
                  alt="Vista previa"
                  className="absolute inset-0 h-full w-full object-contain"
                />
              ) : form.tipo === 'video' && form.url_media ? (
                <video
                  src={form.url_media}
                  controls
                  muted
                  playsInline
                  className="h-full w-full object-contain"
                />
              ) : (
                <div className="max-w-2xl px-8 text-center">
                  <h3 className="font-display text-2xl font-bold md:text-5xl">
                    {form.titulo || 'Tu promoción'}
                  </h3>
                  <p className="mt-3 text-sm md:text-xl">
                    {form.subtitulo}
                  </p>
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-espresso px-6 py-3 text-sm font-bold text-wheat disabled:opacity-50"
            >
              {saving ? 'Guardando...' : 'Guardar anuncio'}
            </button>

            {editingId && (
              <button
                type="button"
                onClick={reset}
                className="rounded-lg border border-wheat px-5 py-3 text-sm text-espresso"
              >
                Cancelar edición
              </button>
            )}
          </div>
        </form>
      </section>

      {/* ANUNCIOS REGISTRADOS */}
      <section className="rounded-2xl border border-wheat/40 bg-cream p-6 shadow-lg">
        <div className="mb-5 flex items-center justify-between gap-3">
          <h2 className="font-display text-xl font-bold text-espresso">
            Contenido registrado
          </h2>

          <button
            type="button"
            onClick={load}
            className="rounded-lg border border-wheat px-3 py-2 text-xs text-espresso"
          >
            Actualizar
          </button>
        </div>

        {loading ? (
          <p className="text-sm text-roast/70">Cargando contenido...</p>
        ) : items.length === 0 ? (
          <p className="text-sm text-roast/70">
            Todavía no hay anuncios registrados.
          </p>
        ) : (
          <div className="space-y-3">
            {items.map(item => (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-wheat/40 p-4"
              >
                <div>
                  <h3 className="font-semibold text-espresso">
                    {item.titulo}
                  </h3>

                  <p className="mt-1 text-xs text-roast/70">
                    {item.tipo.toUpperCase()}
                    {' · '}Orden: {item.orden}
                    {' · '}{item.duracion_seg}s
                  </p>

                  <p className="mt-1 text-xs text-roast/70">
                    {item.activo ? 'Habilitado' : 'Deshabilitado'}
                  </p>

                  <p className="mt-1 text-xs text-roast/60">
                    {item.inicio_utc
                      ? new Date(item.inicio_utc).toLocaleString('es-MX')
                      : 'Sin fecha inicial'}
                    {' → '}
                    {item.fin_utc
                      ? new Date(item.fin_utc).toLocaleString('es-MX')
                      : 'Sin fecha final'}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => edit(item)}
                    className="rounded-lg bg-wheat/40 px-4 py-2 text-xs font-semibold text-espresso"
                  >
                    Editar
                  </button>

                  <button
                    type="button"
                    onClick={() => toggle(item)}
                    className="rounded-lg bg-espresso px-4 py-2 text-xs font-semibold text-wheat"
                  >
                    {item.activo ? 'Pausar' : 'Activar'}
                  </button>

                  {item.activo && (
                    <button
                      type="button"
                      onClick={() => deactivate(item)}
                      className="rounded-lg bg-red-50 px-4 py-2 text-xs font-semibold text-red-700"
                    >
                      Desactivar
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
