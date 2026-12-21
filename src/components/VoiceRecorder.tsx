import { useEffect, useRef, useState } from 'react'

const MAX_SECONDS = 60

function pickMime() {
  for (const m of ['audio/webm;codecs=opus', 'audio/mp4', 'audio/webm', 'audio/ogg;codecs=opus']) {
    if (typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(m)) return m
  }
  return ''
}

export function VoiceRecorder({ onReady }: { onReady: (b: Blob | null, seconds: number) => void }) {
  const [state, setState] = useState<'idle' | 'rec' | 'done' | 'error'>('idle')
  const [secs, setSecs] = useState(0)
  const [url, setUrl] = useState<string | null>(null)
  const rec = useRef<MediaRecorder | null>(null)
  const timer = useRef<number | undefined>(undefined)
  const startedAt = useRef(0)

  useEffect(() => () => { window.clearInterval(timer.current); rec.current?.stream.getTracks().forEach((t) => t.stop()) }, [])

  const start = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const mime = pickMime()
      const r = new MediaRecorder(stream, { ...(mime ? { mimeType: mime } : {}), audioBitsPerSecond: 32000 })
      const chunks: Blob[] = []
      r.ondataavailable = (e) => e.data.size && chunks.push(e.data)
      r.onstop = () => {
        stream.getTracks().forEach((t) => t.stop())
        const blob = new Blob(chunks, { type: (r.mimeType || 'audio/webm').split(';')[0] })
        setUrl(URL.createObjectURL(blob)); setState('done'); onReady(blob, (Date.now() - startedAt.current) / 1000)
      }
      rec.current = r
      r.start()
      startedAt.current = Date.now()
      setSecs(0); setState('rec'); onReady(null, 0)
      timer.current = window.setInterval(() => setSecs((s) => {
        if (s + 1 >= MAX_SECONDS) stop()
        return s + 1
      }), 1000)
    } catch {
      setState('error')
    }
  }
  const stop = () => { window.clearInterval(timer.current); if (rec.current?.state === 'recording') rec.current.stop() }

  if (state === 'error')
    return (
      <p className="warn">
        No pudimos usar el micrófono. Si abriste esto desde Instagram, toca los tres puntos (⋯) y elige
        "Abrir en el navegador", luego vuelve a intentarlo.
      </p>
    )
  return (
    <div className="voice">
      {state === 'rec' ? (
        <button type="button" className="rec on" onClick={stop}>■ Detener ({MAX_SECONDS - secs}s)</button>
      ) : (
        <button type="button" className="rec" onClick={start}>● {state === 'done' ? 'Grabar de nuevo' : 'Grabar (hasta 60 s)'}</button>
      )}
      {url && state === 'done' && <audio controls src={url} />}
    </div>
  )
}
