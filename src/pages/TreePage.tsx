import { lazy, Suspense, useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Countdown } from '../components/Countdown'
import { Customizer } from '../components/Customizer'
import { Footer } from '../components/Footer'
import { GiftDialog } from '../components/GiftDialog'
import { OwnerGift, type FullGift } from '../components/OwnerGift'
import { ShareSheet } from '../components/ShareSheet'
import { KeySheet } from '../components/KeySheet'
import { OwnerCodeForm } from '../components/OwnerCodeForm'
import { PushToggle } from '../components/PushToggle'
import { normalizeConfig, ownerName, skyFor, type TreeConfig } from '../lib/config'
import { creatorKey, formatCode, getOwnerSecret, isShortCode, markClaimed, removeOwnerSecret, removeSentGift, saveOwnerSecret, saveSentGift, sentGifts, visitorId, saveTreeName, wasClaimed } from '../lib/local'
import { msUntilChristmas } from '../lib/time'
import { copyText } from '../lib/share'
import { supabase } from '../lib/supabase'

const TreeScene = lazy(() => import('../three/TreeScene'))

interface PublicGift { id: string; sender_name: string; kind: string; wrap_color: string; created_at: string; shown?: boolean }
interface PublicTree { id: string; slug: string; name: string; config: unknown; tz: string; media_open: boolean; gifts: PublicGift[] }

