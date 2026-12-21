interface Props {
  colors: string[]
  value: string | string[]
  onChange: (v: string) => void
  multi?: boolean
  label?: string
}

/** Fila de círculos de color con un selector libre al final. */
export function ColorRow({ colors, value, onChange, multi, label }: Props) {
  const selected = Array.isArray(value) ? value : [value]
  const extra = selected.filter((c) => !colors.includes(c))
  return (
    <div className="color-row" role="group" aria-label={label}>
      {[...colors, ...extra].map((c) => (
        <button
          key={c}
          type="button"
          className={'swatch' + (selected.includes(c) ? ' on' : '')}
          style={{ background: c }}
          aria-label={c}
          aria-pressed={selected.includes(c)}
          onClick={() => onChange(c)}
        />
      ))}
      <label className="swatch custom" title="Otro color">
        <input type="color" onChange={(e) => onChange(e.target.value)} aria-label="Otro color" />
        +
      </label>
      {multi && <span className="hint">Puedes elegir varios</span>}
    </div>
  )
}
