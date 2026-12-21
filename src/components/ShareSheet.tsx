import { lazy, Suspense, useMemo, useState } from 'react'
import type { TreeConfig } from '../lib/config'
import { copyText, storyImage } from '../lib/share'
import { msUntilChristmas } from '../lib/time'
import type { GiftBox } from '../three/Gifts'

const TreeScene = lazy(() => import('../three/TreeScene'))

interface Props { url: string; owner: string; cfg: TreeConfig; gifts: GiftBox[]; tz: string; ownerUrl: string; onClose: () => void }

// Regalos de muestra para que la imagen siempre tenga algunos.
const SAMPLE: GiftBox[] = [
  { id: 's1-muestra', wrap_color: '#c0392b', sender_name: '', wrap_style: 'stripes', size: 0.6, shape: 'tall' },
  { id: 's2-muestra', wrap_color: '#1e88e5', sender_name: '', wrap_style: 'dots', size: 0.4, shape: 'bear', ribbon_color: '#c0392b' },
  { id: 's3-muestra', wrap_color: '#2e8b57', sender_name: '', wrap_style: 'solid', size: 0.8, shape: 'fancy' },
  { id: 's4-muestra', wrap_color: '#8e44ad', sender_name: '', wrap_style: 'kraft', size: 0.4, shape: 'bag', ribbon_color: '#c0392b' },
  { id: 's5-muestra', wrap_color: '#f4c430', sender_name: '', wrap_style: 'ugly', size: 0.5, shape: 'round' },
]

/** Prepara la imagen para la historia y explica cómo pegar el enlace antes de abrir Instagram. */
export function ShareSheet({ url, owner, cfg, gifts, tz, ownerUrl, onClose }: Props) {
  const [img, setImg] = useState<Blob | null>(null)
  const [imgUrl, setImgUrl] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [msg, setMsg] = useState<string | null>(null)
  const ms = msUntilChristmas(tz)
  const days = ms <= 0 ? 0 : Math.max(1, Math.floor(ms / 86400000))
  const shown = useMemo(() => (gifts.length >= 5 ? gifts : [...gifts, ...SAMPLE.slice(0, 5 - gifts.length)]), [gifts])

  const onReady = (canvas: HTMLCanvasElement) => {
    storyImage(canvas, { owner, url, days }).then((b) => { setImg(b); setImgUrl(URL.createObjectURL(b)) })
  }

  const file = img ? new File([img], 'arbol-navideno.png', { type: 'image/png' }) : null
  const canShareFile = !!file && !!navigator.canShare?.({ files: [file] })

  // Copiar y compartir en el mismo toque (los celulares lo exigen).
  const shareStory = async () => {
    const ok = await copyText(url)
    setCopied(ok)
    if (canShareFile) {
      try { await navigator.share({ files: [file!] }) } catch { /* canceló */ }
    } else if (imgUrl) {
      const a = document.createElement('a'); a.href = imgUrl; a.download = 'arbol-navideno.png'; a.click()
      setMsg('Imagen descargada. Súbela a tu historia y pega el enlace en el sticker.')
    }
  }

  return (
    <div className="modal-back" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label="Compartir">
        <button className="close" onClick={onClose} aria-label="Cerrar">×</button>
        <h2>Comparte tu árbol</h2>
        {!img && (
          <div className="story-render" aria-hidden="true">
            <Suspense fallback={null}>
              <TreeScene cfg={cfg} seed={url} gifts={shown} story onReady={onReady} />
            </Suspense>
          </div>
        )}
        {imgUrl ? <img className="story-preview" src={imgUrl} alt="Imagen para la historia" /> : <p className="hint">Preparando imagen…</p>}

        <div className="howto">
          <p><b>Antes de compartir:</b> al tocar el botón, <b>el enlace se copia solo</b> al portapapeles.</p>
          <ol className="steps">
            <li>Elige <b>Instagram</b> y luego <b>Historia</b>.</li>
            <li>Toca el icono de stickers y elige <b>Enlace</b>.</li>
            <li><b>Pega</b> el enlace y ponlo sobre el botón gris que dice <b>link</b>.</li>
          </ol>
          <p className="hint">Instagram no deja que una página ponga el enlace sola, por eso se copia para que lo pegues.</p>
        </div>
        <button className="primary big" disabled={!img} onClick={shareStory}>↗ Copiar enlace y compartir</button>
        {copied && <p className="copied" role="status">✓ Link copiado al portapapeles<br /><small>Pégalo en el sticker "Enlace", sobre el botón gris que dice link.</small></p>}

        <div className="row">
          <button className="ghost" onClick={async () => { setCopied(await copyText(url)) }}>⧉ Solo copiar enlace</button>
          {'share' in navigator && <button className="ghost" onClick={() => navigator.share({ title: `El árbol de ${owner}`, text: `Déjame un regalo en mi árbol: ${url}`, url }).catch(() => {})}>✉{'\uFE0E'} Mandar por mensaje</button>}
        </div>
        {msg && <p className="ok">{msg}</p>}
        <details className="owner-link">
          <summary>Tu enlace privado (solo para ti)</summary>
          <p className="hint">No es el de la historia. Sirve para ver tus regalos si abres tu árbol en otro celular o compu. No lo compartas.</p>
          <button className="ghost" onClick={async () => { await copyText(ownerUrl); setMsg('Enlace privado copiado. Guárdalo en tus notas.') }}>Copiar enlace privado</button>
        </details>
      </div>
    </div>
  )
}
