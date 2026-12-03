/**
 * Physics core for the stair loader.
 *
 * One body, two states of matter:
 *   solid  - a square with a spring-driven squash/stretch/tilt that really falls
 *            under gravity, bounces with restitution and lands on each step
 *   liquid - a chain of particles that flows down the stair channel under
 *            "gravity along the path", with cohesion springs (it stretches,
 *            bunches up, and can pinch into droplets)
 *
 * Story beats: start at the bottom -> bounce up -> rest at the top -> dive into the channel ->
 * melt and flow down -> pile up at the dead end -> push against the lid once -> break out -> rest -> bounce up the steps.
 *
 * The renderer draws both inside ONE gooey SVG filter, so the square melts
 * into the liquid and re-forms out of it with no seam.
 *
 * Nothing here touches the DOM. Coordinates are the SVG viewBox units.
 */

export const STAIR_PATH =
  'M 12 86 H 31 Q 37 86 37 80 V 60 Q 37 54 43 54 H 62 Q 68 54 68 48 V 29 Q 68 23 74 23 H 88'
export const VIEW_BOX = '0 -12 100 112'
export const PARTICLE_COUNT = 15

/* ---------- tunables ---------- */
const H = 1 / 240 // fixed physics step (s)
const HOP_G = 560 // gravity for the solid body (units/s^2)
const RESTITUTION = 0.28 // bounce energy kept on landing
const FLOW_G = 300 // gravity along the channel for the liquid
const FLOW_DRAG = 2.5 // viscosity
const REST_GAP = 2.1 // cohesion spring rest length between droplets
const BREAK_GAP = 6 // beyond this the "surface tension" lets go
const COHESION = 650
const COHESION_DAMP = 13
const MIN_GAP = 1.1 // droplets can't overlap more than this
const HALF = 7 // half the square's size
const SINK_TIME = 0.4
const WALL_BOUNCE = 0.3 // how much the liquid splashes back off the dead end
const EMERGE_TIME = 0.48 // both sides feed the forming square over the same interval
// The single push out of the channel: [start, end, how far it rises (0..1)]
const ATTEMPTS: [number, number, number][] = [[0, 0.32, 0.38]]
const POOL_SETTLE = 0.18 // let the liquid slosh before it starts pushing
const HOLD = [0.32, 0.22, 0.55] // rest time on each tread (bottom, middle, top)
const CROUCH_TIME = 0.14
const DROPLET_R = 1.6

export type Phase = 'ground' | 'crouch' | 'air' | 'sink' | 'flow' | 'pool' | 'emerge'

export interface Lut {
  length: number
  n: number
  x: Float64Array
  y: Float64Array
  ty: Float64Array
}
export interface Pose { x: number; y: number; sx: number; sy: number; angle: number; opacity: number }
export interface Droplet { x: number; y: number; r: number }
export interface Sim {
  advance(dt: number): void
  pose(out: Pose): Pose
  droplet(i: number, out: Droplet): boolean
  phase(): Phase
}

/** Pre-sample the path so the per-frame work is just array lookups. */
export function buildLut(point: (d: number) => { x: number; y: number }, length: number, n = 512): Lut {
  const x = new Float64Array(n + 1), y = new Float64Array(n + 1), ty = new Float64Array(n + 1)
  for (let i = 0; i <= n; i++) { const p = point((length * i) / n); x[i] = p.x; y[i] = p.y }
  for (let i = 0; i <= n; i++) {
    const a = Math.max(0, i - 1), b = Math.min(n, i + 1)
    const dx = x[b] - x[a], dy = y[b] - y[a]
    ty[i] = dy / (Math.hypot(dx, dy) || 1)
  }
  return { length, n, x, y, ty }
}

function sample(lut: Lut, d: number, out: { x: number; y: number; ty: number }) {
  const u = Math.min(1, Math.max(0, d / lut.length)) * lut.n
  const i = Math.min(lut.n - 1, Math.floor(u)), f = u - i
  out.x = lut.x[i] + (lut.x[i + 1] - lut.x[i]) * f
  out.y = lut.y[i] + (lut.y[i + 1] - lut.y[i]) * f
  out.ty = lut.ty[i] + (lut.ty[i + 1] - lut.ty[i]) * f
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))
const smooth = (u: number) => u * u * (3 - 2 * u)

