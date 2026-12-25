import { useEffect, useState } from 'react'
import { disablePush, enablePush, pushState, type PushState } from '../lib/push'

/** Botón del dueño para recibir un aviso navideño cada vez que le dejan un regalo. */
export function PushToggle({ slug, secret, onToast }: { slug: string; secret: string; onToast: (t: string) => void }) {
  const [state, setState] = useState<PushState | null>(null)
  const [busy, setBusy] = useState(false)
  useEffect(() => { pushState().then(setState).catch(() => setState('unsupported')) }, [])
  if (!state || state === 'unsupported') return null

  if (state === 'ios-install') return (
    <details className="owner-link push-hint">
      <summary>🔔 Avisarme cuando llegue un regalo</summary>
      <p className="hint">En iPhone los avisos solo funcionan desde la pantalla de inicio: toca Compartir ⎋ → "Agregar a inicio", abre Danidad desde ese ícono, escribe tu código y activa los avisos ahí.</p>
    </details>
  )
  if (state === 'denied') return <p className="hint push-hint">🔕 Bloqueaste los avisos de esta página. Puedes permitirlos en los ajustes del navegador.</p>

  const toggle = async () => {
    setBusy(true)
    try {
      const next = state === 'on' ? await disablePush() : await enablePush(slug, secret)
      setState(next)
      if (next === 'on') onToast('¡Listo! Te avisaremos con cada regalo 🎄')
      else if (next === 'denied') onToast('El navegador bloqueó los avisos.')
    } catch (e) { onToast((e as Error).message) } finally { setBusy(false) }
  }
  return (
    <button className={'ghost push-toggle' + (state === 'on' ? ' on' : '')} onClick={toggle} disabled={busy} aria-pressed={state === 'on'}>
      {state === 'on' ? '🔔 Avisos activados · desactivar' : '🔔 Avisarme cuando llegue un regalo'}
    </button>
  )
}
