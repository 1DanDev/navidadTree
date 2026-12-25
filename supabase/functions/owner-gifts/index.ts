// Devuelve los regalos con su contenido SOLO al dueño del árbol (verifica la clave secreta),
// con enlaces temporales para fotos, dibujos y audios. También permite borrar un regalo.
// action 'shown': cualquiera puede abrir un regalo que el dueño decidió mostrar (sin clave).
// action 'retract' / 'mine': quien dejó el regalo lo borra o lo vuelve a ver con su identificador de visitante.
import { createClient } from 'npm:@supabase/supabase-js@2'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } })

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (req.method !== 'POST') return json({ error: 'método no permitido' }, 405)
  let body: { slug?: string; secret?: string; action?: string; gift_id?: string; visitor?: string }
  try { body = await req.json() } catch { return json({ error: 'json inválido' }, 400) }
  const { slug, secret, action = 'list', gift_id } = body
  if (typeof slug !== 'string') return json({ error: 'faltan datos' }, 400)

  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false },
  })

  if (action === 'shown') {
    if (typeof gift_id !== 'string') return json({ error: 'falta gift_id' }, 400)
    const { data, error } = await admin.rpc('shown_gift', { p_slug: slug, p_gift: gift_id })
    if (error || !data) return json({ error: 'Este regalo es privado' }, 404)
    const g = data as Record<string, unknown>
    let media_url: string | null = null
    if (g.media_path) {
      const { data: signed } = await admin.storage.from('gifts').createSignedUrl(g.media_path as string, 60 * 60)
      media_url = signed?.signedUrl ?? null
    }
    return json({ gift: { ...g, media_path: null, media_url } })
  }

  if (action === 'mine-ids') {
    if (typeof body.visitor !== 'string') return json({ error: 'faltan datos' }, 400)
    const { data } = await admin.rpc('my_gift_ids', { p_slug: slug, p_visitor: body.visitor })
    return json({ ids: data ?? [] })
  }

  if (action === 'mine') {
    if (typeof gift_id !== 'string' || typeof body.visitor !== 'string') return json({ error: 'faltan datos' }, 400)
    const { data, error } = await admin.rpc('my_gift', { p_gift: gift_id, p_visitor: body.visitor })
    if (error || !data) return json({ error: 'no encontramos tu regalo' }, 404)
    const g = data as Record<string, unknown>
    let media_url: string | null = null
    if (g.media_path) {
      const { data: signed } = await admin.storage.from('gifts').createSignedUrl(g.media_path as string, 60 * 60)
      media_url = signed?.signedUrl ?? null
    }
    return json({ gift: { ...g, media_path: null, media_url } })
  }

  if (action === 'retract') {
    if (typeof gift_id !== 'string' || typeof body.visitor !== 'string') return json({ error: 'faltan datos' }, 400)
    const { data: path, error } = await admin.rpc('retract_gift', { p_gift: gift_id, p_visitor: body.visitor })
    if (error) return json({ error: error.message }, 403)
    if (path) await admin.storage.from('gifts').remove([path as string])
    return json({ ok: true })
  }

  if (typeof secret !== 'string') return json({ error: 'faltan datos' }, 400)

  if (action === 'delete') {
    if (typeof gift_id !== 'string') return json({ error: 'falta gift_id' }, 400)
    const { data: path, error } = await admin.rpc('delete_gift', { p_slug: slug, p_secret: secret, p_gift: gift_id })
    if (error) return json({ error: error.message }, 403)
    if (path) await admin.storage.from('gifts').remove([path as string])
    return json({ ok: true })
  }

  const { data, error } = await admin.rpc('owner_gifts', { p_slug: slug, p_secret: secret })
  if (error) return json({ error: error.message }, 403)
  const gifts = (data ?? []) as Array<Record<string, unknown>>
  const paths = gifts.map((g) => g.media_path).filter(Boolean) as string[]
  const urls: Record<string, string> = {}
  if (paths.length) {
    const { data: signed } = await admin.storage.from('gifts').createSignedUrls(paths, 60 * 60)
    for (const s of signed ?? []) if (s.path && s.signedUrl) urls[s.path] = s.signedUrl
  }
  return json({ gifts: gifts.map((g) => ({ ...g, media_url: g.media_path ? urls[g.media_path as string] ?? null : null })) })
})