export function createSim(lut: Lut): Sim {
  const N = PARTICLE_COUNT
  // Resting centres of the square on the three treads (bottom edge sits on the tread).
  const spots = [{ x: 20, y: 76.5 }, { x: 50, y: 44.5 }, { x: 81, y: 13.5 }]
  // Keep the square's right edge on the top tread and melt directly beneath it.
  const inlet = lut.length - (lut.x[lut.n] - spots[2].x)

  const body = {
    x: spots[0].x, y: spots[0].y, vx: 0, vy: 0,
    squash: 0, vSquash: 0, // + stretches tall, - squashes flat (volume preserving)
    angle: 0, vAngle: 0,
    grow: 1, vGrow: 0, // 1 = full square, 0 = fully liquid
    planted: 1, // 1 = bottom edge pinned to the floor while deforming
  }
  let phase: Phase = 'ground'
  let diving = false // the jump from the top tread ends inside the channel
  let still = 0 // how long the square has been resting on a tread
  let emergeProgress = 0
  let growTarget = 1
  let emergeSeed = 0
  let timer = 0
  let spot = 0 // which tread we are standing on
  let hopTo = 0
  let acc = 0

  // liquid chain: indices [head, tail) are alive, 0 = front of the flow
  const dPos = new Float64Array(N), dVel = new Float64Array(N), dAcc = new Float64Array(N)
  const emergeStart = new Float64Array(N)
  let head = 0, tail = 0, absorbed = 0
  const tmp = { x: 0, y: 0, ty: 0 }

  function launch(to: number, apex: number) {
    const a = spots[to]
    const peak = Math.min(body.y, a.y) - apex
    const vy = -Math.sqrt(2 * HOP_G * (body.y - peak))
    const tUp = -vy / HOP_G
    const tDown = Math.sqrt((2 * (a.y - peak)) / HOP_G)
    body.vy = vy
    body.vx = (a.x - body.x) / (tUp + tDown) // lands exactly on the next tread
    body.vAngle = -160
    body.vSquash += 3.5
    hopTo = to
    phase = 'air'
  }

  function launchDive() {
    // straight up, then back down into the mouth of the channel
    body.vy = -Math.sqrt(2 * HOP_G * 14)
    body.vx = 0
    body.vAngle = 0
    body.vSquash += 3.5
    hopTo = 2
    diving = true
    phase = 'air'
  }

  function land() {
    const target = spots[hopTo]
    const impact = body.vy
    body.x = target.x; body.y = target.y; body.vx = 0
    body.vy = -impact * RESTITUTION
    body.vSquash -= Math.min(impact * 0.035, 5)
    body.vAngle += 55
    spot = hopTo
    phase = 'ground'
    timer = 0
    still = 0
  }

  function startSink() {
    phase = 'sink'; timer = 0
    head = tail = 0; absorbed = 0
  }

  function stepFluid() {
    // forces
    for (let i = head; i < tail; i++) {
      sample(lut, dPos[i], tmp)
      // downhill = toward decreasing path distance; verticals pull hardest,
      // treads keep a gentle push so the liquid doesn't stall on the flats.
      const slope = 0.28 + 0.72 * Math.max(0, -tmp.ty)
      dAcc[i] = -FLOW_G * slope - FLOW_DRAG * dVel[i]
    }
    // cohesion springs between neighbours (trailing i, leading i-1)
    for (let i = head + 1; i < tail; i++) {
      const gap = dPos[i] - dPos[i - 1]
      if (gap < BREAK_GAP) {
        const f = COHESION * (gap - REST_GAP) + COHESION_DAMP * (dVel[i] - dVel[i - 1])
        dAcc[i] -= f
        dAcc[i - 1] += f
      }
    }
    for (let i = head; i < tail; i++) {
      dVel[i] += dAcc[i] * H
      dPos[i] += dVel[i] * H
      if (dPos[i] > lut.length) { dPos[i] = lut.length; dVel[i] = Math.min(dVel[i], 0) }
      // the dead end at the bottom: the liquid splashes back a little
      if (dPos[i] < 0) { dPos[i] = 0; dVel[i] = Math.abs(dVel[i]) * WALL_BOUNCE }
    }
    // droplets can't pass through each other: inelastic collision
    for (let i = head + 1; i < tail; i++) {
      if (dPos[i] - dPos[i - 1] < MIN_GAP) {
        dPos[i] = dPos[i - 1] + MIN_GAP
        const v = (dVel[i] + dVel[i - 1]) / 2
        dVel[i] = v; dVel[i - 1] = v
      }
    }
  }

  function poolTarget() {
    const t = timer - POOL_SETTLE
    for (const [from, to, rise] of ATTEMPTS) if (t >= from && t < to) return rise
    return 0
  }

  function springs() {
    const air = phase === 'air'
    const squashTarget = phase === 'crouch' ? -0.24 : air ? clamp(Math.abs(body.vy) * 0.0011, 0, 0.16) : 0
    body.vSquash += (-720 * (body.squash - squashTarget) - 22 * body.vSquash) * H
    body.squash += body.vSquash * H
    body.vAngle += (-420 * body.angle - 21 * body.vAngle) * H
    body.angle += body.vAngle * H
    if (phase !== 'sink') {
      // under-damped on purpose: the square overshoots and wobbles as it forms
      body.vGrow += (-360 * (body.grow - growTarget) - 24 * body.vGrow) * H
      body.grow += body.vGrow * H
    }
    const plantTarget = air ? 0 : clamp(1 - (spots[spot].y - body.y) / 3, 0, 1)
    body.planted += (plantTarget - body.planted) * Math.min(1, H * 25)
  }

  function step() {
    timer += H
    growTarget = phase === 'emerge' ? Math.max(emergeSeed, absorbed / N) : phase === 'pool' ? poolTarget() : phase === 'flow' ? 0 : 1
    springs()
    switch (phase) {
      case 'air': {
        body.x += body.vx * H
        body.y += body.vy * H + 0.5 * HOP_G * H * H
        body.vy += HOP_G * H
        if (body.vy > 0 && body.y >= spots[hopTo].y) {
          if (diving) {
            // arrived at the mouth of the channel: melt into it
            diving = false
            body.y = spots[hopTo].y; body.vy = 0; body.vx = 0
            startSink()
          } else land()
        }
        break
      }
      case 'ground':
      case 'crouch': {
        const rest = spots[spot].y
        body.vy += HOP_G * H
        body.y += body.vy * H
        if (body.y >= rest) {
          body.y = rest
          if (body.vy > 18) { body.vSquash -= body.vy * 0.03; body.vy = -body.vy * RESTITUTION } else body.vy = 0
        }
        const settled = body.y >= rest && body.vy === 0
        still = settled ? still + H : 0
        // Finish tiny residual oscillations so the top rests flat, not tilted.
        if (settled && Math.abs(body.angle) < 0.05 && Math.abs(body.vAngle) < 1) body.angle = body.vAngle = 0
        if (phase === 'ground' && still > HOLD[spot]) { phase = 'crouch'; timer = 0 }
        else if (phase === 'crouch' && timer > CROUCH_TIME) {
          if (spot === 2) launchDive()
          else launch(spot + 1, spot === 0 ? 17 : 15)
        }
        break
      }
      case 'sink': {
        const p = clamp(timer / SINK_TIME, 0, 1)
        body.grow = 1 - smooth(p)
        const want = Math.round(p * N)
        while (tail < want && (tail === 0 || dPos[tail - 1] <= inlet - 1.5)) {
          dPos[tail] = inlet - 0.2; dVel[tail] = -60; tail++
        }
        stepFluid()
        if (p >= 1 && tail >= N) {
          // everything is liquid now; the next square will form at the bottom
          phase = 'flow'; timer = 0
          spot = 0; body.x = spots[0].x; body.y = spots[0].y
          body.vx = body.vy = 0; body.grow = 0; body.vGrow = 0
          body.squash = body.vSquash = 0; body.angle = body.vAngle = 0
          body.planted = 1
        }
        break
      }
      case 'flow': {
        stepFluid()
        // the whole stream has made it onto the bottom tread
        if ((tail === N && dPos[tail - 1] < 24) || timer > 4) { phase = 'pool'; timer = 0 }
        break
      }
      case 'pool': {
        stepFluid()
        if (timer > POOL_SETTLE + ATTEMPTS[ATTEMPTS.length - 1][1]) {
          emergeSeed = clamp(body.grow, 0, 1)
          emergeStart.set(dPos)
          phase = 'emerge'; timer = 0; emergeProgress = 0
        }
        break
      }
      case 'emerge': {
        // Pull the whole pool toward the outlet together. Continuing downhill
        // forces or removing only the head drains the left side before the right.
        emergeProgress = smooth(clamp(timer / EMERGE_TIME, 0, 1))
        const outlet = spots[0].x - lut.x[0] // Distance along the flat bottom tread.
        for (let i = head; i < tail; i++) {
          dPos[i] = emergeStart[i] + (outlet - emergeStart[i]) * emergeProgress
          dVel[i] = 0
        }
        absorbed = N * emergeProgress
        if (absorbed >= N && body.grow > 0.92) {
          // out! a little pop, then it rests before climbing
          head = tail
          phase = 'ground'; timer = 0; still = 0
          body.vy = -72
        }
        break
      }
    }
  }

  return {
    advance(dt) {
      if (!Number.isFinite(dt) || dt <= 0) return
      acc = Math.min(acc + dt, 0.1)
      while (acc >= H) { step(); acc -= H }
    },
    pose(out) {
      const g = Math.max(0, body.grow)
      const sq = clamp(body.squash, -0.32, 0.24)
      const sy = (1 + sq) * g
      const sx = (0.22 + 0.78 * Math.min(g, 1.3)) / (1 + sq)
      // while melting/forming the body sits a little inside the channel
      const bottom = body.y + HALF + (1 - clamp(g, 0, 1)) * 4.5
      const planted = bottom - HALF * sy
      out.x = body.x
      out.y = body.y + (planted - body.y) * body.planted
      out.sx = sx; out.sy = sy
      out.angle = body.angle
      out.opacity = g < 0.03 ? 0 : 1
      return out
    },
    droplet(i, out) {
      if (i < head || i >= tail) return false
      sample(lut, dPos[i], tmp)
      out.x = tmp.x; out.y = tmp.y
      out.r = DROPLET_R * (phase === 'emerge' ? Math.sqrt(Math.max(0, 1 - emergeProgress)) : 1)
      return true
    },
    phase: () => phase,
  }
}
