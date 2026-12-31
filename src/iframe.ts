import { PluginError } from './PluginError'

const MINIMUM_LEFT = 0
const NO_HEADER_HEIGHT = 0

export const initializeIFrame = (): void => {
  const pluginIFrame = getIFrame()
  if (pluginIFrame === undefined) {
    throw new PluginError('Plugin iframe not found')
  }
  const { style } = pluginIFrame
  style.position = 'absolute'
  style.display = 'block'
  style.margin = 'auto'
  style.border = '0'
  style.top = `${getMinimumTop()}px`
  style.right = '0'
  style.left = '0'
  style.overflow = 'hidden'
  keepBelowHeader()

  const { body } = document
  body.style.margin = '0'
  body.style.overflow = 'hidden'
  body.style.height = 'auto'
  document.documentElement.style.height = 'auto'
  // Measure the content, not the iframe viewport, so it can also shrink.
  body.style.width = 'max-content'

  const resize = (): void => {
    const { width, height } = body.getBoundingClientRect()
    style.width = `${Math.ceil(width)}px`
    style.height = `${Math.ceil(height)}px`
  }
  const observer = new ResizeObserver(resize)
  observer.observe(body, { box: 'border-box' })
  resize()
}

export const getIFramePosition = (): { left: number; top: number } => {
  const pluginIFrame = getIFrame()
  if (pluginIFrame === undefined) {
    throw new PluginError('Plugin iframe not found')
  }
  const { offsetLeft: left, offsetTop: top } = pluginIFrame
  return { left, top }
}

export const moveIFrame = (left: number, top: number): void => {
  const pluginIFrame = getIFrame()

  if (pluginIFrame !== undefined) {
    const maximumLeft =
      parent.window.innerWidth - parseInt(pluginIFrame.style.width, 10)
    const maximumTop =
      parent.window.innerHeight - parseInt(pluginIFrame.style.height, 10)
    // Apply the minimums last, so the drag handle is always reachable even if
    // the dialog doesn't fit in the viewport
    const newX = Math.max(MINIMUM_LEFT, Math.min(left, maximumLeft))
    const newY = Math.max(getMinimumTop(), Math.min(top, maximumTop))
    const { style } = pluginIFrame
    style.position = 'absolute'
    style.left = `${newX}px`
    style.top = `${newY}px`
    style.right = 'inherit'
  }
}

// The header may render after the plugin loads, so keep the iframe below it
const keepBelowHeader = (): void => {
  const adjust = (): void => {
    const pluginIFrame = getIFrame()
    if (pluginIFrame === undefined) return
    const minimumTop = getMinimumTop()
    if (parseInt(pluginIFrame.style.top, 10) < minimumTop) {
      pluginIFrame.style.top = `${minimumTop}px`
    }
  }
  adjust()
  const observer = new MutationObserver(adjust)
  observer.observe(parent.document.body, { childList: true, subtree: true })
  parent.window.addEventListener('resize', adjust)
}

// Keep the plugin below the Web App 3 header. After some inactivity, the web app
// slides the header out of the screen with a transform. Use the layout position,
// which ignores transforms, to keep its space reserved while it's hidden.
const getMinimumTop = (): number => {
  const header = parent.document.querySelector<HTMLElement>(
    '[data-testid="header-core"]'
  )
  let bottom = header?.offsetHeight ?? NO_HEADER_HEIGHT
  let element = header
  while (element !== null) {
    bottom += element.offsetTop
    // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion -- instanceof fails for elements of the parent window
    element = element.offsetParent as HTMLElement | null
  }
  return bottom
}

const getIFrame = (): HTMLIFrameElement | undefined => {
  const { location } = document
  const { href: url } = location
  const iframes = [...window.parent.document.getElementsByTagName('iframe')]
  const secondPartIndex = 1
  // Ignore the protocol when comparing
  const pluginIFrame = iframes.find(
    (iframe) =>
      iframe.src.split('//')[secondPartIndex] ===
      url.split('//')[secondPartIndex]
  )
  return pluginIFrame
}
