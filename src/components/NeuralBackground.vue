<script setup>
import { ref, onMounted, onUnmounted, watch } from 'vue'
import * as THREE from 'three'
import { useTheme } from '@/composables/useTheme'

const canvasContainer = ref(null)
const { theme } = useTheme()

let animationFrameId = null
let renderer = null
let scene = null
let camera = null
let nodesPoints = null
let linesMesh = null
let pulsesPoints = null
let nodeTexture = null
let pulseTexture = null

// Parámetros y buffers
let nodeCount = 70
const maxConnections = 350
const maxPulses = 35
const connectionDistance = 18
const mouseInfluenceRadius = 22

let nodePositions = []
let nodeVelocities = []
let nodeBaseSizes = []
let nodeEnergies = []

let linePositionsBuffer = null
let lineColorsBuffer = null
let linePosAttr = null
let lineColAttr = null

let pulsePositionsBuffer = null
let pulseColorsBuffer = null
let pulseSizesBuffer = null
let pulsePosAttr = null
let pulseColAttr = null
let pulseSizeAttr = null

let activePulses = []
let pulseSpawnTimer = 0

// Interacción
const mouse = { x: 0, y: 0, targetX: 0, targetY: 0, worldPos: new THREE.Vector3(9999, 9999, 0), active: false }
let scrollY = 0
let targetScrollY = 0
let isReducedMotion = false

// Paletas por tema
const getThemeColors = (isDark) => {
  if (isDark) {
    return {
      nodeColorA: new THREE.Color('#39d353'), // verde terminal fósforo
      nodeColorB: new THREE.Color('#3d5245'), // gris pino técnico
      nodeColorBright: new THREE.Color('#86efac'),
      lineColorA: new THREE.Color('#238636'),
      lineColorB: new THREE.Color('#2d3b32'),
      pulseColor: new THREE.Color('#bbf7d0'),
      lineAlphaBase: 0.16,
      nodeAlpha: 0.48,
      blending: THREE.AdditiveBlending,
    }
  } else {
    return {
      nodeColorA: new THREE.Color('#15803d'), // verde bosque técnico
      nodeColorB: new THREE.Color('#22c55e'), // verde consola
      nodeColorBright: new THREE.Color('#166534'),
      lineColorA: new THREE.Color('#15803d'),
      lineColorB: new THREE.Color('#5a6960'),
      pulseColor: new THREE.Color('#15803d'),
      lineAlphaBase: 0.14,
      nodeAlpha: 0.40,
      blending: THREE.NormalBlending,
    }
  }
}

let currentColors = getThemeColors(theme.value === 'dark')

// Generador de textura circular procedural con halo fino y nítido (neutro para teñir con vertexColors)
const createGlowTexture = (isSolid = false) => {
  const canvas = document.createElement('canvas')
  canvas.width = 128
  canvas.height = 128
  const ctx = canvas.getContext('2d')

  const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  if (isSolid) {
    gradient.addColorStop(0, 'rgba(255, 255, 255, 1)')
    gradient.addColorStop(0.2, 'rgba(255, 255, 255, 0.88)')
    gradient.addColorStop(0.45, 'rgba(255, 255, 255, 0.35)')
    gradient.addColorStop(0.8, 'rgba(255, 255, 255, 0)')
  } else {
    gradient.addColorStop(0, 'rgba(255, 255, 255, 1)')
    gradient.addColorStop(0.22, 'rgba(255, 255, 255, 0.65)')
    gradient.addColorStop(0.5, 'rgba(255, 255, 255, 0.18)')
    gradient.addColorStop(0.82, 'rgba(255, 255, 255, 0)')
  }

  ctx.fillStyle = gradient
  ctx.beginPath()
  ctx.arc(64, 64, 64, 0, Math.PI * 2)
  ctx.fill()

  const texture = new THREE.CanvasTexture(canvas)
  texture.needsUpdate = true
  return texture
}

