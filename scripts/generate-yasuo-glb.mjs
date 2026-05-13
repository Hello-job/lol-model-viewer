import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import * as THREE from 'three'
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js'

const root = resolve(import.meta.dirname, '..')
const outPath = resolve(root, 'public/champions/models/yasuo.glb')

if (!globalThis.FileReader) {
  globalThis.FileReader = class FileReader {
    result = null
    onloadend = null

    async readAsArrayBuffer(blob) {
      this.result = await blob.arrayBuffer()
      this.onloadend?.()
    }
  }
}

function material(color, roughness = 0.72, metalness = 0.18) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
  })
}

function mesh(geometry, mat, position, rotation = [0, 0, 0], scale = [1, 1, 1]) {
  const node = new THREE.Mesh(geometry, mat)
  node.position.set(...position)
  node.rotation.set(...rotation)
  node.scale.set(...scale)
  node.castShadow = true
  node.receiveShadow = true
  return node
}

const bronze = material('#b88342', 0.48, 0.34)
const cloth = material('#173d58', 0.86, 0.06)
const steel = material('#c7d6e4', 0.38, 0.62)
const leather = material('#15100f', 0.82, 0.1)
const skin = material('#b78157', 0.75, 0.05)
const jade = material('#48b8c0', 0.56, 0.2)

const model = new THREE.Group()
model.name = 'Yasuo'

model.add(mesh(new THREE.CapsuleGeometry(0.44, 1.08, 8, 16), cloth, [0, 1.32, 0], [0, 0, 0]))
model.add(mesh(new THREE.BoxGeometry(0.88, 0.14, 0.54), bronze, [0, 1.82, 0], [0, 0, 0.03]))
model.add(mesh(new THREE.SphereGeometry(0.28, 24, 16), skin, [0, 2.08, 0.02]))
model.add(mesh(new THREE.ConeGeometry(0.2, 0.82, 9), leather, [0.05, 2.56, -0.02], [-0.24, 0, -0.14], [0.9, 1, 0.9]))

model.add(mesh(new THREE.CapsuleGeometry(0.13, 0.86, 7, 10), cloth, [-0.56, 1.35, 0.05], [0.12, 0.1, -0.44]))
model.add(mesh(new THREE.CapsuleGeometry(0.13, 0.86, 7, 10), cloth, [0.56, 1.35, 0.05], [0.12, -0.1, 0.44]))
model.add(mesh(new THREE.CapsuleGeometry(0.14, 0.92, 7, 10), leather, [-0.25, 0.45, 0], [0.16, 0, 0.18]))
model.add(mesh(new THREE.CapsuleGeometry(0.14, 0.92, 7, 10), leather, [0.25, 0.45, 0], [0.16, 0, -0.18]))

model.add(mesh(new THREE.BoxGeometry(0.18, 0.08, 2.35), steel, [0.72, 1.42, 0.24], [0.18, -0.88, 0.84]))
model.add(mesh(new THREE.BoxGeometry(0.18, 0.12, 0.56), bronze, [0.38, 1.04, 0.02], [0.05, -0.72, 0.8]))
model.add(mesh(new THREE.TorusGeometry(0.18, 0.018, 8, 32), jade, [0, 1.32, 0.31], [Math.PI / 2, 0, 0]))
model.add(mesh(new THREE.CylinderGeometry(0.48, 0.58, 0.1, 48), bronze, [0, -0.05, 0], [0, 0, 0]))

model.add(mesh(new THREE.BoxGeometry(0.92, 0.08, 0.22), bronze, [0, 0.95, -0.18], [0, 0, 0]))
model.add(mesh(new THREE.CapsuleGeometry(0.09, 0.56, 6, 10), cloth, [-0.44, 0.9, -0.18], [0.22, 0, 0.18]))
model.add(mesh(new THREE.CapsuleGeometry(0.09, 0.56, 6, 10), cloth, [0.44, 0.9, -0.18], [0.22, 0, -0.18]))

model.traverse((node) => {
  if (node.isMesh) {
    node.geometry.computeVertexNormals()
  }
})

const scene = new THREE.Scene()
scene.add(model)

const glb = await new Promise((resolveOutput, reject) => {
  new GLTFExporter().parse(
    scene,
    (result) => resolveOutput(result),
    reject,
    { binary: true, trs: false },
  )
})

await mkdir(dirname(outPath), { recursive: true })
await writeFile(outPath, Buffer.from(glb))
console.log(outPath)
