import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { initializeIFrame, moveIFrame } from './iframe'

const ORIGIN = 0
const DIALOG_WIDTH = 320
const DIALOG_HEIGHT = 193
const SMALL_VIEWPORT = 250
const DRAG_LEFT = 100
const DRAG_TOP = 200
const HEADER_OFFSET = 30
const HEADER_HEIGHT = 55
const HEADER_WIDTH = 1000
const HEADER_BOTTOM = '85px'

const mockContentSize = (width: number, height: number): void => {
  vi.spyOn(document.body, 'getBoundingClientRect').mockReturnValue(
    new DOMRect(ORIGIN, ORIGIN, width, height)
  )
}

describe('initializeIFrame', () => {
  let iframe = document.createElement('iframe')
  let resize = (): void => undefined
  const observe = vi.fn()

  beforeEach(() => {
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(callback: () => void) {
          resize = callback
        }

        observe = observe
      }
    )
    vi.stubGlobal(
      'MutationObserver',
      class {
        observe = vi.fn()
      }
    )
    vi.spyOn(window, 'addEventListener').mockImplementation(() => undefined)
    iframe = document.createElement('iframe')
    const { location } = window
    const { href } = location
    iframe.src = href
    document.body.append(iframe)
  })

  afterEach(() => {
    iframe.remove()
    document.body.removeAttribute('style')
    document.documentElement.removeAttribute('style')
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
    vi.clearAllMocks()
  })

  it('sizes the iframe to its content without exchanging resizer messages', () => {
    mockContentSize(DIALOG_WIDTH, DIALOG_HEIGHT)
    const postMessage = vi.spyOn(window, 'postMessage')

    initializeIFrame()

    expect(iframe.style.width).toBe('320px')
    expect(iframe.style.height).toBe('193px')
    expect(document.body.style.width).toBe('max-content')
    expect(document.body.style.margin).toBe('0px')
    expect(observe).toHaveBeenCalledWith(document.body, { box: 'border-box' })
    expect(postMessage).not.toHaveBeenCalled()
  })

  it('grows, shrinks and collapses with the content, rounding up fractional sizes', () => {
    const largeWidth = 400.2
    const largeHeight = 250.5
    const smallWidth = 200
    const smallHeight = 100
    const collapsed = 0
    mockContentSize(DIALOG_WIDTH, DIALOG_HEIGHT)
    initializeIFrame()

    mockContentSize(largeWidth, largeHeight)
    resize()
    expect(iframe.style.width).toBe('401px')
    expect(iframe.style.height).toBe('251px')

    mockContentSize(smallWidth, smallHeight)
    resize()
    expect(iframe.style.width).toBe('200px')
    expect(iframe.style.height).toBe('100px')

    mockContentSize(collapsed, collapsed)
    resize()
    expect(iframe.style.width).toBe('0px')
    expect(iframe.style.height).toBe('0px')
  })

  describe('with the Web App 3 header', () => {
    let container = document.createElement('div')

    beforeEach(() => {
      container = document.createElement('div')
      const header = document.createElement('header')
      header.dataset.testid = 'header-core'
      container.append(header)
      document.body.append(container)
      // jsdom doesn't implement layout
      Object.defineProperties(container, {
        offsetTop: { value: HEADER_OFFSET }
      })
      Object.defineProperties(header, {
        offsetHeight: { value: HEADER_HEIGHT },
        offsetTop: { value: ORIGIN },
        offsetParent: { value: container }
      })
      // The header is hidden by inactivity, so it's displayed out of the screen
      vi.spyOn(header, 'getBoundingClientRect').mockReturnValue(
        new DOMRect(ORIGIN, -HEADER_HEIGHT, HEADER_WIDTH, HEADER_HEIGHT)
      )
    })

    afterEach(() => {
      container.remove()
    })

    it('places the iframe below the header', () => {
      initializeIFrame()

      expect(iframe.style.top).toBe(HEADER_BOTTOM)
      expect(iframe.style.position).toBe('absolute')
      expect(iframe.style.left).toBe('0px')
      expect(iframe.style.right).toBe('0px')
    })

    it('does not move the iframe over the space of the hidden header', () => {
      initializeIFrame()

      moveIFrame(DRAG_LEFT, DRAG_TOP)
      expect(iframe.style.top).toBe('200px')

      moveIFrame(DRAG_LEFT, ORIGIN)
      expect(iframe.style.top).toBe(HEADER_BOTTOM)
    })

    it('stays below the header when the dialog does not fit in the viewport', () => {
      vi.stubGlobal('innerHeight', SMALL_VIEWPORT)
      mockContentSize(DIALOG_WIDTH, DIALOG_HEIGHT)
      initializeIFrame()

      moveIFrame(DRAG_LEFT, DRAG_TOP)
      expect(iframe.style.top).toBe(HEADER_BOTTOM)
    })
  })

  it('keeps the left edge visible when the dialog is wider than the viewport', () => {
    vi.stubGlobal('innerWidth', SMALL_VIEWPORT)
    mockContentSize(DIALOG_WIDTH, DIALOG_HEIGHT)
    initializeIFrame()

    moveIFrame(DRAG_LEFT, DRAG_TOP)
    expect(iframe.style.left).toBe('0px')
  })

  it('reports a missing plugin iframe explicitly', () => {
    iframe.remove()

    expect(initializeIFrame).toThrow('Plugin iframe not found')
    expect(observe).not.toHaveBeenCalled()
  })
})
