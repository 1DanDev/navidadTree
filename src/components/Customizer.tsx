import { useState } from 'react'
import {
  BASE_COLORS, BG_COLORS, ORNAMENT_SHAPE_LABELS, ORNAMENT_SHAPES, LIGHT_COLORS, LIGHT_MODE_LABELS, LIGHT_MODES, ORNAMENT_COLORS, PLATFORM_COLORS, TOPPER_CATEGORIES, TREE_COLORS,
  type BaseKind, type Platform, type TreeConfig,
} from '../lib/config'
import { ColorRow } from './ColorRow'

type Tab = 'pino' | 'esferas' | 'luces' | 'punta' | 'base' | 'fondo'
const TABS: [Tab, string][] = [['pino', '▲ Pino'], ['esferas', '● Adornos'], ['luces', '✦ Luces'], ['punta', '★ Punta'], ['base', '▬ Base'], ['fondo', '◐ Fondo']]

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
            <h4>Figuras (puedes combinar)</h4>
            <div className="chips">
              {ORNAMENT_SHAPES.map((sh) => {
                const on = cfg.ornamentShapes.includes(sh)
                return (
                  <button key={sh} className={on ? 'on' : ''} onClick={() => set('ornamentShapes', on ? (cfg.ornamentShapes.length > 1 ? cfg.ornamentShapes.filter((x) => x !== sh) : cfg.ornamentShapes) : [...cfg.ornamentShapes, sh])}>
                    {ORNAMENT_SHAPE_LABELS[sh]}
                  </button>
                )
              })}
            </div>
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
              {LIGHT_MODES.map((m) => (
                <button key={m} className={cfg.lightMode === m ? 'on' : ''} onClick={() => set('lightMode', m)}>{LIGHT_MODE_LABELS[m]}</button>
              ))}
            </div>
          </>
        )}
        {tab === 'punta' && (
          <>
            {TOPPER_CATEGORIES.map((cat) => (
              <div key={cat.label}>
                <h4>{cat.label}</h4>
                <div className="chips">
                  {cat.items.map(([t, l]) => (
                    <button key={t} className={cfg.topper === t ? 'on' : ''} onClick={() => set('topper', t)}>{l}</button>
                  ))}
                </div>
              </div>
            ))}
            {cfg.topper !== 'none' && !['basketball', 'soccer', 'bat', 'helmet'].includes(cfg.topper) && (
              <>
                <h4>Color</h4>
                <ColorRow colors={['#ffd700', '#ffffff', '#c0c0c0', '#d62839', '#ff7eb6', '#7ec8ff', '#7dff8a']} value={cfg.topperColor} onChange={(c) => set('topperColor', c)} />
              </>
            )}
          </>
        )}
        {tab === 'base' && (
          <>
            <h4>Base del árbol</h4>
            <div className="chips">
              {([['pot', 'Maceta'], ['box', 'Caja'], ['skirt', 'Falda']] as [BaseKind, string][]).map(([b, l]) => (
                <button key={b} className={cfg.base === b ? 'on' : ''} onClick={() => set('base', b)}>{l}</button>
              ))}
            </div>
            <ColorRow colors={BASE_COLORS} value={cfg.baseColor} onChange={(c) => set('baseColor', c)} />
            <h4>Plataforma (donde van los regalos)</h4>
            <div className="chips">
              {([['wood', 'Madera'], ['grass', 'Pasto'], ['snow', 'Nieve'], ['solid', 'Color sólido']] as [Platform, string][]).map(([p, l]) => (
                <button key={p} className={cfg.platform === p ? 'on' : ''} onClick={() => set('platform', p)}>{l}</button>
              ))}
            </div>
            {cfg.platform === 'solid' && <ColorRow colors={PLATFORM_COLORS} value={cfg.platformColor} onChange={(c) => set('platformColor', c)} />}
          </>
        )}
        {tab === 'fondo' && (
          <>
            <div className="chips">
              <button className={cfg.bg === 'auto' ? 'on' : ''} onClick={() => set('bg', 'auto')}>◷ Según la hora</button>
            </div>
            <p className="hint">Cambia entre mañana, tarde, atardecer y noche según la hora de quien lo ve.</p>
            <h4>O un color fijo</h4>
            <ColorRow colors={BG_COLORS} value={cfg.bg} onChange={(c) => set('bg', c)} />
          </>
        )}
      </div>
    </div>
  )
}
