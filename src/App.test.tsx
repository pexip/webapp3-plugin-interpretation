import React, { type ReactElement } from 'react'
import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { App } from './App'

vi.mock('@pexip/plugin-api', () => ({
  registerPlugin: vi.fn()
}))

vi.mock('@pexip/components', () => ({
  ThemeProvider: (props: { children: ReactElement }) => (
    <div data-testid="App">{props.children}</div>
  )
}))

vi.mock('./Widget/Widget', () => ({
  Widget: () => <div data-testid="Widget"></div>
}))

vi.mock('./button', () => ({
  initializeButton: vi.fn(),
  refreshContextButton: vi.fn(),
  setButtonActive: vi.fn(async () => {
    await Promise.resolve()
  })
}))

vi.mock('./events', () => ({
  initializeEvents: vi.fn(),
  refreshContextEvents: vi.fn()
}))

vi.mock('./config', () => ({
  config: vi.fn()
}))

let mockConnected = false
let mockMinimized = false
vi.mock('./InterpretationContext/InterpretationContext', () => ({
  useInterpretationContext: () => ({
    state: {
      connected: mockConnected,
      minimized: mockMinimized
    }
  })
}))

describe('App', () => {
  it('should render', () => {
    render(<App />)
    const app = screen.getByTestId('App')
    expect(app).toBeInTheDocument()
  })

  it("shouldn't display the Widget on load", () => {
    mockConnected = false
    mockMinimized = false
    render(<App />)
    const widget = screen.queryByTestId('Widget')
    expect(widget).not.toBeInTheDocument()
  })

  it("shouldn't display the Widget if it's connected and minimized", () => {
    mockConnected = true
    mockMinimized = true
    render(<App />)
    const widget = screen.queryByTestId('Widget')
    expect(widget).not.toBeInTheDocument()
  })

  it("shouldn't display the Widget if is not connected connected and is minimized", () => {
    mockConnected = false
    mockMinimized = true
    render(<App />)
    const widget = screen.queryByTestId('Widget')
    expect(widget).not.toBeInTheDocument()
  })

  it("should display the Widget once it's connected and not minimized", () => {
    mockConnected = true
    mockMinimized = false
    render(<App />)
    const widget = screen.queryByTestId('Widget')
    expect(widget).toBeInTheDocument()
  })
})
