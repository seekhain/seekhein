import { useState } from 'react'

export function AccountAvatar({ url, initials }: { url?: string | null; initials: string }) {
  const source = typeof url === 'string' ? url.trim() : ''
  return <AvatarImage key={source} source={source} initials={initials} />
}

function AvatarImage({ source, initials }: { source: string; initials: string }) {
  const [loaded, setLoaded] = useState(false)
  const [failed, setFailed] = useState(false)
  return <span className="relative flex size-9 items-center justify-center overflow-hidden rounded-full border bg-card text-xs font-medium" aria-hidden="true">
    {!loaded && initials}
    {source && !failed && <img src={source} alt="" referrerPolicy="no-referrer" className={`absolute inset-0 size-full object-cover ${loaded ? '' : 'invisible'}`} onLoad={() => setLoaded(true)} onError={() => { setLoaded(false); setFailed(true) }} />}
  </span>
}
