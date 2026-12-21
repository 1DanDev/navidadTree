import { useState } from 'react'
import { formatCode, isShortCode } from '../lib/local'
import { copyText } from '../lib/share'

/** Aviso al crear el árbol: guardar el código (la llave) para abrir los regalos desde cualquier navegador. */
export function KeySheet({ secret, url, onClose }: { secret: string; url: string; onClose: () => void }) {
  const [copied, setCopied] = useState(false)
  const short = isShortCode(secret)
  const code = short ? formatCode(secret) : `${url}#k=${secret}`
  const wa = `https://wa.me/?text=${encodeURIComponent(`Mi código de Danidad (no lo compartas): ${code}\nMi árbol: ${url}`)}`
  return (
    <div className="modal-back" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label="Guarda tu código">
        <button className="close" onClick={onClose} aria-label="Cerrar">×</button>
        <h2>Guarda tu código</h2>
        <p className="sub">Es la llave de tu árbol. Si un día abres la página en otro navegador o celular (por ejemplo, la creaste desde Instagram y luego entras por Chrome), te lo va a pedir para abrir tus regalos.</p>
        <code className={short ? 'code big-code' : 'code'}>{code}</code>
        <button className="primary big" onClick={async () => setCopied(await copyText(code))}>{copied ? '✓ Código copiado' : '⧉ Copiar código'}</button>
        <a className="ghost center-link" href={wa} target="_blank" rel="noopener noreferrer">Mandármelo por WhatsApp</a>
        <p className="hint">No se lo des a nadie: con este código cualquiera podría abrir tus regalos.</p>
        <button className="ghost" onClick={onClose}>Ya lo guardé</button>
      </div>
    </div>
  )
}
