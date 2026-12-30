import { useEffect, useRef } from 'react'

export default function Dialog({ title, onClose, children, small = false, closable = true }) {
  const ref = useRef(null)
  useEffect(() => {
    const el = ref.current
    if (!el.open) el.showModal()
    return () => el.close()
  }, [])
  return (
    <dialog
      ref={ref}
      className={small ? 'small' : ''}
      aria-labelledby="dialog-title"
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onClick={(e) => closable && e.target === ref.current && onClose()}
    >
      <div className="sheet">
        <h2 id="dialog-title">{title}</h2>
        {children}
        {/* Last, so that opening a dialog focuses its main action */}
        {closable && (
          <button className="close" onClick={onClose} aria-label="Close">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5 5 19" /></svg>
          </button>
        )}
      </div>
    </dialog>
  )
}
