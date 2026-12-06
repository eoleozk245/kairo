import { useSyncExternalStore } from 'react'
import { getToasts, subscribeToasts } from '../../lib/toast.js'
import Icon from './Icon.jsx'

export default function Toaster() {
  const list = useSyncExternalStore(subscribeToasts, getToasts)
  return (
    <div className="k-toasts" role="status" aria-live="polite">
      {list.map((t) => (
        <div key={t.id} className={`k-toast k-toast--${t.kind}`}>
          <Icon name={t.kind === 'xp' ? 'trophy' : 'check'} size={18} />
          <span>{t.text}</span>
        </div>
      ))}
    </div>
  )
}
