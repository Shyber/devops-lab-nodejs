import crypto from 'node:crypto'
import { expect, test } from '@playwright/test'

const seed = process.env.CIRS_E2E_TEST_SEED
if (!seed) throw new Error('Run the suite through its isolated Playwright configuration')
const suffix = seed.slice(0, 8)
const password = `Isolated-${crypto.createHash('sha256').update(seed).digest('hex').slice(0, 24)}!`
const admin = { name: 'E2E Administrator', email: `admin-${suffix}@example.test`, password }
const reporter = { name: 'E2E Reporter', email: `reporter-${suffix}@example.test`, password, role: 'USER', active: true }
const otherReporter = { name: 'E2E Other Reporter', email: `other-${suffix}@example.test`, password, role: 'USER', active: true }
const analyst = { name: 'E2E Analyst', email: `analyst-${suffix}@example.test`, password, role: 'ANALYST', active: true }
const description = 'A suspicious email appeared on a campus device during this isolated automated test.'
let adminToken
let reporterToken
let otherToken
let analystToken
let analystId
let categoryId
let pageErrors

test.beforeEach(async ({ page }) => {
  pageErrors = []
  page.on('pageerror', error => pageErrors.push(error.message))
})
test.afterEach(async () => { expect(pageErrors, 'No uncaught browser errors').toEqual([]) })

async function call (request, method, path, token, body) {
  return request.fetch(path, { method, headers: token ? { Authorization: `Bearer ${token}` } : {}, ...(body === undefined ? {} : { data: body }) })
}
async function json (request, method, path, token, body) {
  const response = await call(request, method, path, token, body)
  expect(response.ok(), `${method} ${path} should succeed`).toBeTruthy()
  return response.status() === 204 ? null : response.json()
}
async function signIn (page, account) {
  await page.goto('login')
  await page.getByLabel(/^email$/i).fill(account.email)
  await page.getByLabel(/^password$/i).fill(password)
  await page.getByRole('button', { name: /^sign in$/i }).click()
  await expect(page.getByRole('button', { name: /sign out|log out/i })).toBeVisible()
}
async function createIncident (request, title, token = reporterToken) {
  return json(request, 'POST', '/api/incidents', token, { title, description, categoryId })
}

test.beforeAll(async ({ browser, request }) => {
  const status = await json(request, 'GET', '/api/setup/status')
  if (status.required) {
    const page = await browser.newPage()
    await page.goto('http://127.0.0.1:' + (process.env.CIRS_E2E_FRONTEND_PORT || 5188) + '/ui/login')
    await page.getByLabel(/^(full )?name$/i).fill(admin.name)
    await page.getByLabel(/^email$/i).fill(admin.email)
    await page.getByLabel(/^password$/i).fill(password)
    await page.getByRole('button', { name: /create.*administrator|complete setup/i }).click()
    await expect.poll(async () => (await json(request, 'GET', '/api/setup/status')).required).toBe(false)
    await page.close()
  }

  adminToken = (await json(request, 'POST', '/api/auth/login', undefined, { email: admin.email, password })).token
  // Only test-created accounts are inserted, in a newly-created disposable database.
  // The login endpoint accepts email/password only.
  const existing = await json(request, 'GET', '/api/users', adminToken)
  for (const account of [reporter, otherReporter, analyst]) {
    const result = existing.find(row => row.email === account.email) || await json(request, 'POST', '/api/users', adminToken, account)
    if (account === analyst) analystId = result.id
  }
  reporterToken = (await json(request, 'POST', '/api/auth/login', undefined, { email: reporter.email, password })).token
  otherToken = (await json(request, 'POST', '/api/auth/login', undefined, { email: otherReporter.email, password })).token
  analystToken = (await json(request, 'POST', '/api/auth/login', undefined, { email: analyst.email, password })).token
  categoryId = (await json(request, 'GET', '/api/categories', reporterToken))[0].id
})

test('proxy connects the React app to the real API and clean data is empty', async ({ page, request }) => {
  const greeting = await json(request, 'GET', '/api')
  expect(greeting.ok).toBe(true)
  expect(greeting.message).toMatch(/CIRS|Cyber Incident/i)
  await signIn(page, reporter)
  await expect(page.getByRole('heading', { name: 'My overview' })).toBeVisible()
  await expect(page.getByLabel('Open incidents', { exact: true }).locator('strong')).toHaveText('0')
  await expect(page.getByText('No incidents yet. New reports will appear here.')).toBeVisible()
  await page.getByRole('link', { name: /^incidents$|^my incidents$/i }).first().click()
  await expect(page.getByText('No incidents to show yet.')).toBeVisible()
})

