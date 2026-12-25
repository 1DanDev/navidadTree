import { lazy, Suspense, useRef, useState } from 'react'
import { GIFT_SHAPES, RIBBON_COLORS, WRAP_COLORS, WRAP_STYLES, type GiftShape, type WrapStyle } from '../lib/config'
import { savedName, saveName, saveSentGift, visitorId } from '../lib/local'
import { compressPhoto, exportCanvas, extFor, MAX_BYTES } from '../lib/media'
import { PRESET_LABELS, randomPreset, type PresetStyle } from '../lib/presets'
import { supabase } from '../lib/supabase'
import { ColorRow } from './ColorRow'
import { DrawingPad, type DrawingHandle } from './DrawingPad'
import { VoiceRecorder } from './VoiceRecorder'

const GiftPreview = lazy(() => import('./GiftPreview'))

type Kind = 'preset' | 'message' | 'photo' | 'drawing' | 'voice'
// Símbolos de texto (\uFE0E evita que el celular los cambie por emoji).
const KINDS: [Kind, string][] = [['message', '✉\uFE0E Mensaje'], ['preset', '❝\uFE0E Frase'], ['photo', '◉ Foto'], ['drawing', '✎\uFE0E Dibujo'], ['voice', '♪\uFE0E Voz']]

interface Props { slug: string; treeId: string; ownerName: string; mediaOpen: boolean; onClose: () => void; onSent: () => void }

