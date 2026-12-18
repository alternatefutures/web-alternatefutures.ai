import { useEffect, useRef } from 'react'

// Update an existing scene without recreating its canvas or resetting its clock.
export function useMotionPause(paused: boolean) {
  const control = useRef<{ paused: boolean; sync?: () => void }>({ paused })
  useEffect(() => {
    control.current.paused = paused
    control.current.sync?.()
  }, [paused])
  return control
}
