import { lazy, Suspense, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Customizer } from '../components/Customizer'
import { Footer } from '../components/Footer'
import { DEFAULT_CONFIG, skyFor, type TreeConfig } from '../lib/config'
import { myTrees, saveOwnerSecret } from '../lib/local'
import { supabase } from '../lib/supabase'
import { userTz } from '../lib/time'

const TreeScene = lazy(() => import('../three/TreeScene'))

export default function Home() {
  const [cfg, setCfg] = useState<TreeConfig>(DEFAULT_CONFIG)
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const nav = useNavigate()
  const mine = myTrees()
  const sky = skyFor(cfg.bg)

  const create = async () => {
    if (!name.trim()) return setError('Escribe tu nombre para tu árbol')
    setBusy(true); setError(null)
    const { data, error: e } = await supabase.rpc('create_tree', { p_name: name.trim().slice(0, 40), p_config: cfg, p_tz: userTz() })
    setBusy(false)
    if (e || !data) return setError('No se pudo crear el árbol. Intenta otra vez.')
    const { slug, secret } = data as { slug: string; secret: string }
    saveOwnerSecret(slug, secret)
    nav(`/t/${slug}?nuevo=1`)
  }

  return (
    <div className={'page ' + (sky.light ? 'light' : 'dark')} style={{ background: sky.css }}>
      <header className="top">
        <h1>Árbol Navideño</h1>
        <p className="brand">proyecto Danidad · by Richi</p>
        <p>Arma tu pino, compártelo en tus historias y recibe regalos que se abren el 25.</p>
      </header>
      <div className="stage">
        <Suspense fallback={<div className="loading">Cargando pino…</div>}>
          <TreeScene cfg={cfg} seed="preview" />
        </Suspense>
      </div>
      <div className="sheet">
        <Customizer cfg={cfg} onChange={setCfg} />
        <label className="field">Tu nombre
          <div className="prefixed"><span>El árbol de</span>
            <input value={name} maxLength={30} onChange={(e) => setName(e.target.value)} placeholder="Dani" /></div>
        </label>
        {error && <p className="error">{error}</p>}
        <button className="primary big" disabled={busy} onClick={create}>{busy ? 'Plantando…' : 'Crear mi árbol'}</button>
        {mine.length > 0 && (
          <p className="hint">Tus árboles: {mine.map((s) => <a key={s} href={`/t/${s}`}>{s}</a>).reduce<React.ReactNode[]>((a, el, i) => (i ? [...a, ' · ', el] : [el]), [])}</p>
        )}
        <Footer />
      </div>
    </div>
  )
}
