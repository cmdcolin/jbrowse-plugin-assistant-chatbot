import { useEffect, useState } from 'react'

import { isWebMCPSupported } from './types'

export interface WebMCPStatus {
  isSupported: boolean
  isRegistered: boolean
  toolCount: number
}

export function useWebMCPStatus(): WebMCPStatus {
  const [status, setStatus] = useState<WebMCPStatus>({
    isSupported: isWebMCPSupported(),
    isRegistered: false,
    toolCount: 0,
  })

  useEffect(() => {
    setStatus(prev => ({
      ...prev,
      isSupported: isWebMCPSupported(),
    }))
  }, [])

  return status
}

export function useWebMCPRegistration(
  toolCount: number,
  isRegistered: boolean,
) {
  useEffect(() => {
    if (isWebMCPSupported() && isRegistered) {
      console.info(
        `[WebMCP] Successfully registered ${toolCount} tool(s) with browser's model context`,
      )
    } else if (!isWebMCPSupported()) {
      console.info(
        '[WebMCP] Not supported in this browser. Using fallback adapter.',
      )
    }
  }, [toolCount, isRegistered])
}
