import { useState } from 'react'
import { isCreatorCode, normalizeCode, parseOwnerCode, saveCreatorKey, saveOwnerSecret } from '../lib/local'
import { supabase } from '../lib/supabase'

/** Pide el código del dueño, lo guarda en este navegador y avisa de qué árbol es. */
export function OwnerCodeForm({ onOpen, button = 'Abrir mi árbol' }: { onOpen: (slug: string, secret: string) => void; button?: string }) {
  const [code, setCode] = useState('')
  const [err, setErr] = useState<string | null>(null)
  const [ok, setOk] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const enter = async () => {
    setErr(null); setOk(null)
    if (isCreatorCode(code)) {
      saveCreatorKey(code.trim().toLowerCase()); setCode('')
      return setOk('Modo creador activado en este navegador. Tus árboles muestran sus regalos desde ya.')
    }
    // Enlace privado o código viejo (nombre-clave larga).
    const c = parseOwnerCode(code)
    if (c) { saveOwnerSecret(c.slug, c.secret); return onOpen(c.slug, c.secret) }
    const n = normalizeCode(code)
    if (n.length !== 12) return setErr('El código tiene 12 letras y números, como K7QM-4XPA-93TD.')
    setBusy(true)
    const { data, error } = await supabase.rpc('find_tree_by_code', { p_code: n })
    setBusy(false)
    const t = data as { slug: string; secret: string } | null
    if (error || !t) return setErr('No encontramos un árbol con ese código. Revísalo.')
    saveOwnerSecret(t.slug, t.secret)
    onOpen(t.slug, t.secret)
  }
  return (
    <form className="code-form" onSubmit={(e) => { e.preventDefault(); enter() }}>
      <input className="code-input" value={code} onChange={(e) => { setCode(e.target.value); setErr(null) }} placeholder="K7QM-4XPA-93TD"
        autoCapitalize="characters" autoCorrect="off" autoComplete="off" spellCheck={false} aria-label="Tu código" />
      {err && <p className="error">{err}</p>}
      {ok && <p className="ok">{ok}</p>}
      <button className="ghost" type="submit" disabled={busy || !code.trim()}>{busy ? 'Buscando…' : button}</button>
    </form>
  )
}
