import { lazy, Suspense, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Customizer } from '../components/Customizer'
import { Footer } from '../components/Footer'
import { DEFAULT_CONFIG, skyFor, type TreeConfig } from '../lib/config'
import { myTrees, saveOwnerSecret } from '../lib/local'
import { OwnerCodeForm } from '../components/OwnerCodeForm'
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
    nav(`/${slug}?nuevo=1`)
  }

  return (
    <div className={'page ' + (sky.light ? 'light' : 'dark')} style={{ background: sky.css }}>
      <header className="top">
        <h1>Árbol Navideño</h1>
        <p>Arma tu pino, compártelo en tus historias y recibe regalos que se abren el 25.</p>
      </header>
      <div className="stage">
        <Suspense fallback={<div className="loading">Cargando pino…</div>}>
          <TreeScene cfg={cfg} seed="preview" />
        </Suspense>
      </div>
      <div className="sheet">
        {mine.length > 0 && (
          <div className="my-trees">
            <h4>Mis árboles</h4>
            {mine.map((t) => <a key={t.slug} className="ghost" href={`/${t.slug}`}>{t.name ? `El árbol de ${t.name}` : t.slug} →</a>)}
          </div>
        )}
        <Customizer cfg={cfg} onChange={setCfg} />
        <label className="field">Tu nombre
          <div className="prefixed"><span>El árbol de</span>
            <input value={name} maxLength={30} onChange={(e) => setName(e.target.value)} placeholder="Dani" /></div>
        </label>
        {error && <p className="error">{error}</p>}
        <button className="primary big" disabled={busy} onClick={create}>{busy ? 'Plantando…' : 'Crear mi árbol'}</button>
        <details className="owner-link">
          <summary>¿Ya creaste tu árbol? Ingresa tu código</summary>
          <p className="hint">Escribe el código que te dimos al crear tu árbol para ver tus regalos en este navegador.</p>
          <OwnerCodeForm onOpen={(slug) => nav(`/${slug}`)} />
        </details>
        <Footer />
      </div>
    </div>
  )
}
