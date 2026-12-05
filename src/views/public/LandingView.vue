<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { ArrowDown, ArrowRight, ArrowUpRight } from 'lucide-vue-next'
import Lenis from 'lenis'
import ClearanceMark from '@/components/ClearanceMark.vue'
import ClearancePreviewCard from '@/components/ClearancePreviewCard.vue'
import { useDotFieldSpotlight } from '@/composables/useDotFieldSpotlight'

const introVisible = ref(true)
const introExiting = ref(false)
const isScrolled = ref(false)
const currentYear = new Date().getFullYear()
const introMark = ref(null)
const navMark = ref(null)
const genesisBlob = ref(null)
const genesisFlower = ref(null)
const closingSectionRef = ref(null)
const closingCanvasRef = ref(null)
const GENESIS_DURATION = 2700
const INTRO_DOCK_DELAY = 3000
const INTRO_DOCK_DURATION = 950

let revealObserver
let lenis
let animationFrame
let genesisFrame
let introTimer
let introExitTimer

useDotFieldSpotlight(closingSectionRef, closingCanvasRef)

const clamp01 = (value) => Math.max(0, Math.min(1, value))
const easeOut = (value) => 1 - (1 - clamp01(value)) ** 3
const smoothstep = (value) => {
  const progress = clamp01(value)
  return progress * progress * (3 - 2 * progress)
}

const circlePath = (x, y, radius) => {
  if (radius < 0.5) return ''
  const diameter = radius * 2
  return `M ${x - radius} ${y} a ${radius} ${radius} 0 1 0 ${diameter} 0 a ${radius} ${radius} 0 1 0 ${-diameter} 0`
}

const tangentPoint = (point, center, radius, other, handleLength) => {
  const dx = (point.x - center.x) / radius
  let dy = -((point.y - center.y) / radius)
  let nx = dx
  if (dy * (other.x - point.x) + nx * (other.y - point.y) < 0) {
    dy = -dy
    nx = -nx
  }
  return { x: point.x + dy * handleLength, y: point.y + nx * handleLength }
}

const metaballBridge = (from, fromRadius, to, toRadius) => {
  const dx = to.x - from.x
  const dy = to.y - from.y
  const distance = Math.hypot(dx, dy)
  if (
    fromRadius < 0.5 ||
    toRadius < 0.5 ||
    distance <= Math.abs(fromRadius - toRadius) + 0.5 ||
    distance >= fromRadius + toRadius
  ) return ''

  const blend = 0.8
  const angle = Math.atan2(dy, dx)
  const overlapFrom = distance < fromRadius + toRadius
    ? Math.acos((fromRadius ** 2 + distance ** 2 - toRadius ** 2) / (2 * fromRadius * distance))
    : 0
  const overlapTo = distance < fromRadius + toRadius
    ? Math.acos((toRadius ** 2 + distance ** 2 - fromRadius ** 2) / (2 * toRadius * distance))
    : 0
  const a1 = overlapFrom + (Math.PI / 2 - overlapFrom) * blend
  const a2 = overlapTo + (Math.PI / 2 - overlapTo) * blend
  const p1 = { x: from.x + fromRadius * Math.cos(angle + a1), y: from.y + fromRadius * Math.sin(angle + a1) }
  const p2 = { x: from.x + fromRadius * Math.cos(angle - a1), y: from.y + fromRadius * Math.sin(angle - a1) }
  const reverse = angle + Math.PI
  const p3 = { x: to.x + toRadius * Math.cos(reverse - a2), y: to.y + toRadius * Math.sin(reverse - a2) }
  const p4 = { x: to.x + toRadius * Math.cos(reverse + a2), y: to.y + toRadius * Math.sin(reverse + a2) }
  const span = Math.hypot(p1.x - p3.x, p1.y - p3.y)
  const handleScale = Math.min(blend * 2.4, span / Math.max(fromRadius + toRadius, 0.01))
  const h1 = tangentPoint(p1, from, fromRadius, p3, fromRadius * handleScale)
  const h2 = tangentPoint(p3, to, toRadius, p1, toRadius * handleScale)
  const h3 = tangentPoint(p2, from, fromRadius, p4, fromRadius * handleScale)
  const h4 = tangentPoint(p4, to, toRadius, p2, toRadius * handleScale)

  return `M ${p1.x} ${p1.y} C ${h1.x} ${h1.y} ${h2.x} ${h2.y} ${p3.x} ${p3.y} L ${p4.x} ${p4.y} C ${h4.x} ${h4.y} ${h3.x} ${h3.y} ${p2.x} ${p2.y} Z`
}

