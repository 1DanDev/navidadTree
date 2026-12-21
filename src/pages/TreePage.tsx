import { lazy, Suspense, useCallback, useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { Countdown } from '../components/Countdown'
import { Customizer } from '../components/Customizer'
import { Footer } from '../components/Footer'
import { GiftDialog } from '../components/GiftDialog'
import { OwnerGift, type FullGift } from '../components/OwnerGift'
import { ShareSheet } from '../components/ShareSheet'
import { normalizeConfig, ownerName, skyFor, type TreeConfig } from '../lib/config'
import { getOwnerSecret, saveOwnerSecret } from '../lib/local'
import { supabase } from '../lib/supabase'

const TreeScene = lazy(() => import('../three/TreeScene'))

interface PublicGift { id: string; sender_name: string; kind: string; wrap_color: string; created_at: string }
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
  const [share, setShare] = useState(params.get('nuevo') === '1')
  const [opened, setOpened] = useState<FullGift | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [editing, setEditing] = useState(false)
  const isOwner = !!secret

  // Enlace de dueño: /t/slug#k=clave → se guarda en este celular y se quita de la barra.
  useEffect(() => {
    const m = location.hash.match(/k=([0-9a-f]{48})/)
    if (m) { saveOwnerSecret(slug, m[1]); setSecret(m[1]); history.replaceState(null, '', location.pathname) }
  }, [slug])

  const load = useCallback(async () => {
    const { data, error } = await supabase.rpc('get_tree', { p_slug: slug })
    if (error || !data) { setMissing(true); return }
    const t = data as PublicTree
    setTree(t); setCfg(normalizeConfig(t.config))
  }, [slug])

  const loadOwner = useCallback(async () => {
    if (!secret) return
    const { data, error } = await supabase.functions.invoke('owner-gifts', { body: { slug, secret } })
    if (error) { setToast('No pudimos verificar que eres el dueño de este árbol.'); return }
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

  const url = `${location.origin}/t/${tree.slug}`
  const sky = skyFor(cfg.bg)
  const light = sky.light
  const owner = ownerName(tree.name)

  const pick = (id: string) => {
    if (isOwner) {
      const g = ownerGifts.find((x) => x.id === id)
      if (g) setOpened(g)
      return
    }
    const g = tree.gifts.find((x) => x.id === id)
    setToast(`Regalo de ${g?.sender_name ?? 'alguien'}. Solo ${owner} lo puede abrir.`)
  }

  const saveEdit = async () => {
    const { error } = await supabase.rpc('update_tree', { p_slug: slug, p_secret: secret, p_name: tree.name, p_config: cfg })
    if (error) setToast('No se pudo guardar'); else { setEditing(false); setToast('Árbol guardado'); load() }
  }

  const del = async (id: string) => {
    const { error } = await supabase.functions.invoke('owner-gifts', { body: { slug, secret, action: 'delete', gift_id: id } })
    if (error) setToast('No se pudo borrar'); else { setOpened(null); load() }
  }

  return (
    <div className={'page ' + (light ? 'light' : 'dark')} style={{ background: sky.css }}>
      <header className="top">
        <p className="pre-title">El árbol de</p>
        <h1>{owner}</h1>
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
              <p className="owner-note">Es tu árbol: toca un regalo para abrirlo cuando quieras.</p>
              <button className="primary big" onClick={() => setShare(true)}>↗ Compartir en historia</button>
              <div className="row">
                <button className="ghost" onClick={() => setEditing(true)}>✎{'\uFE0E'} Editar árbol</button>
                <button className="ghost" onClick={() => setGiftOpen(true)}>+ Dejarme un regalo</button>
              </div>
              {ownerGifts.length > 0 && (
                <ul className="gift-list">
                  {ownerGifts.map((g) => (
                    <li key={g.id}><button onClick={() => setOpened(g)}><span className="dot" style={{ background: g.wrap_color }} />{g.sender_name}<small>{kindLabel(g.kind)}</small></button></li>
                  ))}
                </ul>
              )}
            </>
          )
        ) : sent ? (
          <>
            <p className="ok big">¡Tu regalo ya está bajo el árbol!</p>
            <Link className="primary big" to="/">Crea tu propio árbol</Link>
            <button className="ghost" onClick={() => { setSent(false); setGiftOpen(true) }}>Dejar otro regalo</button>
          </>
        ) : (
          <>
            <button className="primary big" onClick={() => setGiftOpen(true)}>+ Dejar un regalo</button>
            <Link className="ghost center-link" to="/">¿Quieres el tuyo? Crea tu árbol</Link>
          </>
        )}
        <Footer />
      </div>

      {giftOpen && (
        <GiftDialog
          slug={tree.slug} treeId={tree.id} ownerName={owner} mediaOpen={tree.media_open}
          onClose={() => setGiftOpen(false)}
          onSent={() => { setGiftOpen(false); setSent(!isOwner); load(); if (isOwner) setToast('Regalo agregado') }}
        />
      )}
      {share && isOwner && (
        <ShareSheet url={url} owner={owner} cfg={cfg} gifts={tree.gifts} tz={tree.tz} ownerUrl={`${url}#k=${secret}`}
          onClose={() => { setShare(false); if (params.get('nuevo')) setParams({}, { replace: true }) }} />
      )}
      {opened && <OwnerGift gift={opened} onClose={() => setOpened(null)} onDelete={() => del(opened.id)} />}
      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  )
}

function kindLabel(k: string) {
  return ({ message: 'Mensaje', preset: 'Frase', photo: 'Foto', drawing: 'Dibujo', voice: 'Nota de voz' } as Record<string, string>)[k] ?? k
}