export default function TreePage() {
  const { slug = '' } = useParams()
  const [params, setParams] = useSearchParams()
  const [tree, setTree] = useState<PublicTree | null>(null)
  const [cfg, setCfg] = useState<TreeConfig | null>(null)
  const [missing, setMissing] = useState(false)
  const [secret, setSecret] = useState<string | null>(() => getOwnerSecret(slug))
  const [ownerGifts, setOwnerGifts] = useState<FullGift[]>([])
  const [giftOpen, setGiftOpen] = useState(false)
  const [sent, setSent] = useState(false)
  const [keyOpen, setKeyOpen] = useState(params.get('nuevo') === '1')
  const [share, setShare] = useState(false)
  const [opened, setOpened] = useState<FullGift | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [editing, setEditing] = useState(false)
  const [listOpen, setListOpen] = useState(false)
  const [shownGift, setShownGift] = useState<FullGift | null>(null)
  const [mine, setMine] = useState<string[]>(() => sentGifts(slug))
  const [confirmDel, setConfirmDel] = useState<string | null>(null)
  const isOwner = !!secret
  const nav = useNavigate()

  // Enlace privado: /slug#k=clave (o /t/slug#k=clave) → se guarda en este celular y se quita de la barra.
  useEffect(() => {
    const m = location.hash.match(/k=([0-9a-f]{48}|[0-9A-Za-z]{12})(?![0-9A-Za-z])/)
    if (m) { const k = m[1].length === 12 ? m[1].toUpperCase() : m[1]; saveOwnerSecret(slug, k); setSecret(k); history.replaceState(null, '', location.pathname) }
  }, [slug])

  // Regalos que dejó este navegador, también los de antes de guardar la lista aquí.
  useEffect(() => {
    if (!localStorage.getItem('treepass:visitor')) return
    supabase.functions.invoke('owner-gifts', { body: { slug, action: 'mine-ids', visitor: visitorId() } }).then(({ data }) => {
      const ids = (data as { ids?: string[] } | null)?.ids
      if (ids?.length) { ids.forEach((id) => saveSentGift(slug, id)); setMine(sentGifts(slug)) }
    }).catch(() => {})
  }, [slug])

  const load = useCallback(async () => {
    const { data, error } = await supabase.rpc('get_tree', { p_slug: slug })
    if (error || !data) { setMissing(true); return }
    const t = data as PublicTree
    setTree(t); setCfg(normalizeConfig(t.config))
    if (getOwnerSecret(slug)) saveTreeName(slug, ownerName(t.name))
  }, [slug])

  const loadOwner = useCallback(async () => {
    if (!secret) return
    // Creador de la app: marca este árbol para poder ver sus regalos antes del 25.
    const ck = creatorKey()
    if (ck && !wasClaimed(slug)) {
      const { data: ok } = await supabase.rpc('claim_creator', { p_slug: slug, p_secret: secret, p_key: ck })
      if (ok === true) markClaimed(slug)
    }
    const { data, error } = await supabase.functions.invoke('owner-gifts', { body: { slug, secret } })
    if (error) {
      // Clave equivocada (por ejemplo, un código mal copiado): se olvida para no mostrar la vista de dueño.
      const status = (error as { context?: Response }).context?.status
      if (status === 401 || status === 403) { removeOwnerSecret(slug); setSecret(null) }
      setToast('No pudimos verificar que eres el dueño de este árbol.'); return
    }
    setOwnerGifts((data as { gifts: FullGift[] }).gifts)
  }, [slug, secret])

  useEffect(() => { load() }, [load])
  useEffect(() => { loadOwner() }, [loadOwner, tree?.gifts.length])
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(null), 4000); return () => clearTimeout(t) }, [toast])

  if (missing) return (
    <div className="page dark center">
      <h1>Este árbol no existe 🌲</h1>
      <Link className="primary big" to="/">Crea el tuyo</Link>
    </div>
  )
  if (!tree || !cfg) return <div className="page dark center"><div className="loading">Cargando árbol…</div></div>

  const url = `${location.origin}/${tree.slug}`
  const sky = skyFor(cfg.bg)
  const light = sky.light
  const owner = ownerName(tree.name)
  // Lo decide el servidor; sin regalos todavía, se usa la fecha.
  const locked = ownerGifts.length ? ownerGifts.some((g) => g.locked) : msUntilChristmas(tree.tz) > 0 && !wasClaimed(slug)

  const pick = (id: string) => {
    if (isOwner) {
      const g = ownerGifts.find((x) => x.id === id)
      if (g) setOpened(g)
      return
    }
    const g = tree.gifts.find((x) => x.id === id)
    if (g?.shown) return openShown(g.id)
    setToast(`Solo ${owner} puede abrir este regalo.`)
  }

  // Regalo que el dueño decidió mostrar: cualquiera lo puede abrir.
  const openShown = async (id: string) => {
    const { data, error } = await supabase.functions.invoke('owner-gifts', { body: { slug, action: 'shown', gift_id: id } })
    if (error || !data) return setToast('Este regalo es privado.')
    setShownGift((data as { gift: FullGift }).gift)
  }

  const toggleShown = async (g: FullGift, shown: boolean) => {
    const { error } = await supabase.rpc('set_gift_shown', { p_slug: slug, p_secret: secret, p_gift: g.id, p_shown: shown })
    if (error) return setToast(error.message)
    setOpened({ ...g, shown })
    setOwnerGifts((l) => l.map((x) => (x.id === g.id ? { ...x, shown } : x)))
    setToast(shown ? 'Ahora tus visitantes pueden ver este regalo' : 'Este regalo vuelve a ser privado')
    load()
  }

  const saveEdit = async () => {
    const { error } = await supabase.rpc('update_tree', { p_slug: slug, p_secret: secret, p_name: tree.name, p_config: cfg })
    if (error) setToast('No se pudo guardar'); else { setEditing(false); setToast('Árbol guardado'); load() }
  }

  const del = async (id: string) => {
    const { error } = await supabase.functions.invoke('owner-gifts', { body: { slug, secret, action: 'delete', gift_id: id } })
    if (error) setToast('No se pudo borrar'); else { setOpened(null); load() }
  }

  const retract = async (id: string) => {
    if (confirmDel !== id) { setConfirmDel(id); return }
    setConfirmDel(null)
    const { error } = await supabase.functions.invoke('owner-gifts', { body: { slug, action: 'retract', gift_id: id, visitor: visitorId() } })
    if (error) { setToast('No se pudo borrar tu regalo. Intenta otra vez.'); return }
    removeSentGift(slug, id); setMine(sentGifts(slug)); setSent(false)
    setToast('Listo, borramos tu regalo.'); load()
  }
  const openMine = async (id: string) => {
    const { data, error } = await supabase.functions.invoke('owner-gifts', { body: { slug, action: 'mine', gift_id: id, visitor: visitorId() } })
    if (error || !data) return setToast('No pudimos abrir tu regalo.')
    setShownGift((data as { gift: FullGift }).gift)
  }
  const myGifts = tree.gifts.filter((g) => mine.includes(g.id))
  const myList = myGifts.length > 0 && (
    <div className="mine">
      <h4>{myGifts.length === 1 ? 'Tu regalo en este árbol' : 'Tus regalos en este árbol'}</h4>
      <ul>
        {myGifts.map((g) => (
          <li key={g.id}>
            <span className="dot" style={{ background: g.wrap_color }} />
            <span className="who">{kindLabel(g.kind)} · de {g.sender_name}</span>
            <button className="ghost" onClick={() => openMine(g.id)}>Ver</button>
            <button className={'ghost' + (confirmDel === g.id ? ' danger' : '')} onClick={() => retract(g.id)}>{confirmDel === g.id ? '¿Seguro? Borrar' : 'Borrar'}</button>
          </li>
        ))}
      </ul>
    </div>
  )

  return (
    <div className={'page ' + (light ? 'light' : 'dark')} style={{ background: sky.css }}>
      <header className="top">
        <h1>El árbol de {owner}</h1>
        <Countdown tz={tree.tz} />
        <p className="sub">{tree.gifts.length === 0 ? 'Todavía no hay regalos. ¡Deja el primero!' : `${tree.gifts.length} regalo${tree.gifts.length === 1 ? '' : 's'} bajo el árbol`}</p>
      </header>
      <div className="stage">
        <Suspense fallback={<div className="loading">Cargando pino…</div>}>
          <TreeScene cfg={cfg} seed={tree.slug} gifts={tree.gifts} onPickGift={pick} autoRotate={!editing} />
        </Suspense>
      </div>
      <div className="sheet">
        {isOwner ? (
          editing ? (
            <>
              <Customizer cfg={cfg} onChange={setCfg} />
              <div className="row">
                <button className="primary" onClick={saveEdit}>Guardar</button>
                <button className="ghost" onClick={() => { setEditing(false); load() }}>Cancelar</button>
              </div>
            </>
          ) : (
            <>
              <p className="owner-note">{locked ? 'Tus regalos se abren el 25 de diciembre. Mientras, ya puedes ver quién te dejó algo.' : 'Es tu árbol: ya puedes abrir tus regalos.'}</p>
              <button className="primary big" onClick={() => setListOpen(true)}>▣ Ver mis regalos ({tree.gifts.length})</button>
              <button className="ghost big-ghost" onClick={() => setShare(true)}>↗ Compartir en historia</button>
              <PushToggle slug={slug} secret={secret!} onToast={setToast} />
              <div className="row">
                <button className="ghost" onClick={() => setEditing(true)}>✎{'\uFE0E'} Editar árbol</button>
                <button className="ghost" onClick={() => setGiftOpen(true)}>+ Dejarme un regalo</button>
              </div>
              <details className="owner-link">
                <summary>Mi código</summary>
                <p className="hint">Es la llave de tu árbol. Si abres la página en otro navegador o celular, entra a la portada, toca "¿Ya creaste tu árbol?" y escríbelo. No se lo des a nadie.</p>
                {isShortCode(secret!) ? <code className="code big-code">{formatCode(secret!)}</code> : null}
                <button className="ghost" onClick={async () => {
                  await copyText(isShortCode(secret!) ? formatCode(secret!) : `${url}#k=${secret}`)
                  setToast(isShortCode(secret!) ? 'Código copiado. Guárdalo en tus notas.' : 'Enlace privado copiado. Guárdalo en tus notas.')
                }}>{isShortCode(secret!) ? 'Copiar mi código' : 'Copiar mi enlace privado'}</button>
              </details>
            </>
          )
        ) : sent ? (
          <>
            <p className="ok big">¡Tu regalo ya está bajo el árbol!</p>
            <Link className="primary big" to="/">Crea tu propio árbol</Link>
            <button className="ghost" onClick={() => { setSent(false); setGiftOpen(true) }}>Dejar otro regalo</button>
            {myList}
          </>
        ) : (
          <>
            <button className="primary big" onClick={() => setGiftOpen(true)}>+ Dejar un regalo</button>
            {tree.gifts.some((g) => g.shown) && (
              <>
                <h4 className="shown-title">Regalos que {owner} quiso mostrar</h4>
                <ul className="gift-list">
                  {tree.gifts.filter((g) => g.shown).map((g) => (
                    <li key={g.id}><button onClick={() => openShown(g.id)}><span className="dot" style={{ background: g.wrap_color }} />{g.sender_name}<small>{kindLabel(g.kind)}</small></button></li>
                  ))}
                </ul>
              </>
            )}
            {myList}
            <section className="invite" aria-label="Crea tu propio árbol">
              <p className="invite-text">¿Quieres uno? Ya le agregamos gatitos, créalo aquí :))</p>
              <p className="invite-note">También puedes dejar fotos, dibujos y audios.</p>
              <span className="invite-arrow" aria-hidden="true">↓</span>
              <Link className="ghost invite-cta" to="/">Crear mi árbol</Link>
              <details className="owner-link invite-owner">
                <summary>¿Es tu árbol? Ver mi árbol</summary>
                <p className="hint">Escribe el código que te dimos al crearlo. Se guarda en este navegador y ya no te lo vuelve a pedir.</p>
                <OwnerCodeForm button="Ver mi árbol" onOpen={(s, k) => {
                  if (s === slug) { setSecret(k); setToast('Listo, este es tu árbol.') }
                  else nav(`/${s}`)
                }} />
              </details>
            </section>
          </>
        )}
        <Footer />
      </div>

      {giftOpen && (
        <GiftDialog
          slug={tree.slug} treeId={tree.id} ownerName={owner} mediaOpen={tree.media_open}
          onClose={() => setGiftOpen(false)}
          onSent={() => { setGiftOpen(false); setSent(!isOwner); setMine(sentGifts(slug)); load(); if (isOwner) setToast('Regalo agregado') }}
        />
      )}
      {keyOpen && isOwner && <KeySheet secret={secret!} url={url} onClose={() => { setKeyOpen(false); setShare(true) }} />}
      {share && isOwner && (
        <ShareSheet url={url} owner={owner} cfg={cfg} gifts={tree.gifts} tz={tree.tz}
          onClose={() => { setShare(false); if (params.get('nuevo')) setParams({}, { replace: true }) }} />
      )}
      {listOpen && (
        <div className="modal-back" onClick={() => setListOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label="Mis regalos">
            <button className="close" onClick={() => setListOpen(false)} aria-label="Cerrar">×</button>
            <h2>Mis regalos</h2>
            {ownerGifts.length === 0 ? <p className="sub">Todavía no tienes regalos. Comparte tu árbol para recibir.</p> : (
              <ul className="gift-list">
                {ownerGifts.map((g) => (
                  <li key={g.id}><button onClick={() => setOpened(g)}><span className="dot" style={{ background: g.wrap_color }} />{g.sender_name}<small>{g.shown ? 'Visible · ' : ''}{kindLabel(g.kind)}</small></button></li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
      {opened && <OwnerGift gift={opened} onClose={() => setOpened(null)} onDelete={() => del(opened.id)} onToggleShown={(v) => toggleShown(opened, v)} />}
      {shownGift && <OwnerGift gift={shownGift} onClose={() => setShownGift(null)} />}
      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  )
}

function kindLabel(k: string) {
  return ({ message: 'Mensaje', preset: 'Frase', photo: 'Foto', drawing: 'Dibujo', voice: 'Nota de voz' } as Record<string, string>)[k] ?? k
}
