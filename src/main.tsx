import React from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import '@fontsource/dm-sans/latin-400.css'
import '@fontsource/dm-sans/latin-500.css'
import '@fontsource/dm-sans/latin-600.css'
import '@fontsource/dm-sans/latin-700.css'
import '@fontsource/dm-sans/latin-800.css'
import '@fontsource/manrope/latin-700.css'
import '@fontsource/manrope/latin-800.css'
import App from './App'
import ProductionSite, { type Page } from './ProductionPages'
import './styles.css'
import './polish.css'
import './conversation-lens.css'
import './services-photo-led.css'
import './finder-decision-path.css'
import './header-open-lockup.css'
import './language-atlas.css'
import './directory-editorial.css'
import './client-cards-mobile.css'
import './events.css'
import './contact-access.css'
import './production.css'

const route = window.location.pathname.replace(/\/+$/, '') || '/'
const pages: Page[] = ['services', 'languages', 'about', 'team', 'events', 'contact', 'privacy']
const page = pages.find(item => route === `/${item}`)
const content = <React.StrictMode>{page ? <ProductionSite page={page} /> : <App />}</React.StrictMode>
const root = document.getElementById('root')!
if (root.hasChildNodes() && root.dataset.prerendered === 'true') hydrateRoot(root, content)
else createRoot(root).render(content)
