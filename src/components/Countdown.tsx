import { useEffect, useState } from 'react'
import { formatCountdown, msUntilChristmas } from '../lib/time'

export function Countdown({ tz }: { tz: string }) {
  const [ms, setMs] = useState(() => msUntilChristmas(tz))
  useEffect(() => { const t = setInterval(() => setMs(msUntilChristmas(tz)), 1000); return () => clearInterval(t) }, [tz])
  if (ms <= 0) return <div className="countdown open">🎄 ¡Ya es Navidad! Los regalos están abiertos para su dueño.</div>
  const { d, h, m, s } = formatCountdown(ms)
  return (
    <div className="countdown" aria-label="Tiempo para Navidad">
      <span><b>{d}</b>días</span><span><b>{h}</b>h</span><span><b>{m}</b>min</span><span><b>{s}</b>s</span>
    </div>
  )
}