const renderGenesis = (progress) => {
  const center = { x: 80, y: 80 }
  const centerRadius = 20 * easeOut(progress / 0.2)
  const satelliteRadius = 20 * easeOut((progress - 0.12) / 0.48)
  const distance = 33 * easeOut((progress - 0.16) / 0.7)
  const paths = [circlePath(center.x, center.y, centerRadius)]

  for (let index = 0; index < 5; index += 1) {
    const angle = -Math.PI / 2 + (Math.PI * 2 * index) / 5
    const satellite = {
      x: center.x + Math.cos(angle) * distance,
      y: center.y + Math.sin(angle) * distance,
    }

    paths.push(metaballBridge(center, centerRadius, satellite, satelliteRadius))
    paths.push(circlePath(satellite.x, satellite.y, satelliteRadius))
  }

  return paths.filter(Boolean).join(' ')
}

const updateScrollState = () => {
  isScrolled.value = window.scrollY > 8
}

const prepareLogoDock = () => {
  if (!introMark.value || !navMark.value) return

  const introRect = introMark.value.getBoundingClientRect()
  const navRect = navMark.value.getBoundingClientRect()
  const introCenterX = introRect.left + introRect.width / 2
  const introCenterY = introRect.top + introRect.height / 2
  const navCenterX = navRect.left + navRect.width / 2
  const navCenterY = navRect.top + navRect.height / 2
  const scale = navRect.width / introRect.width

  introMark.value.style.setProperty('--logo-dock-x', `${navCenterX - introCenterX}px`)
  introMark.value.style.setProperty('--logo-dock-y', `${navCenterY - introCenterY}px`)
  introMark.value.style.setProperty('--logo-dock-scale', `${scale}`)
}

const animateGenesis = (startedAt) => (time) => {
  const progress = clamp01((time - startedAt) / GENESIS_DURATION)
  const flowerOpacity = smoothstep((progress - 0.52) / 0.48)

  if (genesisBlob.value) {
    genesisBlob.value.setAttribute('d', renderGenesis(progress))
    genesisBlob.value.style.opacity = String(1 - flowerOpacity)
  }
  if (genesisFlower.value) genesisFlower.value.style.opacity = String(flowerOpacity)

  if (progress < 1) {
    genesisFrame = window.requestAnimationFrame(animateGenesis(startedAt))
  } else {
    genesisFrame = 0
  }
}

onMounted(() => {
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

  updateScrollState()
  window.addEventListener('scroll', updateScrollState, { passive: true })
  prepareLogoDock()
  window.addEventListener('resize', prepareLogoDock)

  if (!prefersReducedMotion) {
    genesisFrame = window.requestAnimationFrame((time) => {
      genesisFrame = window.requestAnimationFrame(animateGenesis(time))
    })
    lenis = new Lenis({ duration: 1.2, smoothWheel: true })
    const raf = (time) => {
      lenis.raf(time)
      animationFrame = window.requestAnimationFrame(raf)
    }
    animationFrame = window.requestAnimationFrame(raf)
    introTimer = window.setTimeout(() => {
      prepareLogoDock()
      introExiting.value = true
      introExitTimer = window.setTimeout(() => {
        introVisible.value = false
      }, INTRO_DOCK_DURATION)
    }, INTRO_DOCK_DELAY)
  } else {
    introVisible.value = false
  }

  const revealItems = document.querySelectorAll('[data-reveal]')
  if (prefersReducedMotion || !('IntersectionObserver' in window) || !revealItems.length) {
    revealItems.forEach((item) => item.classList.add('is-visible'))
    return
  }

  document.documentElement.classList.add('motion-ready')
  revealObserver = new IntersectionObserver(
    (entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return
        entry.target.classList.add('is-visible')
        observer.unobserve(entry.target)
      })
    },
    { threshold: 0.12, rootMargin: '0px 0px -36px 0px' },
  )

  revealItems.forEach((item) => revealObserver.observe(item))
})

