import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { initializeIFrame, moveIFrame } from './iframe'

describe('initializeIFrame', () => {
  let iframe: HTMLIFrameElement
  let resize: () => void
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
    iframe.src = window.location.href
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
    vi.spyOn(document.body, 'getBoundingClientRect').mockReturnValue(
      new DOMRect(0, 0, 320, 193)
    )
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
    const getBounds = vi
      .spyOn(document.body, 'getBoundingClientRect')
      .mockReturnValue(new DOMRect(0, 0, 320, 193))
    initializeIFrame()

    getBounds.mockReturnValue(new DOMRect(0, 0, 400.2, 250.5))
    resize()
    expect(iframe.style.width).toBe('401px')
    expect(iframe.style.height).toBe('251px')

    getBounds.mockReturnValue(new DOMRect(0, 0, 200, 100))
    resize()
    expect(iframe.style.width).toBe('200px')
    expect(iframe.style.height).toBe('100px')

    getBounds.mockReturnValue(new DOMRect())
    resize()
    expect(iframe.style.width).toBe('0px')
    expect(iframe.style.height).toBe('0px')
  })

  describe('with the Web App 3 header', () => {
    let container: HTMLElement

    beforeEach(() => {
      container = document.createElement('div')
      const header = document.createElement('header')
      header.dataset.testid = 'header-core'
      container.append(header)
      document.body.append(container)
      // jsdom doesn't implement layout
      Object.defineProperties(container, { offsetTop: { value: 30 } })
      Object.defineProperties(header, {
        offsetHeight: { value: 55 },
        offsetTop: { value: 0 },
        offsetParent: { value: container }
      })
      // The header is hidden by inactivity, so it's displayed out of the screen
      vi.spyOn(header, 'getBoundingClientRect').mockReturnValue(
        new DOMRect(0, -55, 1000, 55)
      )
    })

    afterEach(() => {
      container.remove()
    })

    it('places the iframe below the header', () => {
      initializeIFrame()

      expect(iframe.style.top).toBe('85px')
      expect(iframe.style.position).toBe('absolute')
      expect(iframe.style.left).toBe('0px')
      expect(iframe.style.right).toBe('0px')
    })

    it('does not move the iframe over the space of the hidden header', () => {
      initializeIFrame()

      moveIFrame(100, 200)
      expect(iframe.style.top).toBe('200px')

      moveIFrame(100, 0)
      expect(iframe.style.top).toBe('85px')
    })
  })

  it('reports a missing plugin iframe explicitly', () => {
    iframe.remove()

    expect(initializeIFrame).toThrow('Plugin iframe not found')
    expect(observe).not.toHaveBeenCalled()
  })
})