export function GiftDialog({ slug, treeId, ownerName, mediaOpen, onClose, onSent }: Props) {
  const [kind, setKind] = useState<Kind>('message')
  const [name, setName] = useState(savedName())
  const [wrap, setWrap] = useState(WRAP_COLORS[Math.floor(Math.random() * WRAP_COLORS.length)])
  const [wrapStyle, setWrapStyle] = useState<WrapStyle>('solid')
  const [shape, setShape] = useState<GiftShape>('box')
  const [ribbon, setRibbon] = useState('#f4c430')
  const [text, setText] = useState('')
  const [style, setStyle] = useState<PresetStyle>('lindas')
  const [preset, setPreset] = useState(() => randomPreset('lindas'))
  const [photo, setPhoto] = useState<Blob | null>(null)
  const [photoUrl, setPhotoUrl] = useState<string | null>(null)
  const [voice, setVoice] = useState<{ blob: Blob; secs: number } | null>(null)
  const draw = useRef<DrawingHandle>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const media = kind === 'photo' || kind === 'drawing' || kind === 'voice'
  // Tamaño aproximado de la caja para la vista previa (el real se calcula al enviar).
  const previewSize = kind === 'preset' ? 0.15 : kind === 'message' ? 0.2 + 0.8 * Math.min(1, text.trim().length / 400)
    : kind === 'photo' ? 0.6 : kind === 'voice' ? 0.2 + 0.8 * Math.min(1, (voice?.secs ?? 15) / 60) : 0.5
  const label = KINDS.find(([k]) => k === kind)![1]

  const pickPhoto = async (f: File | undefined) => {
    if (!f) return
    setError(null)
    try {
      const b = await compressPhoto(f)
      setPhoto(b); setPhotoUrl(URL.createObjectURL(b))
    } catch (e) { setError((e as Error).message || 'No se pudo leer la foto') }
  }

  const send = async () => {
    setError(null)
    if (!name.trim()) return setError('Escribe tu nombre para que sepa de quién es.')
    let blob: Blob | null = null
    let content: string | null = null
    let size = 0.5 // Tamaño de la caja según cuánto contenido trae (0 a 1).
    if (kind === 'preset') { content = preset; size = 0.15 }
    if (kind === 'message') {
      if (!text.trim()) return setError('Escribe tu mensaje')
      content = text; size = 0.2 + 0.8 * Math.min(1, text.trim().length / 400)
    }
    if (kind === 'photo') { if (!photo) return setError('Elige una foto'); blob = photo; size = 0.6 }
    if (kind === 'drawing') {
      if (draw.current?.isEmpty()) return setError('Dibuja algo primero')
      size = 0.25 + 0.75 * Math.min(1, (draw.current?.inkRatio() ?? 0) * 3)
      try { blob = await exportCanvas(draw.current!.canvas()!) } catch (e) { return setError((e as Error).message) }
    }
    if (kind === 'voice') {
      if (!voice) return setError('Graba tu nota de voz')
      blob = voice.blob; size = 0.2 + 0.8 * Math.min(1, voice.secs / 60)
    }
    if (blob && blob.size > MAX_BYTES) return setError('El archivo es muy pesado (máx. 480 KB). Prueba algo más corto.')

    setBusy(true)
    try {
      let path: string | null = null
      if (blob) {
        const type = blob.type.split(';')[0]
        path = `${treeId}/${crypto.randomUUID()}.${extFor(type)}`
        const up = await supabase.storage.from('gifts').upload(path, blob, { contentType: type, upsert: false })
        if (up.error) throw new Error('No se pudo subir el archivo. Intenta de nuevo.')
      }
      const args = {
        p_slug: slug, p_sender: name.trim().slice(0, 30), p_visitor: visitorId(), p_kind: kind,
        p_text: content, p_media_path: path, p_wrap: wrap,
      }
      let { data: id, error: e } = await supabase.rpc('add_gift', { ...args, p_style: wrapStyle, p_size: size, p_shape: shape, p_ribbon: ribbon })
      // Si la base de datos aún no tiene envolturas y tamaños, guarda el regalo sin ellos.
      if (e && /function|schema cache/i.test(e.message)) ({ data: id, error: e } = await supabase.rpc('add_gift', args))
      if (e) throw new Error(e.message)
      saveName(name.trim())
      if (typeof id === 'string') {
        saveSentGift(slug, id)
        // Aviso navideño al dueño (si lo activó). No esperamos la respuesta.
        supabase.functions.invoke('push', { body: { action: 'notify', gift_id: id } }).catch(() => {})
      }
      onSent()
    } catch (e) {
      setError((e as Error).message)
    } finally { setBusy(false) }
  }

  return (
    <div className="modal-back" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label="Dejar un regalo">
        <button className="close" onClick={onClose} aria-label="Cerrar">×</button>
        <h2>Deja un regalo</h2>
        <p className="sub">En el árbol de {ownerName}. Solo {ownerName} lo podrá abrir.</p>

        <div className="chips kinds" role="tablist">
          {KINDS.map(([k, l]) => {
            const off = !mediaOpen && (k === 'photo' || k === 'drawing' || k === 'voice')
            return <button key={k} role="tab" aria-selected={kind === k} disabled={off} className={kind === k ? 'on' : ''} onClick={() => setKind(k)}>{l}</button>
          })}
        </div>
        {!mediaOpen && <p className="hint">Hoy solo se pueden mandar mensajes y frases (se llenó el espacio de archivos).</p>}

        <div className="gift-body">
          <h4 className="selected-kind">{label}</h4>
          {kind === 'preset' && (
            <div className="preset">
              <div className="chips">
                {(Object.keys(PRESET_LABELS) as PresetStyle[]).map((s) => (
                  <button key={s} className={style === s ? 'on' : ''} onClick={() => { setStyle(s); setPreset(randomPreset(s)) }}>{PRESET_LABELS[s]}</button>
                ))}
              </div>
              <blockquote className="preset-card">{preset}</blockquote>
              <button className="ghost" onClick={() => setPreset(randomPreset(style, preset))}>⟳ No me decido, dame otra</button>
            </div>
          )}
          {kind === 'message' && (
            <label className="field">Tu mensaje
              <textarea value={text} maxLength={500} rows={5} onChange={(e) => setText(e.target.value)} placeholder="Escribe algo bonito (o no)…" />
              <span className="hint">{text.length}/500 · entre más largo, más grande la caja</span>
            </label>
          )}
          {kind === 'photo' && (
            <div className="photo">
              <label className="btn ghost">◉ Elegir foto
                <input type="file" accept="image/*" hidden onChange={(e) => pickPhoto(e.target.files?.[0])} />
              </label>
              {photoUrl && <img src={photoUrl} alt="Vista previa" />}
            </div>
          )}
          {kind === 'drawing' && <DrawingPad ref={draw} />}
          {kind === 'voice' && <VoiceRecorder onReady={(b, secs) => setVoice(b ? { blob: b, secs } : null)} />}
        </div>

        <label className="field">Tu nombre
          <input value={name} maxLength={30} onChange={(e) => setName(e.target.value)} placeholder="¿Quién lo manda?" />
        </label>

        <h4>Forma</h4>
        <Suspense fallback={<div className="gift-preview" />}>
          <GiftPreview color={wrap} style={wrapStyle} size={previewSize} shape={shape} ribbon={ribbon} />
        </Suspense>
        <div className="chips">
          {GIFT_SHAPES.map(([k, l]) => <button key={k} className={shape === k ? 'on' : ''} onClick={() => setShape(k)}>{l}</button>)}
        </div>
        <h4>Envoltura</h4>
        <div className="chips">
          {WRAP_STYLES.map(([s, l]) => <button key={s} className={wrapStyle === s ? 'on' : ''} onClick={() => setWrapStyle(s)}>{l}</button>)}
        </div>
        {wrapStyle !== 'kraft' && <><p className="hint">Color del papel</p><ColorRow colors={WRAP_COLORS} value={wrap} onChange={setWrap} /></>}
        <p className="hint">Color del listón</p>
        <ColorRow colors={RIBBON_COLORS} value={ribbon} onChange={setRibbon} />

        {error && <p className="error">{error}</p>}
        <button className="primary big" disabled={busy} onClick={send}>
          {busy ? 'Envolviendo…' : media ? 'Subir y dejar regalo' : 'Dejar regalo'}
        </button>
      </div>
    </div>
  )
}