onBeforeUnmount(() => {
  if (animationFrame) window.cancelAnimationFrame(animationFrame)
  if (genesisFrame) window.cancelAnimationFrame(genesisFrame)
  window.clearTimeout(introTimer)
  window.clearTimeout(introExitTimer)
  window.removeEventListener('scroll', updateScrollState)
  window.removeEventListener('resize', prepareLogoDock)
  lenis?.destroy()
  revealObserver?.disconnect()
  document.documentElement.classList.remove('motion-ready')
})
</script>

<template>
  <div class="landing-page">
    <div v-if="introVisible" class="intro-screen" :class="{ 'is-exiting': introExiting }" aria-label="DNSC e-Clearance">
      <svg ref="introMark" class="clearance-mark intro-mark" viewBox="0 0 160 160" role="img" aria-label="DNSC e-Clearance animated logo">
        <path ref="genesisBlob" class="genesis-blob" />
        <g ref="genesisFlower" class="genesis-flower clearance-petals">
          <ellipse cx="80" cy="60" rx="30" ry="43" />
          <ellipse cx="80" cy="60" rx="30" ry="43" transform="rotate(72 80 80)" />
          <ellipse cx="80" cy="60" rx="30" ry="43" transform="rotate(144 80 80)" />
          <ellipse cx="80" cy="60" rx="30" ry="43" transform="rotate(216 80 80)" />
          <ellipse cx="80" cy="60" rx="30" ry="43" transform="rotate(288 80 80)" />
          <circle class="mark-core" cx="80" cy="80" r="20" />
        </g>
      </svg>
      <span class="intro-wordmark">DNSC <span>e-Clearance</span></span>
    </div>

    <header class="site-header" :class="{ 'is-scrolled': isScrolled }">
      <a class="wordmark" href="#home" aria-label="DNSC e-Clearance Portal home">
        <span class="wordmark-mark">
          <ClearanceMark ref="navMark" class="clearance-mark nav-mark" />
        </span>
      </a>

      <nav class="site-nav" aria-label="Main navigation">
        <a href="#how-it-works">How it works</a>
        <a href="#for-everyone">For everyone</a>
        <RouterLink class="nav-sign-in" to="/login">
          <span>Sign in</span>
          <span class="nav-sign-in-arrow" aria-hidden="true"><ArrowRight :size="17" /></span>
        </RouterLink>
      </nav>
    </header>

    <main>
      <section id="home" class="hero section-wrap">
        <div class="hero-copy" data-reveal>
          <h1>Your clearance,<br />all in <span>one place.</span></h1>
          <p class="hero-description">
            See where you stand with every office. No paper trail, no guesswork — just one clear view of your
            e-clearance.
          </p>
          <div class="hero-actions">
            <RouterLink class="button button-dark" to="/login">
              Check your clearance <ArrowRight :size="17" />
            </RouterLink>
            <a class="text-link" href="#how-it-works">See how it works <ArrowDown :size="15" /></a>
          </div>
        </div>

        <ClearancePreviewCard class="hero-status-card" data-reveal />
      </section>

      <section class="trust-strip" aria-label="Clearance at a glance">
        <div class="section-wrap trust-inner">
          <p>One place to keep track of what matters.</p>
          <div><strong>4</strong><span>offices<br />in one view</span></div>
          <div><strong>1</strong><span>clearance<br />status</span></div>
          <div><strong>0</strong><span>paper forms<br />to carry</span></div>
        </div>
      </section>

      <section id="how-it-works" class="how-section section-wrap">
        <div class="section-intro" data-reveal>
          <p class="eyebrow">A clearer process</p>
          <h2>Everything in sync.<br /><span>Nothing to chase.</span></h2>
          <p>Each office keeps its own records. The Portal brings your updates together so you can see your next step.</p>
        </div>
        <div class="steps">
          <article class="step" data-reveal>
            <span class="step-number">01</span>
            <div class="step-line"></div>
            <h3>Sign in</h3>
            <p>Use your student account to open your personal clearance view.</p>
          </article>
          <article class="step" data-reveal>
            <span class="step-number">02</span>
            <div class="step-line"></div>
            <h3>See each office</h3>
            <p>Check your status from the Registrar, Library, Accounting, and Student Affairs.</p>
          </article>
          <article class="step" data-reveal>
            <span class="step-number">03</span>
            <div class="step-line"></div>
            <h3>Know what’s next</h3>
            <p>If there’s a hold, find out which office to contact and what needs attention.</p>
          </article>
        </div>
      </section>

      <section id="for-everyone" class="roles-section">
        <div class="section-wrap roles-inner">
          <div class="roles-copy" data-reveal>
            <p class="eyebrow">One portal, the right view</p>
            <h2>Built around the people who make clearance happen.</h2>
            <p>Students get a clear status. Offices get a focused way to manage their part.</p>
            <RouterLink class="text-link" to="/login">Go to sign in <ArrowRight :size="15" /></RouterLink>
          </div>
          <div class="role-list">
            <article data-reveal>
              <span class="role-index">01</span>
              <div><h3>Students</h3><p>Check each office, understand holds, and show your clearance slip when you’re ready.</p></div>
              <ArrowUpRight :size="18" />
            </article>
            <article data-reveal>
              <span class="role-index">02</span>
              <div><h3>Office staff</h3><p>Review and update clearance records for your office.</p></div>
              <ArrowUpRight :size="18" />
            </article>
            <article data-reveal>
              <span class="role-index">03</span>
              <div><h3>Administrators</h3><p>Oversee clearance activity and access college-wide reports.</p></div>
              <ArrowUpRight :size="18" />
            </article>
          </div>
        </div>
      </section>

      <section class="privacy-section section-wrap" data-reveal>
        <div>
          <p class="eyebrow">Your records matter</p>
          <h2>Only what you need.<br /><span>Only who needs it.</span></h2>
        </div>
        <p>Access is based on your role, so students and offices see the information relevant to them.</p>
      </section>

      <section ref="closingSectionRef" class="closing-section" aria-label="Start using the e-Clearance Portal">
        <canvas ref="closingCanvasRef" class="closing-canvas" aria-hidden="true"></canvas>
        <div class="section-wrap closing-inner" data-reveal>
          <p class="eyebrow">Your next step starts here</p>
          <h2>Know where you stand.</h2>
          <p>Sign in to see your clearance status in one place.</p>
          <RouterLink class="button button-light" to="/login">Sign in to the Portal <ArrowRight :size="17" /></RouterLink>
        </div>
      </section>
    </main>

    <footer class="site-footer">
      <div class="footer-bottom">
        <p>© {{ currentYear }} · IT312 Integrative Programming · Davao del Norte State College</p>
        <a href="#home">Back to top <ArrowUpRight :size="14" /></a>
      </div>
      <div class="footer-giant-wordmark" aria-hidden="true">
        <span>e-Clearance</span>
      </div>
    </footer>
  </div>
