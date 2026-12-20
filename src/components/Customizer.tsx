import { useState } from 'react'
import {
  BASE_COLORS, BG_COLORS, LIGHT_COLORS, ORNAMENT_COLORS, TREE_COLORS,
  type BaseKind, type LightMode, type Topper, type TreeConfig,
} from '../lib/config'
import { ColorRow } from './ColorRow'

type Tab = 'pino' | 'esferas' | 'luces' | 'base' | 'extra'
const TABS: [Tab, string][] = [['pino', '🌲 Pino'], ['esferas', '🔴 Esferas'], ['luces', '✨ Luces'], ['base', '🪴 Base'], ['extra', '⭐ Más']]

function toggle(list: string[], c: string) {
  if (list.includes(c)) return list.length > 1 ? list.filter((x) => x !== c) : list
  return [...list, c].slice(-6)
}

export function Customizer({ cfg, onChange }: { cfg: TreeConfig; onChange: (c: TreeConfig) => void }) {
  const [tab, setTab] = useState<Tab>('pino')
  const set = <K extends keyof TreeConfig>(k: K, v: TreeConfig[K]) => onChange({ ...cfg, [k]: v })
  return (
    <div className="customizer">
      <div className="tabs" role="tablist">
        {TABS.map(([t, l]) => (
          <button key={t} role="tab" aria-selected={tab === t} className={tab === t ? 'on' : ''} onClick={() => setTab(t)}>{l}</button>
        ))}
      </div>
      <div className="panel">
        {tab === 'pino' && (
          <>
            <h4>Color del pino</h4>
            <ColorRow colors={TREE_COLORS} value={cfg.treeColor} onChange={(c) => set('treeColor', c)} />
            <h4>Tronco</h4>
            <ColorRow colors={['#7a4a2e', '#4a2c1a', '#a0703a', '#d9d9d9', '#222222']} value={cfg.trunkColor} onChange={(c) => set('trunkColor', c)} />
          </>
        )}
        {tab === 'esferas' && (
          <>
            <h4>Colores</h4>
            <ColorRow multi colors={ORNAMENT_COLORS} value={cfg.ornamentColors} onChange={(c) => set('ornamentColors', toggle(cfg.ornamentColors, c))} />
            <h4>Cantidad: {cfg.ornamentCount}</h4>
            <input type="range" min={0} max={60} value={cfg.ornamentCount} onChange={(e) => set('ornamentCount', +e.target.value)} />
            <h4>Acabado</h4>
            <div className="chips">
              {(['gloss', 'matte'] as const).map((f) => (
                <button key={f} className={cfg.ornamentFinish === f ? 'on' : ''} onClick={() => set('ornamentFinish', f)}>{f === 'gloss' ? 'Brillante' : 'Mate'}</button>
              ))}
            </div>
          </>
        )}
        {tab === 'luces' && (
          <>
            <h4>Colores</h4>
            <ColorRow multi colors={LIGHT_COLORS} value={cfg.lightColors} onChange={(c) => set('lightColors', toggle(cfg.lightColors, c))} />
            <h4>Cantidad: {cfg.lightCount}</h4>
            <input type="range" min={0} max={150} value={cfg.lightCount} onChange={(e) => set('lightCount', +e.target.value)} />
            <h4>Efecto</h4>
            <div className="chips">
              {([['steady', 'Fijas'], ['blink', 'Parpadeo'], ['wave', 'Ondas']] as [LightMode, string][]).map(([m, l]) => (
                <button key={m} className={cfg.lightMode === m ? 'on' : ''} onClick={() => set('lightMode', m)}>{l}</button>
              ))}
            </div>
          </>
        )}
        {tab === 'base' && (
          <>
            <h4>Tipo</h4>
            <div className="chips">
              {([['pot', 'Maceta'], ['box', 'Caja'], ['skirt', 'Falda']] as [BaseKind, string][]).map(([b, l]) => (
                <button key={b} className={cfg.base === b ? 'on' : ''} onClick={() => set('base', b)}>{l}</button>
              ))}
            </div>
            <h4>Color</h4>
            <ColorRow colors={BASE_COLORS} value={cfg.baseColor} onChange={(c) => set('baseColor', c)} />
          </>
        )}
        {tab === 'extra' && (
          <>
            <h4>Punta</h4>
            <div className="chips">
              {([['star', 'Estrella'], ['bow', 'Moño'], ['none', 'Nada']] as [Topper, string][]).map(([t, l]) => (
                <button key={t} className={cfg.topper === t ? 'on' : ''} onClick={() => set('topper', t)}>{l}</button>
              ))}
            </div>
            {cfg.topper !== 'none' && <ColorRow colors={['#ffd700', '#ffffff', '#c0c0c0', '#d62839', '#ff7eb6']} value={cfg.topperColor} onChange={(c) => set('topperColor', c)} />}
            <h4>Fondo</h4>
            <ColorRow colors={BG_COLORS} value={cfg.bg} onChange={(c) => set('bg', c)} />
          </>
        )}
      </div>
    </div>
  )
}
