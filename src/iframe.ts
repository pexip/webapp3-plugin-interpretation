import iframeResizer from 'iframe-resizer'

export const initializeIFrame = (): void => {
  const pluginIFrame = getIFrame()
  if (pluginIFrame !== undefined) {
    const { style } = pluginIFrame
    style.position = 'absolute'
    style.display = 'block'
    style.margin = 'auto'
    style.border = '0'
    style.top = `${getMinimumTop()}px`
    style.right = '0'
    style.left = '0'
  }
  keepBelowHeader()

  // Take out overflow from body
  const [body] = document.getElementsByTagName('body')
  body.style.overflow = 'hidden'

  // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion -- no-unsafe-argument
  iframeResizer.iframeResizer({ sizeWidth: true }, pluginIFrame as HTMLElement)
}

export const toggleIFramePointerEvents = (enable: boolean): void => {
  const pluginIFrame = getIFrame()
  if (pluginIFrame !== undefined) {
    const { style } = pluginIFrame
    if (enable) {
      style.pointerEvents = 'inherit'
      parent.document.body.style.cursor = 'inherit'
    } else {
      style.pointerEvents = 'none'
      parent.document.body.style.cursor = 'grabbing'
    }
  }
}

export const moveIFrame = (x: number, y: number): void => {
  const pluginIFrame = getIFrame()

  const xMargin = 23
  const yMargin = 20

  let newX = x - xMargin
  let newY = y - yMargin

  if (pluginIFrame !== undefined) {
    newX = Math.max(0, newX)
    newY = Math.max(getMinimumTop(), newY)
    newX = Math.min(
      newX,
      parent.window.innerWidth - parseInt(pluginIFrame.style.width, 10)
    )
    newY = Math.min(
      newY,
      parent.window.innerHeight - parseInt(pluginIFrame.style.height, 10)
    )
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

// Keep the plugin below the Web App 3 header
const getMinimumTop = (): number => {
  const header = parent.document.querySelector('[data-testid="header-core"]')
  return header !== null ? Math.ceil(header.getBoundingClientRect().bottom) : 0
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