</template>

<style scoped>
.landing-page {
  font-family: var(--landing-font);
  color: var(--landing-ink);
  background: var(--landing-canvas);
}

.intro-screen {
  position: fixed;
  z-index: 100;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 20px;
  background: var(--landing-canvas);
  animation: intro-screen-in .65s ease both;
}

.intro-screen.is-exiting {
  animation: intro-screen-out .95s cubic-bezier(.55, 0, .35, 1) both;
  pointer-events: none;
}

.intro-screen.is-exiting .intro-mark {
  animation: logo-dock .95s cubic-bezier(.55, 0, .35, 1) both;
}

.intro-screen.is-exiting .intro-wordmark {
  animation: intro-wordmark-out .45s cubic-bezier(.55, 0, .35, 1) both;
}

.clearance-mark {
  width: 116px;
  overflow: visible;
  color: var(--landing-ink);
}

.clearance-petals {
  fill: currentColor;
}

.genesis-blob {
  fill: currentColor;
}

.genesis-flower {
  opacity: 0;
}

.mark-core {
  fill: var(--landing-canvas);
}

.intro-wordmark {
  color: var(--landing-ink);
  font-size: 15px;
  font-weight: 700;
  letter-spacing: -.045em;
  animation: intro-wordmark-in .65s .82s cubic-bezier(.22, 1, .36, 1) both;
}

