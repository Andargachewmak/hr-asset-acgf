import { useEffect, useState } from 'react'
import { getToken } from '@/lib/auth'

const API_URL = import.meta.env.VITE_API_URL || '/api'

/**
 * Renders an <img> backed by an authenticated API endpoint (e.g. `/drivers/:id/photo`).
 * Plain <img src> can't send an Authorization header, so this fetches the image as a
 * blob with the bearer token and swaps in an object URL once it resolves.
 */
export function AuthImage({
  src, alt = '', className, fallback,
}: { src: string; alt?: string; className?: string; fallback?: React.ReactNode }) {
  const [url, setUrl] = useState<string | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let objectUrl: string | null = null
    let cancelled = false
    setFailed(false)
    setUrl(null)

    const token = getToken()
    fetch(`${API_URL}${src}`, { headers: token ? { Authorization: `Bearer ${token}` } : {} })
      .then((res) => { if (!res.ok) throw new Error('not found'); return res.blob() })
      .then((blob) => {
        if (cancelled) return
        objectUrl = URL.createObjectURL(blob)
        setUrl(objectUrl)
      })
      .catch(() => { if (!cancelled) setFailed(true) })

    return () => {
      cancelled = true
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [src])

  if (failed) return <>{fallback ?? null}</>
  if (!url) return <div className={className} aria-hidden />
  return <img src={url} alt={alt} className={className} />
}