const initScene = () => {
  if (!canvasContainer.value) return

  const width = window.innerWidth
  const height = window.innerHeight

  isReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || false
  nodeCount = width < 768 ? 36 : 64

  // 1. Scene & Camera
  scene = new THREE.Scene()
  camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 1000)
  camera.position.z = 65

  // 2. Renderer
  renderer = new THREE.WebGLRenderer({
    powerPreference: 'high-performance',
    antialias: true,
    alpha: true,
  })
  renderer.setSize(width, height)
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.setClearColor(0x000000, 0)
  canvasContainer.value.appendChild(renderer.domElement)

  // 3. Texturas
  nodeTexture = createGlowTexture(false)
  pulseTexture = createGlowTexture(true)

  // 4. Inicializar Nodos (Neuronas)
  nodePositions = []
  nodeVelocities = []
  nodeBaseSizes = []
  nodeEnergies = []

  const nodePosArray = new Float32Array(nodeCount * 3)
  const nodeColArray = new Float32Array(nodeCount * 3)
  const nodeSizeArray = new Float32Array(nodeCount)

  const spreadX = width < 768 ? 32 : 54
  const spreadY = width < 768 ? 40 : 34
  const spreadZ = 28

  for (let i = 0; i < nodeCount; i++) {
    const x = (Math.random() - 0.5) * spreadX * 2
    const y = (Math.random() - 0.5) * spreadY * 2
    const z = (Math.random() - 0.5) * spreadZ * 2

    nodePositions.push(new THREE.Vector3(x, y, z))
    nodeVelocities.push(
      new THREE.Vector3(
        (Math.random() - 0.5) * 0.035,
        (Math.random() - 0.5) * 0.035,
        (Math.random() - 0.5) * 0.025
      )
    )

    const baseSize = 1.3 + Math.random() * 0.9
    nodeBaseSizes.push(baseSize)
    nodeEnergies.push(0)

    nodePosArray[i * 3] = x
    nodePosArray[i * 3 + 1] = y
    nodePosArray[i * 3 + 2] = z

    const colorRatio = Math.random()
    const color = currentColors.nodeColorA.clone().lerp(currentColors.nodeColorB, colorRatio)
    nodeColArray[i * 3] = color.r
    nodeColArray[i * 3 + 1] = color.g
    nodeColArray[i * 3 + 2] = color.b

    nodeSizeArray[i] = baseSize
  }

  const nodesGeometry = new THREE.BufferGeometry()
  nodesGeometry.setAttribute('position', new THREE.BufferAttribute(nodePosArray, 3))
  nodesGeometry.setAttribute('color', new THREE.BufferAttribute(nodeColArray, 3))
  nodesGeometry.setAttribute('size', new THREE.BufferAttribute(nodeSizeArray, 1))

  const nodesMaterial = new THREE.PointsMaterial({
    size: width < 768 ? 2.1 : 1.7,
    vertexColors: true,
    map: nodeTexture,
    transparent: true,
    opacity: currentColors.nodeAlpha,
    blending: currentColors.blending,
    depthWrite: false,
  })

  nodesPoints = new THREE.Points(nodesGeometry, nodesMaterial)
  scene.add(nodesPoints)

  // 5. Conexiones (LineSegments)
  linePositionsBuffer = new Float32Array(maxConnections * 2 * 3)
  lineColorsBuffer = new Float32Array(maxConnections * 2 * 3)

  const lineGeometry = new THREE.BufferGeometry()
  linePosAttr = new THREE.BufferAttribute(linePositionsBuffer, 3)
  lineColAttr = new THREE.BufferAttribute(lineColorsBuffer, 3)
  linePosAttr.setUsage(THREE.DynamicDrawUsage)
  lineColAttr.setUsage(THREE.DynamicDrawUsage)

  lineGeometry.setAttribute('position', linePosAttr)
  lineGeometry.setAttribute('color', lineColAttr)

  const lineMaterial = new THREE.LineBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 1,
    blending: currentColors.blending,
    depthWrite: false,
  })

  linesMesh = new THREE.LineSegments(lineGeometry, lineMaterial)
  scene.add(linesMesh)

  // 6. Pulsos Sinápticos
  pulsePositionsBuffer = new Float32Array(maxPulses * 3)
  pulseColorsBuffer = new Float32Array(maxPulses * 3)
  pulseSizesBuffer = new Float32Array(maxPulses)

  const pulseGeometry = new THREE.BufferGeometry()
  pulsePosAttr = new THREE.BufferAttribute(pulsePositionsBuffer, 3)
  pulseColAttr = new THREE.BufferAttribute(pulseColorsBuffer, 3)
  pulseSizeAttr = new THREE.BufferAttribute(pulseSizesBuffer, 1)
  pulsePosAttr.setUsage(THREE.DynamicDrawUsage)
  pulseColAttr.setUsage(THREE.DynamicDrawUsage)
  pulseSizeAttr.setUsage(THREE.DynamicDrawUsage)

  pulseGeometry.setAttribute('position', pulsePosAttr)
  pulseGeometry.setAttribute('color', pulseColAttr)
  pulseGeometry.setAttribute('size', pulseSizeAttr)

  const pulseMaterial = new THREE.PointsMaterial({
    size: width < 768 ? 2.3 : 1.9,
    vertexColors: true,
    map: pulseTexture,
    transparent: true,
    opacity: 0.9,
    blending: currentColors.blending,
    depthWrite: false,
  })

  pulsesPoints = new THREE.Points(pulseGeometry, pulseMaterial)
  scene.add(pulsesPoints)

  // Iniciar loop
  animate()
}

