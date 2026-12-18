'use client'

import { useEffect, useRef } from 'react'

const FOCUSABLE_SELECTOR =
  'a[href], button, textarea, input:not([type="hidden"]), select, [tabindex]'

function tabStops(dialog: HTMLElement) {
  return Array.from(dialog.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(element =>
    element.tabIndex >= 0 && !element.matches(':disabled') && !element.closest('[hidden], [inert]')
  )
}

/** Native dialogs make the rest of the document inert. Also support the
 * existing role="dialog" containers and browsers without showModal(). */
export function useDialog<T extends HTMLElement = HTMLDivElement>(isOpen: boolean, onClose: () => void) {
  const dialogRef = useRef<T>(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!isOpen || !dialog) return
    const previous = document.activeElement
    const native = typeof HTMLDialogElement !== 'undefined' && dialog instanceof HTMLDialogElement ? dialog : null
    if (native && typeof native.showModal === 'function') native.showModal()
    else if (dialog.tagName === 'DIALOG') dialog.setAttribute('open', '')
    const initial = tabStops(dialog)[0] ?? dialog
    initial.focus({ preventScroll: true })

    return () => {
      if (native?.open && typeof native.close === 'function') native.close()
      else if (dialog.tagName === 'DIALOG') dialog.removeAttribute('open')
      if (previous instanceof HTMLElement && previous.isConnected) {
        previous.focus({ preventScroll: true })
      }
    }
  }, [isOpen])

  useEffect(() => {
    const dialog = dialogRef.current
    if (!isOpen || !dialog) return

    function handleKeyDown(event: KeyboardEvent) {
      if (event.defaultPrevented || event.isComposing || !dialog) return
      if (event.key === 'Escape') {
        event.preventDefault()
        event.stopPropagation()
        onClose()
        return
      }
      if (event.key !== 'Tab') return

      // Recompute on each Tab because validation and success replace controls.
      const stops = tabStops(dialog)
      const index = stops.findIndex(element => element === document.activeElement)
      const focusOutside = !dialog.contains(document.activeElement)
      if (focusOutside || stops.length < 2 || (event.shiftKey ? index === 0 : index === stops.length - 1)) {
        event.preventDefault()
        const next = (event.shiftKey ? stops[stops.length - 1] : stops[0]) ?? dialog
        next.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, onClose])

  return dialogRef
}