test('controlled creation keeps input on failure, then creates a real report', async ({ page }) => {
  await signIn(page, reporter)
  await page.goto('incidents/new')
  const title = `Controlled form ${suffix}`
  await page.getByLabel('Title', { exact: true }).fill(title)
  await page.getByRole('textbox', { name: /^Description/ }).fill(description)
  await page.getByRole('combobox', { name: 'Category', exact: true }).selectOption(String(categoryId))
  const failOnce = route => route.request().method() === 'POST'
    ? route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ error: true, message: 'Temporary test outage. Please retry.' }) })
    : route.continue()
  await page.route('**/api/incidents', failOnce)
  await page.getByRole('button', { name: 'Submit incident' }).click()
  await expect(page.getByRole('alert')).toContainText('Temporary test outage')
  await expect(page.getByLabel('Title', { exact: true })).toHaveValue(title)
  await expect(page.getByRole('textbox', { name: /^Description/ })).toHaveValue(description)
  await page.unroute('**/api/incidents', failOnce)
  await page.getByRole('button', { name: 'Submit incident' }).click()
  await expect(page.getByRole('heading', { name: title, exact: true })).toBeVisible()
  await expect(page).toHaveURL(/\/ui\/incidents\/\d+$/)
})

test('a report can be edited and a deletable row disappears without document reload', async ({ page, request }) => {
  const incident = await createIncident(request, `Editable report ${suffix}`)
  await signIn(page, reporter)
  await page.goto(`incidents/${incident.id}`)
  await page.getByRole('button', { name: 'Edit incident' }).click()
  const updatedTitle = `Updated report ${suffix}`
  await page.getByLabel('Incident title', { exact: true }).fill(updatedTitle)
  await page.getByRole('button', { name: 'Save changes', exact: true }).click()
  await expect(page.getByRole('heading', { name: updatedTitle, exact: true })).toBeVisible()
  await page.getByRole('link', { name: 'Back to incidents', exact: true }).click()
  const row = page.getByRole('row').filter({ hasText: updatedTitle })
  await expect(row).toBeVisible()
  let documentNavigations = 0
  const onNavigation = frame => { if (frame === page.mainFrame()) documentNavigations += 1 }
  page.on('framenavigated', onNavigation)
  page.once('dialog', dialog => dialog.accept())
  await row.getByRole('button', { name: `Delete incident ${incident.id}`, exact: true }).click()
  await expect(row).toHaveCount(0)
  expect(documentNavigations).toBe(0)
  page.off('framenavigated', onNavigation)
  expect((await call(request, 'GET', `/api/incidents/${incident.id}`, reporterToken)).status()).toBe(404)
})

test('analyst assignment and workflow write to MongoDB and closed reports are read-only', async ({ page, request }) => {
  const incident = await createIncident(request, `Workflow report ${suffix}`)
  await signIn(page, analyst)
  await page.goto(`incidents/${incident.id}`)
  await page.getByRole('combobox', { name: 'Analyst', exact: true }).selectOption(String(analystId))
  await page.getByRole('button', { name: 'Assign analyst', exact: true }).click()
  await expect(page.getByRole('combobox', { name: 'Next status', exact: true }).getByRole('option', { name: 'in progress', exact: true })).toHaveCount(1)
  await page.getByRole('combobox', { name: 'Next status', exact: true }).selectOption('IN_PROGRESS')
  await page.getByRole('button', { name: 'Update status', exact: true }).click()
  await expect(page.getByRole('combobox', { name: 'Next status', exact: true }).getByRole('option', { name: 'resolved', exact: true })).toHaveCount(1)
  await page.getByRole('combobox', { name: 'Priority', exact: true }).selectOption('CRITICAL')
  await page.getByRole('button', { name: 'Update priority', exact: true }).click()
  await expect.poll(async () => (await json(request, 'GET', `/api/incidents/${incident.id}`, analystToken)).priority).toBe('CRITICAL')
  await page.getByRole('combobox', { name: 'Next status', exact: true }).selectOption('RESOLVED')
  await page.getByRole('textbox', { name: /^Reason/ }).fill('The suspicious message was isolated and the device was checked.')
  await page.getByRole('button', { name: 'Update status', exact: true }).click()
  await expect(page.getByRole('combobox', { name: 'Next status', exact: true }).getByRole('option', { name: 'closed', exact: true })).toHaveCount(1)
  await page.getByRole('combobox', { name: 'Next status', exact: true }).selectOption('CLOSED')
  await page.getByRole('button', { name: 'Update status', exact: true }).click()
  await expect(page.getByText('This incident is closed and is read-only.')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Edit incident', exact: true })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Add comment', exact: true })).toHaveCount(0)
  const saved = await json(request, 'GET', `/api/incidents/${incident.id}`, analystToken)
  expect(saved.status).toBe('CLOSED')
  expect(saved.assignedAnalystId).toBe(analystId)
  expect(saved.history.some(change => change.action === 'STATUS_CHANGED')).toBe(true)
  expect((await call(request, 'PATCH', `/api/incidents/${incident.id}/priority`, analystToken, { priority: 'LOW' })).status()).toBe(409)
})