.intro-wordmark span {
  color: var(--landing-muted);
  font-weight: 500;
}

@keyframes nav-mark-arrival {
  0% { opacity: 0; transform: scale(.72) rotate(-8deg); }
  70% { opacity: 1; transform: scale(1.08) rotate(2deg); }
  100% { opacity: 1; transform: scale(1) rotate(0); }
}

@keyframes logo-dock {
  0% {
    transform: translate(0, 0) scale(1);
  }
  100% {
    transform: translate(var(--logo-dock-x), var(--logo-dock-y)) scale(var(--logo-dock-scale));
  }
}

@keyframes intro-wordmark-in {
  from { opacity: 0; transform: translateY(8px); }
  to { opacity: 1; transform: translateY(0); }
}

@keyframes intro-wordmark-out {
  to { opacity: 0; transform: translateY(-6px); }
}

@keyframes intro-screen-in {
  from { opacity: 0; }
  to { opacity: 1; }
}

@keyframes intro-screen-out {
  to { opacity: 0; visibility: hidden; }
}

.landing-page,
.landing-page * {
  box-sizing: border-box;
}

.landing-page a {
  color: inherit;
  text-decoration: none;
}

.section-wrap {
  width: min(1120px, calc(100% - 64px));
  margin-inline: auto;
}

.site-header {
  position: sticky;
  z-index: 20;
  top: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: min(1280px, calc(100% - 64px));
  height: 76px;
  margin-inline: auto;
  background: transparent;
}

.site-header::before {
  position: fixed;
  z-index: -1;
  inset: 0 0 auto;
  height: 88px;
  background: color-mix(in srgb, var(--landing-canvas) 82%, transparent);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
  mask-image: linear-gradient(to bottom, #000 62%, transparent);
  content: "";
  opacity: 0;
  pointer-events: none;
  transition: opacity .35s cubic-bezier(.33, 1, .68, 1);
}

.site-header.is-scrolled::before {
  opacity: 1;
}

.wordmark {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  font-size: 14px;
  font-weight: 700;
  letter-spacing: -0.04em;
}

.wordmark-light {
  font-weight: 500;
  color: #777;
}

.wordmark-mark {
  display: grid;
  width: 29px;
  height: 29px;
  place-items: center;
  border-radius: 9px;
  color: #fff;
  background: var(--landing-ink);
}

.nav-mark {
  width: 23px;
  height: 23px;
  color: #fff;
  animation: nav-mark-arrival .65s 3s cubic-bezier(.33, 1, .68, 1) both;
}

.nav-mark .mark-core {
  fill: var(--landing-ink);
  opacity: 1;
  animation: none;
}

.site-nav {
  display: flex;
  align-items: center;
  gap: 34px;
  font-size: 12px;
  font-weight: 600;
  color: #5e5e5e;
}

.site-nav > a:not(.nav-sign-in):hover,
.site-footer > a:last-child:hover {
  color: var(--landing-ink);
}

.nav-sign-in {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0;
  padding: 10px 16px;
  border: 0;
  border-radius: 999px;
  color: #fff !important;
  background: var(--landing-ink);
  font-size: 12px;
  font-weight: 700;
  transition: opacity .3s cubic-bezier(.4, 0, .2, 1), transform .1s ease;
}

.nav-sign-in:hover {
  opacity: .9;
}

.nav-sign-in:active {
  transform: scale(.98);
}

.nav-sign-in:focus-visible {
  outline: 2px solid var(--landing-ink);
  outline-offset: 3px;
}

.nav-sign-in-arrow {
  display: inline-flex;
  width: 0;
  flex: none;
  align-items: center;
  overflow: hidden;
  margin-left: 0;
  transition: width .3s cubic-bezier(.4, 0, .2, 1), margin-left .3s cubic-bezier(.4, 0, .2, 1);
}

.nav-sign-in-arrow svg {
  flex: none;
  transform: translateX(12px);
  transition: transform .3s cubic-bezier(.22, 1, .36, 1);
}

.nav-sign-in:hover .nav-sign-in-arrow,
.nav-sign-in:focus-visible .nav-sign-in-arrow {
  width: 30px;
  margin-left: 10px;
}

.nav-sign-in:hover .nav-sign-in-arrow svg,
.nav-sign-in:focus-visible .nav-sign-in-arrow svg {
  transform: translateX(0);
}

.hero {
  display: grid;
  min-height: 648px;
  grid-template-columns: 1.02fr .98fr;
  align-items: center;
  gap: 72px;
  padding-block: 62px 84px;
}

.hero-copy {
  padding-bottom: 7px;
}

.eyebrow {
  display: flex;
  align-items: center;
  gap: 9px;
  margin: 0 0 22px;
  color: var(--landing-muted);
  font-size: 10px;
  font-weight: 700;
  letter-spacing: .12em;
  line-height: 1.5;
  text-transform: uppercase;
}

.eyebrow-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--landing-green);
}

