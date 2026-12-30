import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { initializeIFrame } from './iframe'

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

  it('preserves placement below the header', () => {
    const header = document.createElement('header')
    header.dataset.testid = 'header-core'
    document.body.append(header)
    vi.spyOn(header, 'getBoundingClientRect').mockReturnValue(
      new DOMRect(0, 0, 1000, 85.5)
    )

    try {
      initializeIFrame()

      expect(iframe.style.top).toBe('86px')
      expect(iframe.style.position).toBe('absolute')
      expect(iframe.style.left).toBe('0px')
      expect(iframe.style.right).toBe('0px')
    } finally {
      header.remove()
    }
  })

  it('reports a missing plugin iframe explicitly', () => {
    iframe.remove()

    expect(initializeIFrame).toThrow('Plugin iframe not found')
    expect(observe).not.toHaveBeenCalled()
  })
})
