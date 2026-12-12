import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { resolve } from 'node:path'
import { renderToString } from 'react-dom/server'
import { createElement } from 'react'
import { createServer } from 'vite'

const pages = {
  services: { title: 'Language Services | Dema Language Solutions', description: 'Translation, interpretation, transcription, localization, editing and language teaching from Dema Language Solutions.' },
  languages: { title: 'Languages in Uganda | Dema Language Solutions', description: 'Search Dema’s published district, place and language list, then ask about the language needs of your project.' },
  about: { title: 'About Dema | Dema Language Solutions', description: 'Meet the people behind Dema Language Solutions and learn about its language consultancy work in Uganda.' },
  team: { title: 'Our Team | Dema Language Solutions', description: 'Meet Dr. Deo Kawalya and Dr. Medadi Ssentanda at Dema Language Solutions.' },
  events: { title: 'Events | Dema Language Solutions', description: 'Browse sample language-related event entries while Dema prepares its verified events.' },
  contact: { title: 'Contact & Request a Quote | Dema Language Solutions', description: 'Tell Dema Language Solutions about your translation, interpretation or other language project.' },
  privacy: { title: 'Privacy Notice | Dema Language Solutions', description: 'Read how Dema Language Solutions handles enquiries submitted through this website.' },
}
const root = resolve(import.meta.dirname, '..')
const template = await readFile(resolve(root, 'dist/index.html'), 'utf8')
const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' })
try {
  const { default: ProductionSite } = await vite.ssrLoadModule('/src/ProductionPages.tsx')
  for (const [page, meta] of Object.entries(pages)) {
    const markup = renderToString(createElement(ProductionSite, { page }))
    const canonical = `https://demalanguages.com/${page}/`
    const html = template
      .replace(/<title>[^<]*<\/title>/, `<title>${meta.title}</title>`)
      .replace(/<meta name="description" content="[^"]*"\s*\/>/, `<meta name="description" content="${meta.description}" />`)
      .replace(/<meta property="og:title" content="[^"]*"\s*\/>/, `<meta property="og:title" content="${meta.title}" />`)
      .replace(/<meta property="og:description" content="[^"]*"\s*\/>/, `<meta property="og:description" content="${meta.description}" />`)
      .replace(/<meta property="og:url" content="[^"]*"\s*\/>/, `<meta property="og:url" content="${canonical}" />`)
      .replace(/<link rel="canonical" href="[^"]*"\s*\/>/, `<link rel="canonical" href="${canonical}" />`)
      .replace('<div id="root"></div>', `<div id="root" data-prerendered="true">${markup}</div>`)
    const directory = resolve(root, 'dist', page)
    await mkdir(directory, { recursive: true })
    await writeFile(resolve(directory, 'index.html'), html)
  }
} finally {
  await vite.close()
}
