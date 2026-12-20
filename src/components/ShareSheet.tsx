import { useEffect, useState } from 'react'
import { copyText, storyImage } from '../lib/share'

interface Props { url: string; name: string; bg: string; light: boolean; ownerUrl: string; onClose: () => void }

/** Comparte la imagen para la historia y copia el enlace para pegarlo en el sticker. */
export function ShareSheet({ url, name, bg, light, ownerUrl, onClose }: Props) {
  const [img, setImg] = useState<Blob | null>(null)
  const [imgUrl, setImgUrl] = useState<string | null>(null)
  const [msg, setMsg] = useState<string | null>(null)

  useEffect(() => {
    const canvas = document.querySelector('.stage canvas') as HTMLCanvasElement | null
    if (!canvas) return
    storyImage(canvas, { name, url, bg, light }).then((b) => { setImg(b); setImgUrl(URL.createObjectURL(b)) })
  }, [name, url, bg, light])

  const file = img ? new File([img], 'treepass.png', { type: 'image/png' }) : null
  const canShareFile = !!file && !!navigator.canShare?.({ files: [file] })

  // Copiar y compartir en el mismo toque (los celulares lo exigen).
  const shareStory = async () => {
    copyText(url)
    if (canShareFile) {
      try { await navigator.share({ files: [file!] }); setMsg('¡Listo! En Instagram agrega el sticker "Enlace" y pega.') }
      catch { setMsg('Enlace copiado. Si cancelaste, puedes intentar de nuevo.') }
    } else if (imgUrl) {
      const a = document.createElement('a'); a.href = imgUrl; a.download = 'treepass.png'; a.click()
      setMsg('Imagen descargada y enlace copiado. Súbela a tu historia y pega el enlace en el sticker.')
    }
  }

  return (
    <div className="modal-back" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label="Compartir">
        <button className="close" onClick={onClose} aria-label="Cerrar">×</button>
        <h2>Comparte tu árbol</h2>
        {imgUrl ? <img className="story-preview" src={imgUrl} alt="Imagen para la historia" /> : <p className="hint">Preparando imagen…</p>}
        <button className="primary big" disabled={!img} onClick={shareStory}>📲 Compartir en historia</button>
        <ol className="steps">
          <li>Elige Instagram → Historia.</li>
          <li>Toca el icono de stickers y elige <b>Enlace</b>.</li>
          <li>Pega (ya está copiado) y publica.</li>
        </ol>
        <div className="row">
          <button className="ghost" onClick={async () => { await copyText(url); setMsg('Enlace copiado') }}>🔗 Copiar enlace</button>
          {navigator.share && <button className="ghost" onClick={() => navigator.share({ title: name, text: 'Déjame un regalo en mi árbol 🎁', url }).catch(() => {})}>💬 Mandar por mensaje</button>}
        </div>
        {msg && <p className="ok">{msg}</p>}
        <details className="owner-link">
          <summary>🔑 Tu enlace de dueño (para abrir tus regalos desde otro celular)</summary>
          <p className="hint">No lo compartas: quien lo tenga puede ver tus regalos.</p>
          <button className="ghost" onClick={async () => { await copyText(ownerUrl); setMsg('Enlace de dueño copiado. Guárdalo en un lugar seguro.') }}>Copiar enlace de dueño</button>
        </details>
      </div>
    </div>
  )
}
