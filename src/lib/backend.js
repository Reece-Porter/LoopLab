import { supabase } from './supabase'

// Fetch a backend (/api/*) endpoint with the signed-in user's Supabase access
// token attached. The backend enforces auth + download access server-side; this
// just carries the credential. Backward-compatible: if the server isn't gating
// yet it simply ignores the header.
export async function backendFetch(url, opts = {}) {
  let token = null
  try {
    const { data } = await supabase.auth.getSession()
    token = data?.session?.access_token || null
  } catch { /* not signed in / not configured */ }
  const headers = { ...(opts.headers || {}) }
  if (token) headers.Authorization = `Bearer ${token}`
  return fetch(url, { ...opts, headers })
}

// Human-readable copy for a gated backend response. Returns null for statuses
// that aren't an access problem (so callers fall through to their own handling).
//
// Downloads are open now — no sign-in and no rate limit — so 401/403/429 can no
// longer come from the download endpoints. They are kept only for the admin API,
// which is still account-gated. A 503 means the global kill switch is off, which
// is the only remaining gate.
export function accessMessage(status) {
  if (status === 401) return 'Sign in to use this — your session may have expired.'
  if (status === 403) return "That's not enabled on your account."
  if (status === 429) return 'Too many requests — please try again in a little while.'
  if (status === 503) return 'Downloads are switched off on the server right now.'
  return null
}