.hero h1,
.section-intro h2,
.roles-copy h2,
.privacy-section h2,
.closing-inner h2 {
  margin: 0;
  font-size: clamp(42px, 5.3vw, 66px);
  font-weight: 600;
  letter-spacing: -.075em;
  line-height: 1.08;
}

.hero h1 span,
.section-intro h2 span,
.privacy-section h2 span {
  color: #909090;
}

.hero-description {
  max-width: 430px;
  margin: 24px 0 0;
  color: #707070;
  font-size: 14px;
  line-height: 1.9;
}

.hero-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 23px;
  margin-top: 30px;
}

.button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 11px;
  min-height: 47px;
  padding: 0 18px;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 700;
  transition: transform .2s ease, background .2s ease;
}

.button:hover {
  transform: translateY(-2px);
}

.button-dark {
  color: #fff !important;
  background: var(--landing-ink);
}

.button-dark:hover {
  background: #353535;
}

.text-link {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  font-weight: 700;
}

.text-link:hover svg {
  transform: translateX(3px);
}

.text-link svg {
  transition: transform .2s ease;
}

.hero-note {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 43px;
  color: var(--landing-muted);
  font-size: 10px;
}

.hero-note svg {
  color: var(--landing-green);
}

.hero-status-card {
  justify-self: end;
}

.trust-strip {
  border-block: 1px solid #eaeaea;
  background: #f4f4f4;
}

.trust-inner {
  display: flex;
  min-height: 121px;
  align-items: center;
  justify-content: space-between;
  gap: 25px;
}

.trust-inner > p {
  margin: 0 auto 0 0;
  color: #626262;
  font-size: 12px;
  font-weight: 600;
}

.trust-inner > div {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 115px;
}

.trust-inner strong {
  font-size: 27px;
  font-weight: 600;
  letter-spacing: -.06em;
}

.trust-inner > div span {
  color: #858585;
  font-size: 9px;
  line-height: 1.5;
}

.how-section {
  padding-block: 126px 130px;
}

.section-intro {
  max-width: 570px;
}

.section-intro .eyebrow,
.roles-copy .eyebrow,
.privacy-section .eyebrow,
.closing-inner .eyebrow {
  margin-bottom: 17px;
}

.section-intro h2,
.roles-copy h2,
.privacy-section h2,
.closing-inner h2 {
  font-size: clamp(36px, 4.4vw, 51px);
  line-height: 1.13;
}

.section-intro > p:last-child,
.roles-copy > p:not(.eyebrow) {
  max-width: 440px;
  margin: 18px 0 0;
  color: #777;
  font-size: 12px;
  line-height: 1.9;
}

.steps {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 40px;
  margin-top: 72px;
}

.step-number,
.role-index {
  color: #999;
  font-size: 10px;
  font-weight: 700;
  letter-spacing: .08em;
}

.step-line {
  height: 1px;
  margin: 17px 0 23px;
  background: #ddd;
}

.step h3 {
  margin: 0;
  font-size: 15px;
  font-weight: 700;
  letter-spacing: -.03em;
}