test('internal notes stay private and another reporter cannot read the incident', async ({ page, request }) => {
  const incident = await createIncident(request, `Privacy report ${suffix}`)
  const privateText = `Internal investigation ${suffix}`
  const publicText = `Public update ${suffix}`
  await signIn(page, analyst)
  await page.goto(`incidents/${incident.id}`)
  await page.getByLabel('Comment', { exact: true }).fill(privateText)
  await page.getByLabel('Internal note (IT only)', { exact: true }).check()
  await page.getByRole('button', { name: 'Add comment', exact: true }).click()
  await expect(page.getByText(privateText, { exact: true })).toBeVisible()
  await page.getByLabel('Comment', { exact: true }).fill(publicText)
  await page.getByRole('button', { name: 'Add comment', exact: true }).click()
  await expect(page.getByText(publicText, { exact: true })).toBeVisible()
  await page.getByRole('button', { name: /sign out|log out/i }).click()
  await signIn(page, reporter)
  await page.goto(`incidents/${incident.id}`)
  await expect(page.getByText(publicText, { exact: true })).toBeVisible()
  await expect(page.getByText(privateText, { exact: true })).toHaveCount(0)
  await expect(page.getByLabel('Internal note (IT only)', { exact: true })).toHaveCount(0)
  const publicComments = await json(request, 'GET', `/api/incidents/${incident.id}/comments`, reporterToken)
  expect(publicComments.every(comment => !comment.isInternal)).toBe(true)
  expect((await call(request, 'GET', `/api/incidents/${incident.id}`, otherToken)).status()).toBe(404)
  expect((await call(request, 'GET', '/api/users', reporterToken)).status()).toBe(403)
})

test('administrator creates and deactivates categories with immediate list updates', async ({ page, request }) => {
  await signIn(page, admin)
  await page.goto('categories')
  const categoryName = `E2E category ${suffix}`
  await page.getByLabel('Category name', { exact: true }).fill(categoryName)
  await page.getByRole('button', { name: 'Create category', exact: true }).click()
  const row = page.getByRole('row').filter({ hasText: categoryName })
  await expect(row.getByText('Active', { exact: true })).toBeVisible()
  await row.getByRole('button', { name: `Deactivate ${categoryName}`, exact: true }).click()
  await expect(row.getByText('Inactive', { exact: true })).toBeVisible()
  const available = await json(request, 'GET', '/api/categories', reporterToken)
  expect(available.some(category => category.name === categoryName)).toBe(false)
})

test('administrator creates accounts and the last active administrator stays protected', async ({ page, request }) => {
  await signIn(page, admin)
  await page.goto('accounts')
  const name = `E2E additional user ${suffix}`
  await page.getByLabel('Full name', { exact: true }).fill(name)
  await page.getByLabel('Email', { exact: true }).fill(`additional-${suffix}@example.test`)
  await page.getByLabel('Initial password', { exact: true }).fill(password)
  await page.getByRole('button', { name: 'Create account', exact: true }).click()
  const row = page.getByRole('row').filter({ hasText: name })
  await expect(row.getByText('Active', { exact: true })).toBeVisible()
  page.once('dialog', dialog => dialog.accept())
  await row.getByRole('button', { name: `Deactivate ${name}`, exact: true }).click()
  await expect(row.getByText('Inactive', { exact: true })).toBeVisible()
  page.once('dialog', dialog => dialog.accept())
  await page.getByRole('button', { name: `Deactivate ${admin.name}`, exact: true }).click()
  await expect(page.getByRole('alert')).toContainText('last active administrator')
  const accounts = await json(request, 'GET', '/api/users', adminToken)
  expect(accounts.find(account => account.email === admin.email).active).toBe(true)
})

