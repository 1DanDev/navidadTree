// Avisos navideños (web push) para el dueño del árbol.
// subscribe: guarda la suscripción del navegador si la clave es del dueño.
// unsubscribe: la borra.
// notify: avisa de un regalo nuevo (una sola vez por regalo, solo en sus primeros minutos).
import { createClient } from 'npm:@supabase/supabase-js@2'
import webpush from 'npm:web-push@3.6.7'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } })

const SITE = Deno.env.get('SITE_URL') ?? 'https://danidad.click'
// Las claves VAPID viven en la tabla settings (solo la lee el servidor).
let vapidReady = false
async function setupVapid(admin: ReturnType<typeof createClient>) {
  if (vapidReady) return
  const { data } = await admin.from('settings').select('key, value').in('key', ['vapid_public', 'vapid_private'])
  const kv = Object.fromEntries((data ?? []).map((r: { key: string; value: string }) => [r.key, r.value]))
  webpush.setVapidDetails(SITE, kv.vapid_public, kv.vapid_private)
  vapidReady = true
}

const KIND: Record<string, string> = {
  preset: 'una frase', message: 'un mensaje', photo: 'una foto', drawing: 'un dibujo', voice: 'una nota de voz',
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (req.method !== 'POST') return json({ error: 'método no permitido' }, 405)
  let body: Record<string, unknown>
  try { body = await req.json() } catch { return json({ error: 'json inválido' }, 400) }
  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false },
  })

  if (body.action === 'subscribe') {
    const sub = body.sub as { endpoint?: string; keys?: { p256dh?: string; auth?: string } } | undefined
    if (typeof body.slug !== 'string' || typeof body.secret !== 'string' || !sub?.endpoint || !sub.keys?.p256dh || !sub.keys.auth)
      return json({ error: 'faltan datos' }, 400)
    const { error } = await admin.rpc('save_push_sub', {
      p_slug: body.slug, p_secret: body.secret, p_endpoint: sub.endpoint, p_p256dh: sub.keys.p256dh, p_auth: sub.keys.auth,
    })
    if (error) return json({ error: error.message }, 403)
    return json({ ok: true })
  }

  if (body.action === 'unsubscribe') {
    if (typeof body.endpoint !== 'string') return json({ error: 'faltan datos' }, 400)
    await admin.rpc('drop_push_sub', { p_endpoint: body.endpoint })
    return json({ ok: true })
  }

  if (body.action === 'notify') {
    if (typeof body.gift_id !== 'string') return json({ error: 'falta gift_id' }, 400)
    const { data, error } = await admin.rpc('gift_notice', { p_gift: body.gift_id })
    if (error || !data) return json({ ok: true, sent: 0 })
    const n = data as { slug: string; sender: string; kind: string; open: boolean; subs: { endpoint: string; p256dh: string; auth: string }[] }
    await setupVapid(admin)
    const payload = JSON.stringify({
      title: '🎄 ¡Te llegó un regalo!',
      body: `${n.sender} te dejó ${KIND[n.kind] ?? 'un regalo'} bajo tu árbol. ${n.open ? 'Ya puedes abrirlo 🎁' : 'Se abre el 25 🎁'}`,
      url: `${SITE}/${n.slug}`,
      tag: `regalo-${body.gift_id}`,
    })
    let sent = 0
    await Promise.all(n.subs.map(async (s) => {
      try {
        await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, { TTL: 60 * 60 * 24 })
        sent++
      } catch (e) {
        const code = (e as { statusCode?: number }).statusCode
        if (code === 404 || code === 410) await admin.rpc('drop_push_sub', { p_endpoint: s.endpoint })
        else console.error('push', code, (e as Error).message)
      }
    }))
    return json({ ok: true, sent })
  }

  return json({ error: 'acción desconocida' }, 400)
})