.step p {
  max-width: 280px;
  margin: 9px 0 0;
  color: #777;
  font-size: 11px;
  line-height: 1.8;
}

.roles-section {
  padding-block: 95px;
  background: #f1f1f1;
}

.roles-inner {
  display: grid;
  grid-template-columns: .85fr 1.15fr;
  gap: 100px;
  align-items: center;
}

.roles-copy h2 {
  max-width: 400px;
}

.roles-copy .text-link {
  margin-top: 24px;
}

.role-list article {
  display: grid;
  grid-template-columns: 35px 1fr 18px;
  gap: 15px;
  align-items: start;
  padding: 21px 0;
  border-bottom: 1px solid #dcdcdc;
}

.role-list article:first-child {
  border-top: 1px solid #dcdcdc;
}

.role-list article > svg {
  color: #777;
}

.role-list h3 {
  margin: 0;
  font-size: 13px;
  font-weight: 700;
}

.role-list p {
  margin: 5px 0 0;
  color: #777;
  font-size: 10px;
  line-height: 1.7;
}

.privacy-section {
  display: grid;
  grid-template-columns: 1fr .75fr;
  gap: 25px;
  align-items: center;
  padding-block: 110px;
}

.privacy-section .eyebrow {
  margin-bottom: 12px;
}

.privacy-section h2 {
  font-size: clamp(30px, 3.3vw, 39px);
}

.privacy-section > p {
  max-width: 300px;
  margin: 0;
  color: #777;
  font-size: 11px;
  line-height: 1.9;
}

.closing-section {
  position: relative;
  isolation: isolate;
  overflow: hidden;
  width: min(1500px, calc(100% - 74px));
  margin: clamp(48px, 7vw, 100px) auto;
  min-height: 430px;
  display: grid;
  align-items: center;
  padding-block: clamp(88px, 10vw, 132px);
  border: 1px solid #e8e8e8;
  border-radius: clamp(24px, 3vw, 40px);
  color: var(--landing-ink);
  background: #f6f6f5;
}

.closing-canvas {
  position: absolute;
  z-index: -1;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}

.closing-inner {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
}

.closing-inner .eyebrow {
  margin-bottom: 20px;
  color: #747474;
}

.closing-inner h2 {
  max-width: 760px;
  font-size: clamp(44px, 6vw, 72px);
  letter-spacing: -.075em;
  line-height: 1.02;
}

.closing-inner > p:not(.eyebrow) {
  margin: 19px 0 0;
  color: #717171;
  font-size: 14px;
  line-height: 1.7;
}

.button-light {
  min-height: 46px;
  margin-top: 30px;
  padding-inline: 20px;
  border-radius: 999px;
  color: #fff !important;
  background: var(--landing-ink);
}

.button-light:hover {
  background: #3b3b3b;
}

.site-footer {
  container-type: inline-size;
  width: 100%;
  padding-top: 28px;
  border-top: 1px solid #e8e8e8;
}

.footer-bottom {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  width: min(1200px, calc(100% - 64px));
  margin-inline: auto;
}

.footer-giant-wordmark {
  display: flex;
  height: .7em;
  margin-top: 120px;
  overflow: hidden;
  padding-inline: 0;
  color: #adbcb4;
  font-family: var(--landing-font);
  font-size: clamp(50px, calc((100cqw - 6vw) / 5.3), 380px);
  font-weight: 600;
  line-height: 1;
  letter-spacing: -.035em;
  justify-content: center;
  text-align: center;
  white-space: nowrap;
  user-select: none;
}

.footer-giant-wordmark span {
  display: block;
  margin-top: -.08em;
}

.footer-bottom a {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  transition: color .2s ease;
}

.footer-bottom a:hover {
  color: var(--landing-ink);
}

.footer-bottom p,
.footer-bottom a {
  margin: 0;
  color: #888;
  font-size: 9px;
}

.footer-bottom a {
  font-weight: 700;
}

.motion-ready [data-reveal] {
  opacity: 0;
  transform: translateY(18px);
  transition: opacity .7s cubic-bezier(.2, .7, .2, 1), transform .7s cubic-bezier(.2, .7, .2, 1);
}