test('dashboard shows real counts, deep links survive reload and mobile layout stays inside the viewport', async ({ page, request }, testInfo) => {
  await signIn(page, analyst)
  const metrics = await json(request, 'GET', '/api/metrics', analystToken)
  await page.getByRole('button', { name: 'Refresh dashboard', exact: true }).click()
  await expect(page.getByLabel('Open incidents', { exact: true }).locator('strong')).toHaveText(String(metrics.activeIncidents))
  await expect(page.getByLabel('Critical alerts', { exact: true }).locator('strong')).toHaveText(String(metrics.criticalAlerts))
  await expect(page.getByLabel('Online analysts', { exact: true }).locator('strong')).toHaveText(String(metrics.onlineAnalysts))
  for (const card of await page.locator('.metric-card').all()) {
    const blocks = await card.locator(':scope > span, :scope > strong').evaluateAll(elements => elements.map(element => {
      const box = element.getBoundingClientRect()
      return { top: box.top, bottom: box.bottom }
    }))
    for (let index = 1; index < blocks.length; index += 1) expect(blocks[index].top).toBeGreaterThanOrEqual(blocks[index - 1].bottom - 1)
  }
  await page.screenshot({ path: testInfo.outputPath('dashboard-desktop.png'), fullPage: true })
  const incidents = await json(request, 'GET', '/api/incidents', analystToken)
  const productionPage = await request.get(`http://127.0.0.1:${process.env.CIRS_E2E_BACKEND_PORT || 3108}/ui/incidents/${incidents[0].id}`)
  expect(productionPage.status()).toBe(200)
  expect(await productionPage.text()).toMatch(/\/ui\/assets\/.+\.js/)
  await page.goto(`incidents/${incidents[0].id}`)
  await page.reload()
  await expect(page.getByRole('heading', { name: incidents[0].title, exact: true })).toBeVisible()
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('./')
  await expect(page.getByRole('heading', { name: 'Security overview', exact: true })).toBeVisible()
  await expect(page.getByLabel('Open incidents', { exact: true }).locator('strong')).toHaveText(String(metrics.activeIncidents))
  await expect(page.getByRole('heading', { name: 'Recently updated incidents', exact: true })).toBeVisible()
  const overflows = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)
  expect(overflows).toBe(false)
  await page.screenshot({ path: testInfo.outputPath('dashboard-mobile.png'), fullPage: true })
})

test('session revocation blocks further API access and users cannot write metrics', async ({ request }) => {
  const session = await json(request, 'POST', '/api/auth/login', undefined, { email: otherReporter.email, password })
  expect((await call(request, 'GET', '/api/incidents/my', session.token)).status()).toBe(200)
  await json(request, 'POST', '/api/auth/logout', session.token)
  expect((await call(request, 'GET', '/api/incidents/my', session.token)).status()).toBe(401)
  expect((await call(request, 'GET', '/api/incidents')).status()).toBe(401)
  expect((await call(request, 'POST', '/api/metrics', reporterToken, {})).status()).toBe(403)
  expect((await call(request, 'POST', '/api/metrics', analystToken, {})).status()).toBe(405)
})

test('a late 401 from an older token cannot revoke a newly established browser session', async ({ page }) => {
  await page.goto('login')
  await expect(page.getByLabel(/^email$/i)).toBeVisible()
  const result = await page.evaluate(async () => {
    const client = await import('/ui/src/lib/api.js')
    const originalFetch = window.fetch
    let respond
    let events = 0
    const expired = () => { events += 1 }
    window.addEventListener('cirs:unauthorized', expired)
    try {
      window.fetch = (input, options) => input === '/api/late-session-test'
        ? new Promise(resolve => { respond = resolve })
        : originalFetch(input, options)
      client.setToken('fixture-old-token')
      const oldRequest = client.api('/api/late-session-test').catch(error => error.status)
      client.setToken('fixture-new-token')
      respond(new Response(JSON.stringify({ message: 'Expired old session' }), { status: 401, headers: { 'Content-Type': 'application/json' } }))
      const status = await oldRequest
      return { status, token: client.getToken(), events }
    } finally {
      window.fetch = originalFetch
      window.removeEventListener('cirs:unauthorized', expired)
      client.setToken(null)
    }
  })
  expect(result).toEqual({ status: 401, token: 'fixture-new-token', events: 0 })
})
