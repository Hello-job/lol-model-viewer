import { mkdir } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { chromium } from 'playwright-core'
import { PNG } from 'pngjs'

const chromePath = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const url = process.env.CHAMPIONS_URL ?? 'http://localhost:5173/src/ui/champions/index.html'
const outputDir = resolve(import.meta.dirname, '../tmp/verification')

function analyzePng(buffer) {
  const png = PNG.sync.read(buffer)
  let brightPixels = 0
  let saturatedPixels = 0
  let sum = 0
  let sumSquares = 0
  let samples = 0

  for (let index = 0; index < png.data.length; index += 16) {
    const red = png.data[index]
    const green = png.data[index + 1]
    const blue = png.data[index + 2]
    const alpha = png.data[index + 3]
    if (alpha < 10) continue

    const luminance = 0.2126 * red + 0.7152 * green + 0.0722 * blue
    const saturation = Math.max(red, green, blue) - Math.min(red, green, blue)
    if (luminance > 32) brightPixels += 1
    if (saturation > 28) saturatedPixels += 1
    sum += luminance
    sumSquares += luminance * luminance
    samples += 1
  }

  const mean = samples ? sum / samples : 0
  const variance = samples ? sumSquares / samples - mean * mean : 0

  return {
    width: png.width,
    height: png.height,
    brightRatio: Number((brightPixels / Math.max(samples, 1)).toFixed(3)),
    saturatedRatio: Number((saturatedPixels / Math.max(samples, 1)).toFixed(3)),
    luminanceStdDev: Number(Math.sqrt(Math.max(variance, 0)).toFixed(2)),
  }
}

async function verifyViewport(page, name, viewport) {
  await page.setViewportSize(viewport)
  await page.goto(url, { waitUntil: 'domcontentloaded' })
  await page.waitForSelector('canvas', { state: 'visible', timeout: 15000 })
  await page.waitForFunction(() => [...document.images].every((image) => image.complete && image.naturalWidth > 0))
  await page.waitForTimeout(1800)

  const layout = await page.evaluate(() => {
    const rectFor = (selector) => {
      const node = document.querySelector(selector)
      if (!node) return null
      const rect = node.getBoundingClientRect()
      return {
        bottom: Math.round(rect.bottom),
        height: Math.round(rect.height),
        left: Math.round(rect.left),
        right: Math.round(rect.right),
        top: Math.round(rect.top),
        width: Math.round(rect.width),
      }
    }

    const shell = document.querySelector('.champion-select-shell')
    return {
      bodyWidth: document.body.scrollWidth,
      viewportWidth: window.innerWidth,
      shell: shell ? Math.round(shell.getBoundingClientRect().width) : 0,
      roster: rectFor('.roster-panel'),
      stage: rectFor('.hero-stage-panel'),
      info: rectFor('.info-panel'),
      command: rectFor('.command-bar'),
      profile: rectFor('.profile-header'),
    }
  })

  const screenshotPath = resolve(outputDir, `${name}.png`)
  await mkdir(dirname(screenshotPath), { recursive: true })
  const screenshot = await page.screenshot({ path: screenshotPath, fullPage: false })
  const canvas = page.locator('canvas')
  const box = await canvas.boundingBox()
  if (!box) throw new Error(`No canvas box for ${name}`)
  const canvasPng = await page.screenshot({ clip: box })

  return {
    viewport,
    layout,
    screenshot: screenshotPath,
    pageMetrics: analyzePng(screenshot),
    canvasMetrics: analyzePng(canvasPng),
  }
}

const browser = await chromium.launch({
  executablePath: chromePath,
  headless: true,
  args: ['--use-gl=swiftshader', '--no-sandbox'],
})

const page = await browser.newPage()
const consoleErrors = []
page.on('console', (message) => {
  if (message.type() === 'error') consoleErrors.push(message.text())
})
page.on('pageerror', (error) => {
  consoleErrors.push(error.message)
})

const desktop = await verifyViewport(page, 'champions-desktop', { width: 1672, height: 941 })
const mobile = await verifyViewport(page, 'champions-mobile', { width: 390, height: 844 })

await browser.close()

const desktopNoOverlap =
  desktop.layout.roster &&
  desktop.layout.stage &&
  desktop.layout.info &&
  desktop.layout.roster.right <= desktop.layout.stage.left + 1 &&
  desktop.layout.stage.right <= desktop.layout.info.left + 1
const mobileNoOverflow = mobile.layout.bodyWidth <= mobile.layout.viewportWidth + 2
const canvasNonBlank =
  desktop.canvasMetrics.brightRatio > 0.04 &&
  desktop.canvasMetrics.luminanceStdDev > 8

const report = {
  url,
  consoleErrors,
  checks: {
    desktopNoOverlap,
    mobileNoOverflow,
    canvasNonBlank,
  },
  desktop,
  mobile,
}

console.log(JSON.stringify(report, null, 2))

if (consoleErrors.length > 0 || !desktopNoOverlap || !mobileNoOverflow || !canvasNonBlank) {
  process.exitCode = 1
}
