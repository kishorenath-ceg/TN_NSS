const TOKEN_KEY = 'au_nss_token'
const USER_KEY = 'au_nss_user'

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY)
}

export function saveAuthSession(token: string, user: unknown) {
  localStorage.setItem(TOKEN_KEY, token)
  localStorage.setItem(USER_KEY, JSON.stringify(user))
}

export function clearAuthSession() {
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(USER_KEY)
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const token = getStoredToken()
  const headers = new Headers(options.headers || {})

  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`)
  }
  if (
    options.body &&
    !(options.body instanceof FormData) &&
    !headers.has('Content-Type')
  ) {
    headers.set('Content-Type', 'application/json')
  }

  const res = await fetch(path, { ...options, headers })
  if (!res.ok) {
    let msg = `Request failed (${res.status})`
    try {
      const errData = (await res.json()) as { error?: string }
      if (errData.error) msg = errData.error
    } catch {
      /* ignore */
    }
    throw new Error(msg)
  }
  return res.json() as Promise<T>
}

export function downloadWithAuth(url: string, filename?: string) {
  const token = getStoredToken()
  const sep = url.includes('?') ? '&' : '?'
  const finalUrl = token ? `${url}${sep}token=${encodeURIComponent(token)}` : url
  const link = document.createElement('a')
  link.href = finalUrl
  if (filename) link.download = filename
  link.target = '_blank'
  document.body.appendChild(link)
  link.click()
  link.remove()
}
