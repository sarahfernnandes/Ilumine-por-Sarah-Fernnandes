/// <reference lib="webworker" />
import { cleanupOutdatedCaches, createHandlerBoundToURL, precacheAndRoute } from 'workbox-precaching'
import { NavigationRoute, registerRoute } from 'workbox-routing'
import { clientsClaim } from 'workbox-core'

declare const self: ServiceWorkerGlobalScope & { __WB_MANIFEST: Array<{ url: string; revision: string | null }> }

self.skipWaiting()
clientsClaim()
cleanupOutdatedCaches()
precacheAndRoute(self.__WB_MANIFEST)

// Abre o app mesmo sem internet (as telas; os dados precisam de conexão)
try {
  registerRoute(new NavigationRoute(createHandlerBoundToURL('index.html'), { denylist: [/^\/\.netlify\//] }))
} catch {
  /* em desenvolvimento o index.html não está no cache */
}

interface Aviso { titulo?: string; corpo?: string; url?: string; tag?: string }

self.addEventListener('push', (evento) => {
  let dados: Aviso = {}
  try {
    dados = evento.data?.json() ?? {}
  } catch {
    dados = { corpo: evento.data?.text() }
  }
  evento.waitUntil(
    self.registration.showNotification(dados.titulo || 'Ilumine', {
      body: dados.corpo || '',
      icon: '/pwa-192.png',
      badge: '/pwa-192.png',
      tag: dados.tag,
      data: { url: dados.url || '/painel' },
    }),
  )
})

self.addEventListener('notificationclick', (evento) => {
  evento.notification.close()
  const destino = new URL((evento.notification.data?.url as string) || '/painel', self.location.origin).href
  evento.waitUntil(
    (async () => {
      const janelas = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
      for (const janela of janelas) {
        if (new URL(janela.url).origin === self.location.origin && 'focus' in janela) {
          await janela.focus()
          await (janela as WindowClient).navigate(destino).catch(() => {})
          return
        }
      }
      await self.clients.openWindow(destino)
    })(),
  )
})