// Bucle de animación
const animate = () => {
  animationFrameId = requestAnimationFrame(animate)

  // 1. Suavizado de mouse y scroll
  mouse.x += (mouse.targetX - mouse.x) * 0.05
  mouse.y += (mouse.targetY - mouse.y) * 0.05
  scrollY += (targetScrollY - scrollY) * 0.06

  // Proyectar coordenadas del mouse al plano 3D (z = 0)
  if (mouse.active) {
    const vector = new THREE.Vector3(mouse.x, mouse.y, 0.5)
    vector.unproject(camera)
    const dir = vector.sub(camera.position).normalize()
    const distance = -camera.position.z / dir.z
    mouse.worldPos.copy(camera.position).add(dir.multiplyScalar(distance))
  } else {
    mouse.worldPos.set(9999, 9999, 0)
  }

  // Paralaje de cámara según mouse y scroll
  const scrollOffset = scrollY * 0.015
  camera.position.x = mouse.x * 4.5
  camera.position.y = -mouse.y * 3.5 - scrollOffset * 0.4
  camera.position.z = 65 + Math.sin(scrollY * 0.002) * 5
  camera.lookAt(0, -scrollOffset * 0.4, 0)

  // Rotación global sutil
  if (scene) {
    scene.rotation.y = mouse.x * 0.08 + scrollY * 0.0003
    scene.rotation.x = -mouse.y * 0.06
  }

  // 2. Actualizar posiciones de nodos
  const posAttr = nodesPoints.geometry.attributes.position
  const colAttr = nodesPoints.geometry.attributes.color
  const spreadX = window.innerWidth < 768 ? 32 : 54
  const spreadY = window.innerWidth < 768 ? 40 : 34
  const spreadZ = 28

  for (let i = 0; i < nodeCount; i++) {
    const pos = nodePositions[i]
    const vel = nodeVelocities[i]

    if (!isReducedMotion) {
      pos.add(vel)

      // Rebote suave en los límites
      if (Math.abs(pos.x) > spreadX) vel.x *= -1
      if (Math.abs(pos.y) > spreadY) vel.y *= -1
      if (Math.abs(pos.z) > spreadZ) vel.z *= -1
    }

    // Interacción con el cursor (leve atracción/repulsión)
    if (mouse.active) {
      const dMouse = pos.distanceTo(mouse.worldPos)
      if (dMouse < mouseInfluenceRadius) {
        nodeEnergies[i] = Math.max(nodeEnergies[i], 1 - dMouse / mouseInfluenceRadius)
      }
    }

    // Decaimiento de energía del nodo
    nodeEnergies[i] = Math.max(0, nodeEnergies[i] - 0.02)

    posAttr.setXYZ(i, pos.x, pos.y, pos.z)

    // Brillo dinámico según energía
    const energy = nodeEnergies[i]
    const baseColor = (i % 2 === 0 ? currentColors.nodeColorA : currentColors.nodeColorB)
    const finalColor = baseColor.clone().lerp(currentColors.nodeColorBright, energy * 0.8)

    colAttr.setXYZ(i, finalColor.r, finalColor.g, finalColor.b)
  }
  posAttr.needsUpdate = true
  colAttr.needsUpdate = true

  // 3. Calcular Conexiones Sinápticas (Líneas)
  let lineIdx = 0
  const activePairs = []

  for (let i = 0; i < nodeCount; i++) {
    for (let j = i + 1; j < nodeCount; j++) {
      if (lineIdx >= maxConnections) break

      const p1 = nodePositions[i]
      const p2 = nodePositions[j]
      const dist = p1.distanceTo(p2)

      if (dist < connectionDistance) {
        activePairs.push({ from: i, to: j, p1, p2, dist })

        const alpha = (1 - dist / connectionDistance) * currentColors.lineAlphaBase
        const energyBoost = (nodeEnergies[i] + nodeEnergies[j]) * 0.15
        const finalAlpha = Math.min(0.30, alpha + energyBoost)

        const c1 = currentColors.lineColorA.clone().multiplyScalar(finalAlpha)
        const c2 = currentColors.lineColorB.clone().multiplyScalar(finalAlpha)

        const baseIdx = lineIdx * 6
        linePositionsBuffer[baseIdx] = p1.x
        linePositionsBuffer[baseIdx + 1] = p1.y
        linePositionsBuffer[baseIdx + 2] = p1.z
        linePositionsBuffer[baseIdx + 3] = p2.x
        linePositionsBuffer[baseIdx + 4] = p2.y
        linePositionsBuffer[baseIdx + 5] = p2.z

        lineColorsBuffer[baseIdx] = c1.r
        lineColorsBuffer[baseIdx + 1] = c1.g
        lineColorsBuffer[baseIdx + 2] = c1.b
        lineColorsBuffer[baseIdx + 3] = c2.r
        lineColorsBuffer[baseIdx + 4] = c2.g
        lineColorsBuffer[baseIdx + 5] = c2.b

        lineIdx++
      }
    }
  }

  // Conexión adicional con el puntero si está activo (sutil, sin deslumbrar)
  if (mouse.active && lineIdx < maxConnections) {
    for (let i = 0; i < nodeCount; i++) {
      if (lineIdx >= maxConnections) break
      const p1 = nodePositions[i]
      const dist = p1.distanceTo(mouse.worldPos)
      if (dist < mouseInfluenceRadius) {
        const alpha = (1 - dist / mouseInfluenceRadius) * 0.25
        const c1 = currentColors.nodeColorA.clone().multiplyScalar(alpha)
        const c2 = currentColors.nodeColorBright.clone().multiplyScalar(alpha)

        const baseIdx = lineIdx * 6
        linePositionsBuffer[baseIdx] = p1.x
        linePositionsBuffer[baseIdx + 1] = p1.y
        linePositionsBuffer[baseIdx + 2] = p1.z
        linePositionsBuffer[baseIdx + 3] = mouse.worldPos.x
        linePositionsBuffer[baseIdx + 4] = mouse.worldPos.y
        linePositionsBuffer[baseIdx + 5] = mouse.worldPos.z

        lineColorsBuffer[baseIdx] = c1.r
        lineColorsBuffer[baseIdx + 1] = c1.g
        lineColorsBuffer[baseIdx + 2] = c1.b
        lineColorsBuffer[baseIdx + 3] = c2.r
        lineColorsBuffer[baseIdx + 4] = c2.g
        lineColorsBuffer[baseIdx + 5] = c2.b

        lineIdx++
      }
    }
  }

  // Limpiar el resto del buffer de líneas
  for (let k = lineIdx * 6; k < maxConnections * 6; k++) {
    linePositionsBuffer[k] = 0
    lineColorsBuffer[k] = 0
  }

  linePosAttr.needsUpdate = true
  lineColAttr.needsUpdate = true
  linesMesh.geometry.setDrawRange(0, lineIdx * 2)

  // 4. Gestión de Pulsos Sinápticos (Impulsos viajando entre neuronas)
  pulseSpawnTimer++
  if (pulseSpawnTimer > 12 && activePairs.length > 0 && activePulses.length < maxPulses && !isReducedMotion) {
    pulseSpawnTimer = 0
    const randomPair = activePairs[Math.floor(Math.random() * activePairs.length)]
    activePulses.push({
      from: randomPair.from,
      to: randomPair.to,
      progress: 0,
      speed: 0.012 + Math.random() * 0.016,
    })
  }

  let pulseIdx = 0
  for (let i = activePulses.length - 1; i >= 0; i--) {
    const pulse = activePulses[i]
    pulse.progress += pulse.speed

    if (pulse.progress >= 1) {
      // Al llegar al nodo destino, iluminar la neurona
      nodeEnergies[pulse.to] = 1.0

      // Probabilidad de desencadenar un nuevo pulso sináptico en cadena
      if (Math.random() < 0.4 && activePulses.length < maxPulses) {
        const nextPairs = activePairs.filter((p) => p.from === pulse.to || p.to === pulse.to)
        if (nextPairs.length > 0) {
          const next = nextPairs[Math.floor(Math.random() * nextPairs.length)]
          const nextTarget = next.from === pulse.to ? next.to : next.from
          activePulses.push({
            from: pulse.to,
            to: nextTarget,
            progress: 0,
            speed: 0.014 + Math.random() * 0.018,
          })
        }
      }

      activePulses.splice(i, 1)
      continue
    }

    const p1 = nodePositions[pulse.from]
    const p2 = nodePositions[pulse.to]
    if (!p1 || !p2) continue

    const currentPos = p1.clone().lerp(p2, pulse.progress)
    const baseIdx = pulseIdx * 3

    pulsePositionsBuffer[baseIdx] = currentPos.x
    pulsePositionsBuffer[baseIdx + 1] = currentPos.y
    pulsePositionsBuffer[baseIdx + 2] = currentPos.z

    const pCol = currentColors.pulseColor
    pulseColorsBuffer[baseIdx] = pCol.r
    pulseColorsBuffer[baseIdx + 1] = pCol.g
    pulseColorsBuffer[baseIdx + 2] = pCol.b

    pulseSizesBuffer[pulseIdx] = 2.2
    pulseIdx++
  }

  // Limpiar el resto del buffer de pulsos
  for (let k = pulseIdx * 3; k < maxPulses * 3; k++) {
    pulsePositionsBuffer[k] = 0
    pulseColorsBuffer[k] = 0
  }
  for (let k = pulseIdx; k < maxPulses; k++) {
    pulseSizesBuffer[k] = 0
  }

  pulsePosAttr.needsUpdate = true
  pulseColAttr.needsUpdate = true
  pulseSizeAttr.needsUpdate = true
  pulsesPoints.geometry.setDrawRange(0, pulseIdx)

  renderer.render(scene, camera)
}