.motion-ready [data-reveal].is-visible {
  opacity: 1;
  transform: translateY(0);
}

.steps [data-reveal]:nth-child(2),
.role-list [data-reveal]:nth-child(2) {
  transition-delay: .1s;
}

.steps [data-reveal]:nth-child(3),
.role-list [data-reveal]:nth-child(3) {
  transition-delay: .2s;
}

@media (max-width: 900px) {
  .hero {
    min-height: auto;
    grid-template-columns: 1fr 1fr;
    gap: 38px;
    padding-block: 75px;
  }

  .hero h1 {
    font-size: clamp(42px, 6vw, 58px);
  }

  .roles-inner {
    gap: 50px;
  }

  .privacy-section {
    grid-template-columns: 1fr 1fr;
  }

  .privacy-section > p {
    grid-column: 2;
  }
}

@media (max-width: 680px) {
  .section-wrap,
  .site-header {
    width: calc(100% - 40px);
  }

  .site-header {
    height: 66px;
  }

  .wordmark {
    gap: 7px;
    font-size: 12px;
  }

  .wordmark-mark {
    width: 26px;
    height: 26px;
  }

  .site-nav {
    gap: 14px;
  }

  .site-nav > a:not(.nav-sign-in) {
    display: none;
  }

  .nav-sign-in {
    padding: 8px 11px;
    font-size: 11px;
  }

  .hero {
    grid-template-columns: 1fr;
    gap: 47px;
    padding-block: 64px 67px;
  }

  .hero h1 {
    font-size: clamp(45px, 12vw, 61px);
  }

  .hero-description {
    font-size: 13px;
  }

  .hero-note {
    margin-top: 28px;
  }

  .hero-status-card {
    justify-self: stretch;
  }

  .trust-inner {
    min-height: auto;
    flex-wrap: wrap;
    justify-content: flex-start;
    gap: 18px 22px;
    padding-block: 22px;
  }

  .trust-inner > p {
    flex: 0 0 100%;
    font-size: 11px;
  }

  .trust-inner > div {
    min-width: 0;
    gap: 7px;
  }

  .trust-inner strong {
    font-size: 22px;
  }

  .trust-inner > div span {
    font-size: 8px;
  }

  .how-section {
    padding-block: 85px;
  }

  .section-intro h2,
  .roles-copy h2 {
    font-size: 39px;
  }

  .steps {
    grid-template-columns: 1fr;
    gap: 28px;
    margin-top: 48px;
  }

  .step-line {
    margin: 10px 0 15px;
  }

  .step p {
    max-width: 360px;
  }

  .roles-section {
    padding-block: 72px;
  }

  .roles-inner {
    grid-template-columns: 1fr;
    gap: 39px;
  }

  .privacy-section {
    grid-template-columns: 1fr;
    gap: 15px;
    padding-block: 77px;
  }

  .privacy-section h2 {
    font-size: 30px;
  }

  .privacy-section > p {
    grid-column: 1;
    font-size: 10px;
  }

  .closing-section {
    width: calc(100% - 40px);
    min-height: 400px;
    margin-block: 40px;
    padding-block: 76px;
    border-radius: 24px;
  }

  .site-footer {
    padding-top: 22px;
  }

  .footer-bottom {
    align-items: flex-start;
    flex-direction: column;
    gap: 10px;
    width: calc(100% - 40px);
  }

  .footer-giant-wordmark {
    margin-top: 42px;
    padding-inline: 20px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .landing-page,
  .landing-page *,
  .landing-page *::before,
  .landing-page *::after {
    scroll-behavior: auto !important;
    transition-duration: .01ms !important;
    animation-duration: .01ms !important;
    animation-iteration-count: 1 !important;
  }

  .motion-ready [data-reveal] {
    opacity: 1;
    transform: none;
  }

  .intro-screen {
    display: none;
  }

  .nav-mark {
    opacity: 1;
    animation: none;
  }

  .nav-sign-in-arrow {
    width: 20px;
    margin-left: 8px;
  }

  .nav-sign-in-arrow svg {
    transform: none;
  }
}
</style>
