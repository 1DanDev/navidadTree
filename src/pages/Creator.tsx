import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Footer } from '../components/Footer'
import { isCreatorCode, myTrees, saveCreatorKey } from '../lib/local'

/** Enlace especial del creador de la app: /creador#k=creador-… (la clave nunca llega al servidor de la página). */
export default function Creator() {
  const [ok, setOk] = useState<boolean | null>(null)
  useEffect(() => {
    const k = decodeURIComponent(location.hash.replace(/^#(k=)?/, ''))
    if (isCreatorCode(k)) { saveCreatorKey(k.trim().toLowerCase()); setOk(true) } else setOk(false)
    history.replaceState(null, '', location.pathname)
  }, [])
  const mine = myTrees()
  return (
    <div className="page dark" style={{ background: 'linear-gradient(#050b16, #0d1b2a 55%, #1b2a44)' }}>
      <header className="top"><h1>Modo creador</h1></header>
      <div className="sheet">
        {ok === null ? null : ok ? (
          <>
            <p className="ok big">Listo, este navegador ya está en modo creador.</p>
            <p className="owner-note">Al abrir tus árboles verás sus regalos desde ya, sin esperar al 25.</p>
            {mine.map((t) => <Link key={t.slug} className="primary big" to={`/t/${t.slug}`}>{t.name ? `El árbol de ${t.name}` : t.slug}</Link>)}
            {!mine.length && <Link className="primary big" to="/">Crear mi árbol</Link>}
          </>
        ) : <p className="error">Este enlace de creador no es válido.</p>}
        <Footer />
      </div>
    </div>
  )
}