// Escuchadores de eventos
const onPointerMove = (e) => {
  mouse.targetX = (e.clientX / window.innerWidth) * 2 - 1
  mouse.targetY = -(e.clientY / window.innerHeight) * 2 + 1
  mouse.active = true
}

const onPointerLeave = () => {
  mouse.active = false
  mouse.targetX = 0
  mouse.targetY = 0
}

const onScroll = () => {
  targetScrollY = window.scrollY
}

const onResize = () => {
  if (!renderer || !camera) return
  const w = window.innerWidth
  const h = window.innerHeight

  camera.aspect = w / h
  camera.updateProjectionMatrix()
  renderer.setSize(w, h)
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
}

const onVisibilityChange = () => {
  if (document.hidden) {
    if (animationFrameId) {
      cancelAnimationFrame(animationFrameId)
      animationFrameId = null
    }
  } else {
    if (!animationFrameId) {
      animate()
    }
  }
}

// Actualizar colores cuando cambia el tema (Claro / Oscuro)
watch(theme, (newTheme) => {
  currentColors = getThemeColors(newTheme === 'dark')

  if (nodesPoints && linesMesh && pulsesPoints) {
    nodesPoints.material.blending = currentColors.blending
    nodesPoints.material.opacity = currentColors.nodeAlpha
    nodesPoints.material.needsUpdate = true

    linesMesh.material.blending = currentColors.blending
    linesMesh.material.needsUpdate = true

    pulsesPoints.material.blending = currentColors.blending
    pulsesPoints.material.needsUpdate = true
  }
})

