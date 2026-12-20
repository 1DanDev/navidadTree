import { useRef, useState } from 'react'
import { WRAP_COLORS } from '../lib/config'
import { savedName, saveName, visitorId } from '../lib/local'
import { compressPhoto, exportCanvas, extFor, MAX_BYTES } from '../lib/media'
import { PRESET_LABELS, randomPreset, type PresetStyle } from '../lib/presets'
import { supabase } from '../lib/supabase'
import { ColorRow } from './ColorRow'
import { DrawingPad, type DrawingHandle } from './DrawingPad'
import { VoiceRecorder } from './VoiceRecorder'

type Kind = 'preset' | 'message' | 'photo' | 'drawing' | 'voice'
const KINDS: [Kind, string][] = [['preset', '🎲 Frase'], ['message', '✉️ Mensaje'], ['photo', '📷 Foto'], ['drawing', '🎨 Dibujo'], ['voice', '🎙️ Voz']]

interface Props { slug: string; treeId: string; ownerName: string; mediaOpen: boolean; onClose: () => void; onSent: () => void }

export function GiftDialog({ slug, treeId, ownerName, mediaOpen, onClose, onSent }: Props) {
  const [kind, setKind] = useState<Kind>('preset')
  const [name, setName] = useState(savedName())
  const [wrap, setWrap] = useState(WRAP_COLORS[Math.floor(Math.random() * WRAP_COLORS.length)])
  const [text, setText] = useState('')
  const [style, setStyle] = useState<PresetStyle>('chistoso')
  const [preset, setPreset] = useState(() => randomPreset('chistoso'))
  const [photo, setPhoto] = useState<Blob | null>(null)
  const [photoUrl, setPhotoUrl] = useState<string | null>(null)
  const [voice, setVoice] = useState<Blob | null>(null)
  const draw = useRef<DrawingHandle>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const media = kind === 'photo' || kind === 'drawing' || kind === 'voice'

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
    if (!name.trim()) return setError('Escribe tu nombre para que sepa de quién es 🙂')
    let blob: Blob | null = null
    let content: string | null = null
    if (kind === 'message') { if (!text.trim()) return setError('Escribe tu mensaje'); content = text }
    if (kind === 'preset') content = preset
    if (kind === 'photo') { if (!photo) return setError('Elige una foto'); blob = photo }
    if (kind === 'drawing') {
      if (draw.current?.isEmpty()) return setError('Dibuja algo primero')
      try { blob = await exportCanvas(draw.current!.canvas()!) } catch (e) { return setError((e as Error).message) }
    }
    if (kind === 'voice') { if (!voice) return setError('Graba tu nota de voz'); blob = voice }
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
      const { error: e } = await supabase.rpc('add_gift', {
        p_slug: slug, p_sender: name.trim().slice(0, 30), p_visitor: visitorId(), p_kind: kind,
        p_text: content, p_media_path: path, p_wrap: wrap,
      })
      if (e) throw new Error(e.message)
      saveName(name.trim())
      onSent()
    } catch (e) {
      setError((e as Error).message)
    } finally { setBusy(false) }
  }

  return (
    <div className="modal-back" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label="Dejar un regalo">
        <button className="close" onClick={onClose} aria-label="Cerrar">×</button>
        <h2>Deja un regalo 🎁</h2>
        <p className="sub">En {ownerName}</p>
        <p className="hint">Solo el dueño del árbol lo podrá abrir 🎄</p>

        <label className="field">Tu nombre
          <input value={name} maxLength={30} onChange={(e) => setName(e.target.value)} placeholder="¿Quién lo manda?" />
        </label>

        <div className="chips kinds">
          {KINDS.map(([k, l]) => {
            const off = !mediaOpen && (k === 'photo' || k === 'drawing' || k === 'voice')
            return <button key={k} disabled={off} className={kind === k ? 'on' : ''} onClick={() => setKind(k)}>{l}</button>
          })}
        </div>
        {!mediaOpen && <p className="hint">Hoy solo se pueden mandar mensajes y frases (se llenó el espacio de archivos).</p>}

        <div className="gift-body">
          {kind === 'preset' && (
            <div className="preset">
              <div className="chips">
                {(Object.keys(PRESET_LABELS) as PresetStyle[]).map((s) => (
                  <button key={s} className={style === s ? 'on' : ''} onClick={() => { setStyle(s); setPreset(randomPreset(s)) }}>{PRESET_LABELS[s]}</button>
                ))}
              </div>
              <blockquote className="preset-card">{preset}</blockquote>
              <button className="ghost" onClick={() => setPreset(randomPreset(style, preset))}>🎲 No me decido, dame otra</button>
            </div>
          )}
          {kind === 'message' && (
            <label className="field">Tu mensaje
              <textarea value={text} maxLength={500} rows={5} onChange={(e) => setText(e.target.value)} placeholder="Escribe algo bonito (o no)…" />
              <span className="hint">{text.length}/500</span>
            </label>
          )}
          {kind === 'photo' && (
            <div className="photo">
              <label className="btn ghost">📷 Elegir foto
                <input type="file" accept="image/*" hidden onChange={(e) => pickPhoto(e.target.files?.[0])} />
              </label>
              {photoUrl && <img src={photoUrl} alt="Vista previa" />}
            </div>
          )}
          {kind === 'drawing' && <DrawingPad ref={draw} />}
          {kind === 'voice' && <VoiceRecorder onReady={setVoice} />}
        </div>

        <h4>Color de la envoltura</h4>
        <ColorRow colors={WRAP_COLORS} value={wrap} onChange={setWrap} />

        {error && <p className="error">{error}</p>}
        <button className="primary big" disabled={busy} onClick={send}>
          {busy ? 'Envolviendo…' : media ? 'Subir y dejar regalo 🎁' : 'Dejar regalo 🎁'}
        </button>
      </div>
    </div>
  )
}
