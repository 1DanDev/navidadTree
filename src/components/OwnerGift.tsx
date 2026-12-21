import { useState } from 'react'

export interface FullGift {
  id: string; sender_name: string; kind: string; text_content: string | null
  media_url: string | null; wrap_color: string; created_at: string; locked?: boolean; shown?: boolean
}

interface Props { gift: FullGift; onClose: () => void; onDelete?: () => void; onToggleShown?: (shown: boolean) => void }

/** Regalo abierto. Sin onDelete es la vista de un visitante (solo leer). */
export function OwnerGift({ gift, onClose, onDelete, onToggleShown }: Props) {
  const [sure, setSure] = useState(false)
  return (
    <div className="modal-back" onClick={onClose}>
      <div className="modal opened" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" style={{ borderTopColor: gift.wrap_color }}>
        <button className="close" onClick={onClose} aria-label="Cerrar">×</button>
        <p className="sub">De parte de</p>
        <h2>{gift.sender_name}</h2>
        {gift.locked && <p className="preset-card locked-card">Este regalo se abre el 25 de diciembre.</p>}
        {!gift.locked && <div className="gift-content">
          {(gift.kind === 'message' || gift.kind === 'preset') && <blockquote className="preset-card">{gift.text_content}</blockquote>}
          {(gift.kind === 'photo' || gift.kind === 'drawing') && gift.media_url && <img src={gift.media_url} alt={`Regalo de ${gift.sender_name}`} />}
          {gift.kind === 'voice' && gift.media_url && <audio controls autoPlay src={gift.media_url} />}
        </div>}
        <p className="hint">{new Date(gift.created_at).toLocaleString('es-MX', { dateStyle: 'medium', timeStyle: 'short' })}</p>
        {onToggleShown && !gift.locked && (
          <label className="show-toggle">
            <input type="checkbox" checked={!!gift.shown} onChange={(e) => onToggleShown(e.target.checked)} />
            <span>Mostrar este regalo a quien visite mi árbol</span>
          </label>
        )}
        {onDelete && (sure ? (
          <div className="row"><span className="hint">¿Seguro? No se puede deshacer.</span>
            <button className="ghost danger" onClick={onDelete}>Sí, borrar</button>
            <button className="ghost" onClick={() => setSure(false)}>No</button></div>
        ) : <button className="ghost danger" onClick={() => setSure(true)}>Borrar regalo</button>)}
      </div>
    </div>
  )
}