onMounted(() => {
  initScene()
  window.addEventListener('pointermove', onPointerMove, { passive: true })
  window.addEventListener('mouseleave', onPointerLeave, { passive: true })
  window.addEventListener('scroll', onScroll, { passive: true })
  window.addEventListener('resize', onResize, { passive: true })
  document.addEventListener('visibilitychange', onVisibilityChange)
})

onUnmounted(() => {
  if (animationFrameId) cancelAnimationFrame(animationFrameId)
  window.removeEventListener('pointermove', onPointerMove)
  window.removeEventListener('mouseleave', onPointerLeave)
  window.removeEventListener('scroll', onScroll)
  window.removeEventListener('resize', onResize)
  document.removeEventListener('visibilitychange', onVisibilityChange)

  // Limpieza de memoria Three.js
  if (nodesPoints) {
    nodesPoints.geometry.dispose()
    nodesPoints.material.dispose()
  }
  if (linesMesh) {
    linesMesh.geometry.dispose()
    linesMesh.material.dispose()
  }
  if (pulsesPoints) {
    pulsesPoints.geometry.dispose()
    pulsesPoints.material.dispose()
  }
  if (nodeTexture) nodeTexture.dispose()
  if (pulseTexture) pulseTexture.dispose()
  if (renderer) {
    renderer.dispose()
    if (renderer.domElement && renderer.domElement.parentNode) {
      renderer.domElement.parentNode.removeChild(renderer.domElement)
    }
  }
})
</script>

