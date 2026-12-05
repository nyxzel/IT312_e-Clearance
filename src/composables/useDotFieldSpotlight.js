import { onBeforeUnmount, onMounted } from 'vue'

/**
 * Renders the Causal-inspired dot/plus field canvas inside `containerRef`
 * with an optional sage-green radial pointer spotlight.
 */
export function useDotFieldSpotlight(containerRef, canvasRef, options = {}) {
  const { step = 22, baseStrokeAlpha = 0.16, baseFillAlpha = 0.18 } = options
  let context = null
  let resizeObserver = null
  let pointerFrame = 0
  let pointerTarget = { x: 0, y: 0 }
  let pointerPosition = { x: 0, y: 0 }
  let pointerActive = false

  const drawField = () => {
    const container = containerRef.value
    const canvas = canvasRef.value
    if (!container || !canvas || !context) return

    const bounds = container.getBoundingClientRect()
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2)
    const width = Math.max(1, Math.round(bounds.width * pixelRatio))
    const height = Math.max(1, Math.round(bounds.height * pixelRatio))

    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width
      canvas.height = height
    }

    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)
    context.clearRect(0, 0, bounds.width, bounds.height)

    const columns = Math.ceil(bounds.width / step) + 1
    const rows = Math.ceil(bounds.height / step) + 1

    if (pointerActive) {
      const glow = context.createRadialGradient(
        pointerPosition.x,
        pointerPosition.y,
        0,
        pointerPosition.x,
        pointerPosition.y,
        200,
      )
      glow.addColorStop(0, 'rgba(119, 147, 124, 0.34)')
      glow.addColorStop(0.55, 'rgba(119, 147, 124, 0.12)')
      glow.addColorStop(1, 'rgba(119, 147, 124, 0)')
      context.fillStyle = glow
      context.fillRect(0, 0, bounds.width, bounds.height)
    }

    for (let row = 0; row < rows; row += 1) {
      for (let column = 0; column < columns; column += 1) {
        const x = column * step
        const y = row * step
        const distance = Math.hypot(x - pointerPosition.x, y - pointerPosition.y)
        const influence = pointerActive ? Math.max(0, 1 - distance / 145) : 0
        const seed = (column * 374761393 + row * 668265263) >>> 0
        const isPlus = seed % 5 < 2
        const color = influence > 0.02 ? '119, 147, 124' : '26, 26, 26'

        context.beginPath()
        context.strokeStyle = `rgba(${color}, ${baseStrokeAlpha + influence * 0.7})`
        context.fillStyle = `rgba(${color}, ${baseFillAlpha + influence * 0.75})`

        if (isPlus) {
          const arm = 2.5 + influence * 1.1
          context.lineWidth = 1.1
          context.moveTo(x - arm, y)
          context.lineTo(x + arm, y)
          context.moveTo(x, y - arm)
          context.lineTo(x, y + arm)
          context.stroke()
        } else {
          context.arc(x, y, 1.5 + influence * 0.75, 0, Math.PI * 2)
          context.fill()
        }
      }
    }
  }

  const moveSpotlight = (event) => {
    const container = containerRef.value
    if (!container) return

    const bounds = container.getBoundingClientRect()
    pointerTarget = { x: event.clientX - bounds.left, y: event.clientY - bounds.top }
    pointerActive = true

    if (pointerFrame) return

    const animate = () => {
      const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      const follow = reducedMotion ? 1 : 0.16
      pointerPosition.x += (pointerTarget.x - pointerPosition.x) * follow
      pointerPosition.y += (pointerTarget.y - pointerPosition.y) * follow
      drawField()

      if (Math.abs(pointerTarget.x - pointerPosition.x) < 0.5 && Math.abs(pointerTarget.y - pointerPosition.y) < 0.5) {
        pointerPosition = { ...pointerTarget }
        drawField()
        pointerFrame = 0
        return
      }

      pointerFrame = window.requestAnimationFrame(animate)
    }

    pointerFrame = window.requestAnimationFrame(animate)
  }

  const activateSpotlight = () => {
    pointerActive = true
    drawField()
  }

  const resetSpotlight = () => {
    pointerActive = false
    drawField()
  }

  onMounted(() => {
    const container = containerRef.value
    const canvas = canvasRef.value
    context = canvas?.getContext('2d') || null
    if (!container || !canvas || !context) return

    drawField()
    resizeObserver = new ResizeObserver(drawField)
    resizeObserver.observe(container)

    if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      container.addEventListener('pointermove', moveSpotlight)
      container.addEventListener('pointerenter', activateSpotlight)
      container.addEventListener('pointerleave', resetSpotlight)
    }
  })

  onBeforeUnmount(() => {
    if (pointerFrame) window.cancelAnimationFrame(pointerFrame)
    const container = containerRef.value
    container?.removeEventListener('pointermove', moveSpotlight)
    container?.removeEventListener('pointerenter', activateSpotlight)
    container?.removeEventListener('pointerleave', resetSpotlight)
    resizeObserver?.disconnect()
  })
}
