import { chromium } from 'playwright-core'

const browser = await chromium.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: true })
const routes = ['services', 'languages', 'about', 'team', 'events', 'contact', 'privacy']
const widths = [1440, 1024, 768, 390, 320, 280]
const issues = []
const check = (condition, message) => { if (!condition) issues.push(message) }
try {
  for (const width of widths) {
    const context = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: 'reduce' })
    for (const route of routes) {
      const page = await context.newPage()
      page.on('pageerror', error => issues.push(`${route} ${width}: page error ${error.message}`))
      page.on('console', message => { if (message.type() === 'error' && !(route === 'contact' && message.text().includes('503 (Service Unavailable)'))) issues.push(`${route} ${width}: console error ${message.text()}`) })
      const response = await page.goto(`http://127.0.0.1:5190/${route}/`, { waitUntil: 'networkidle' })
      check(response?.status() === 200, `${route} ${width}: response status ${response?.status()}`)
      check(await page.locator('h1').count() === 1, `${route} ${width}: expected one H1`)
      check(await page.locator('link[rel="canonical"]').getAttribute('href') === `https://demalanguages.com/${route}/`, `${route} ${width}: canonical`)
      check(await page.locator('#root').getAttribute('data-prerendered') === 'true', `${route} ${width}: prerender missing`)
      for (const href of ['/', '/services/', '/languages/', '/about/', '/team/', '/events/', '/contact/']) {
        check(await page.locator(`.nav-track a[href="${href}"]`).count() === 1, `${route} ${width}: missing direct navigation ${href}`)
      }
      const missingAnchors = await page.locator('a[href^="#"]').evaluateAll(links => links.filter(link => !document.querySelector(link.getAttribute('href'))).map(link => link.getAttribute('href')))
      check(missingAnchors.length === 0, `${route} ${width}: missing anchor targets ${missingAnchors.join(',')}`)
      await page.locator('img[loading="lazy"]').evaluateAll(images => images.forEach(image => { image.loading = 'eager' }))
      await page.waitForFunction(() => [...document.images].every(image => image.complete))
      await page.waitForFunction(route => route === 'privacy' || document.querySelector(`.nav-track a[href="/${route}/"]`)?.classList.contains('is-active'), route)
      if (width > 900) await page.locator('.nav-track').waitFor({ state: 'visible' })
      await page.evaluate(() => document.fonts.ready)
      if (width === 1440 || width === 390 || width === 280) await page.screenshot({ path: `qa/production-${route}-${width}.png`, fullPage: true })
      if (route === 'events' && (width === 1440 || width === 390 || width === 280)) await page.locator('.ev-page-showcase').screenshot({ path: `qa/production-events-showcase-${width}.png` })
      const introAction = page.locator('.inner-intro-action')
      if (route !== 'privacy' && route !== 'team' && route !== 'events') {
        check(await introAction.count() === 1, `${route} ${width}: intro action missing`)
        const target = await introAction.getAttribute('href')
        await introAction.click()
        check(new URL(page.url()).hash === target, `${route} ${width}: intro action did not reach ${target}`)
      }
      if (width <= 768) {
        await page.getByRole('button', { name: 'Open menu' }).click()
        check(await page.getByRole('button', { name: 'Close menu' }).getAttribute('aria-expanded') === 'true', `${route} ${width}: mobile menu failed to open`)
        await page.keyboard.press('Escape')
        check(await page.getByRole('button', { name: 'Open menu' }).getAttribute('aria-expanded') === 'false', `${route} ${width}: mobile menu failed to close`)
      }
      if (route === 'languages') {
        await page.getByRole('searchbox', { name: 'Search a district, place, or language' }).fill('Jinja')
        check((await page.locator('.directory-results').innerText()).includes('Lusoga'), `${route} ${width}: Jinja search`)
        await page.getByRole('button', { name: 'Clear search' }).click()
        check((await page.locator('.directory-count').innerText()).includes('93'), `${route} ${width}: clear search`)
      }
      if (route === 'team') {
        check(await page.locator('.team-page-hero-portraits figure').count() === 2, `${route} ${width}: approved portraits missing`)
        check(!(await page.locator('.team-page-hero').innerText()).includes('Winnie'), `${route} ${width}: removed team member is visible`)
      }
      if (route === 'events') {
        check(await page.locator('.ev-stage').count() === 1, `${route} ${width}: homepage slideshow is missing`)
        const showcase = await page.evaluate(() => {
          const stage = document.querySelector('.ev-page-showcase .ev-stage')?.getBoundingClientRect()
          const heading = document.querySelector('.ev-page-showcase .ev-head')?.getBoundingClientRect()
          const content = document.querySelector('.ev-page-showcase .ev-page-story')?.getBoundingClientRect()
          const index = document.querySelector('.ev-page-showcase .ev-thumbs')?.getBoundingClientRect()
          return { stageWidth: stage?.width, headingBottom: heading?.bottom, contentTop: content?.top, contentBottom: content?.bottom, indexTop: index?.top }
        })
        check(Math.abs((showcase.stageWidth ?? 0) - width) < 1, `${route} ${width}: photo does not fill the width`)
        check((showcase.headingBottom ?? Infinity) < (showcase.contentTop ?? 0), `${route} ${width}: page heading overlaps slide text`)
        check((showcase.contentBottom ?? Infinity) < (showcase.indexTop ?? 0), `${route} ${width}: slide text overlaps the event index`)
        check(await page.locator('.ev-page-story h3').textContent() === 'Language use in multilingual primary classrooms in Uganda', `${route} ${width}: first slide is missing`)
        check(await page.locator('.ev-controls').count() === 0, `${route} ${width}: visible slideshow controls remain`)
        const stage = page.locator('.ev-page-showcase .ev-stage')
        const stageHeight = await stage.evaluate(element => element.getBoundingClientRect().height)
        await stage.click({ position: { x: width - 12, y: Math.floor(stageHeight * .42) } })
        await page.waitForFunction(() => document.querySelector('.ev-page-story h3')?.textContent === 'Translating health messages into Luganda for rural communities')
        check(await page.locator('.ev-page-story h3').textContent() === 'Translating health messages into Luganda for rural communities', `${route} ${width}: tap to advance failed`)
        await stage.focus()
        await page.keyboard.press('ArrowLeft')
        await page.waitForFunction(() => document.querySelector('.ev-page-story h3')?.textContent === 'Language use in multilingual primary classrooms in Uganda')
        check(await page.locator('.ev-page-story h3').textContent() === 'Language use in multilingual primary classrooms in Uganda', `${route} ${width}: keyboard previous failed`)
        await page.getByRole('button', { name: 'Show event 3' }).click()
        await page.waitForFunction(() => document.querySelector('.ev-page-story h3')?.textContent === 'Terminology development in Ugandan local languages')
        check(await page.locator('.ev-page-story h3').textContent() === 'Terminology development in Ugandan local languages', `${route} ${width}: slide selection failed`)
        if (width > 780) {
          await page.locator('.ev-page-showcase .ev-thumb').nth(1).hover()
          await page.waitForFunction(() => document.querySelector('.ev-page-story h3')?.textContent === 'Translating health messages into Luganda for rural communities')
          check(await page.locator('.ev-page-story h3').textContent() === 'Translating health messages into Luganda for rural communities', `${route} ${width}: thumbnail hover failed`)
        }
        check(await page.locator('.events-page-card').count() === 3, `${route} ${width}: sample event entries missing`)
        check((await page.locator('.events-page-note').innerText()).includes('Sample entries'), `${route} ${width}: sample notice missing`)
      }
      if (route === 'contact') {
        await page.locator('#quote-form button[type="submit"]').click()
        check(await page.locator('#quote-form :invalid').count() > 0, `${route} ${width}: required fields`)
        await page.locator('[name="name"]').fill('QA Visitor')
        await page.locator('[name="service"]').selectOption('Interpretation')
        await page.locator('[name="details"]').fill('We need interpretation for a community meeting in Kampala.')
        await page.locator('#quote-form button[type="submit"]').click()
        check((await page.locator('.form-feedback').innerText()).includes('email address or phone'), `${route} ${width}: contact method validation`)
        await page.locator('[name="email"]').fill('qa@example.test')
        await page.locator('#quote-form button[type="submit"]').click()
        check((await page.locator('.form-feedback').innerText()).includes('unavailable'), `${route} ${width}: unconfigured Make error state`)
      }
      const layout = await page.evaluate(() => ({ scrollWidth: document.documentElement.scrollWidth, viewport: innerWidth, broken: [...document.images].filter(image => !image.naturalWidth).map(image => image.src) }))
      check(layout.scrollWidth <= width, `${route} ${width}: overflow ${layout.scrollWidth}`)
      check(layout.broken.length === 0, `${route} ${width}: broken images ${layout.broken.join(',')}`)
      await page.close()
    }
    await context.close()
    console.log(`${width}: production routes checked`)
  }
  const shortDesktop = await browser.newPage({ viewport: { width: 1466, height: 768 }, reducedMotion: 'reduce' })
  await shortDesktop.goto('http://127.0.0.1:5190/events/', { waitUntil: 'networkidle' })
  await shortDesktop.evaluate(() => document.fonts.ready)
  const shortLayout = await shortDesktop.evaluate(() => {
    const heading = document.querySelector('.ev-page-showcase .ev-head').getBoundingClientRect()
    const story = document.querySelector('.ev-page-showcase .ev-page-story').getBoundingClientRect()
    return { headingBottom: heading.bottom, storyTop: story.top, scrollWidth: document.documentElement.scrollWidth }
  })
  check(shortLayout.headingBottom < shortLayout.storyTop, 'events short desktop: heading overlaps slide story')
  check(shortLayout.scrollWidth <= 1466, 'events short desktop: horizontal overflow')
  await shortDesktop.screenshot({ path: 'qa/production-events-1466x768.png' })
  await shortDesktop.close()
  const detailPage = await browser.newPage()
  await detailPage.goto('http://127.0.0.1:5190/services/', { waitUntil: 'networkidle' })
  await detailPage.getByRole('link', { name: 'Ask about translation' }).click()
  check(new URL(detailPage.url()).pathname === '/contact/', 'service enquiry link did not reach contact page')
  check(await detailPage.locator('[name="service"]').inputValue() === 'Translation', 'service enquiry did not preselect Translation')
  await detailPage.close()
  const navPage = await browser.newPage()
  await navPage.goto('http://127.0.0.1:5190/services/', { waitUntil: 'networkidle' })
  await navPage.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'About' }).click()
  check(new URL(navPage.url()).pathname === '/about/', 'main navigation did not open the About page')
  await navPage.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Team' }).click()
  check(new URL(navPage.url()).pathname === '/team/', 'main navigation did not open the Team page')
  await navPage.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Events' }).click()
  check(new URL(navPage.url()).pathname === '/events/', 'main navigation did not open the Events page')
  await navPage.close()
} finally { await browser.close() }
if (issues.length) { issues.forEach(issue => console.error(issue)); process.exitCode = 1 }
else console.log('Production route QA passed.')