<template>
  <div ref="canvasContainer" class="neural-bg" aria-hidden="true"></div>
</template>

<style scoped>
.neural-bg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 1;
  /* Máscara inteligente que disuelve la red en el área del texto y stats para máxima legibilidad */
  mask-image: radial-gradient(ellipse 48% 42% at 28% 52%, rgba(0, 0, 0, 0.05) 0%, rgba(0, 0, 0, 0.18) 35%, rgba(0, 0, 0, 0.7) 65%, #000 95%);
  -webkit-mask-image: radial-gradient(ellipse 48% 42% at 28% 52%, rgba(0, 0, 0, 0.05) 0%, rgba(0, 0, 0, 0.18) 35%, rgba(0, 0, 0, 0.7) 65%, #000 95%);
  transition: opacity 0.3s ease;
}

:deep(canvas) {
  display: block;
  width: 100% !important;
  height: 100% !important;
  pointer-events: none;
}

@media (max-width: 991px) {
  .neural-bg {
    mask-image: radial-gradient(circle at 50% 35%, rgba(0, 0, 0, 0.08) 0%, rgba(0, 0, 0, 0.22) 35%, rgba(0, 0, 0, 0.75) 75%, #000 100%);
    -webkit-mask-image: radial-gradient(circle at 50% 35%, rgba(0, 0, 0, 0.08) 0%, rgba(0, 0, 0, 0.22) 35%, rgba(0, 0, 0, 0.75) 75%, #000 100%);
  }
}
</style>
