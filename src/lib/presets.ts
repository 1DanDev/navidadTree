export type PresetStyle = 'bonito' | 'neutro' | 'chistoso'

export const PRESETS: Record<PresetStyle, string[]> = {
  bonito: [
    'Gracias por existir, de verdad. Feliz Navidad 🎄',
    'Este año fue mejor porque estuviste en él.',
    'Te deseo una Navidad tan bonita como tú.',
    'Ojalá el próximo año te dé todo lo que mereces, que es muchísimo.',
    'Eres de mis personas favoritas. Que tengas unas fiestas preciosas.',
    'Un abrazo enorme envuelto en este regalito 💛',
    'Que nunca te falte alguien que te quiera como yo te quiero.',
  ],
  neutro: [
    'Feliz Navidad y próspero año nuevo 🎉',
    'Que la pases increíble estas fiestas.',
    'Mucha salud, paz y buena comida este fin de año.',
    'Te mando buena vibra para el año que viene.',
    'Felices fiestas. Descansa mucho.',
    'Que el 2027 venga con puras cosas buenas.',
  ],
  chistoso: [
    'Me caes mal pero te quiero.',
    'Te iba a dar un regalo de verdad, pero esto es más barato.',
    'Este regalo está vacío, como mi cuenta después de diciembre.',
    'Feliz Navidad. No te acostumbres a que sea amable.',
    'Te soporto todo el año, esto es lo mínimo que merezco a cambio.',
    'Que Santa te traiga lo que pediste, porque yo no pienso.',
    'Eres como el recalentado: mejor de lo que parece.',
    'Te quiero más que al tamal, y eso ya es decir mucho.',
  ],
}

export const PRESET_LABELS: Record<PresetStyle, string> = {
  bonito: '💖 Bonitas',
  neutro: '🙂 Neutras',
  chistoso: '😈 Feas y chistosas',
}

export function randomPreset(style: PresetStyle, avoid?: string) {
  const list = PRESETS[style].filter((p) => p !== avoid)
  return list[Math.floor(Math.random() * list.length)]
}
