import { createContext, useContext, useEffect, useState } from 'react'
import { fetchBrandConfig, loadData, logoSrc, subscribeData } from './storage'

const BrandContext = createContext({ logo: '/logo.png', refresh: () => {} })

export function BrandProvider({ children }) {
  const [logo, setLogo] = useState(() => logoSrc(loadData().brand?.logo || '/logo.png'))

  async function refresh() {
    const data = await fetchBrandConfig()
    setLogo(logoSrc(data.brand?.logo || '/logo.png'))
  }

  useEffect(() => {
    const stop = subscribeData((data) => {
      setLogo(logoSrc(data.brand?.logo || '/logo.png'))
    })
    return stop
  }, [])

  useEffect(() => {
    const icon = document.querySelector('link[rel="icon"]')
    const apple = document.querySelector('link[rel="apple-touch-icon"]')
    if (icon) icon.setAttribute('href', logo)
    if (apple) apple.setAttribute('href', logo)
  }, [logo])

  return <BrandContext.Provider value={{ logo, refresh }}>{children}</BrandContext.Provider>
}

export function useBrand() {
  return useContext(BrandContext)
}
