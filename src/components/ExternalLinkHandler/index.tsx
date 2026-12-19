'use client'

import { useEffect } from 'react'

function configureLink(link: Element) {
  const href = link.getAttribute('href')
  if (!href || !(href.startsWith('http://') || href.startsWith('https://'))) return
  if (!link.getAttribute('target')) link.setAttribute('target', '_blank')
  if (!link.getAttribute('rel')) link.setAttribute('rel', 'noopener noreferrer')
}

export function ExternalLinkHandler(): null {
  useEffect(() => {
    document.querySelectorAll('a[href]').forEach(configureLink)
    // Animated text can change on every frame. Only visit new subtrees and changed URLs.
    const observer = new MutationObserver((records) => {
      for (const record of records) {
        if (record.type === 'attributes' && record.target instanceof Element && record.target.matches('a')) {
          configureLink(record.target)
        }
        record.addedNodes.forEach((node) => {
          if (!(node instanceof Element)) return
          if (node.matches('a[href]')) configureLink(node)
          if (node.childElementCount) node.querySelectorAll('a[href]').forEach(configureLink)
        })
      }
    })
    observer.observe(document.body, { childList: true, subtree: true, attributeFilter: ['href'] })
    return () => observer.disconnect()
  }, [])

  return null
}
