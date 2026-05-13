import { StrictMode, Suspense, useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react'
import { createRoot } from 'react-dom/client'
import { Canvas, useFrame } from '@react-three/fiber'
import { Html, OrbitControls, useGLTF } from '@react-three/drei'
import {
  ArrowLeft,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Copy,
  Crosshair,
  Download,
  Eye,
  Filter,
  KeyRound,
  Lock,
  Menu,
  RefreshCw,
  Shield,
  Swords,
  Upload,
  WandSparkles,
  Wind,
  Zap,
} from 'lucide-react'
import * as THREE from 'three'
import {
  champions,
  defaultChampionId,
  defaultModelUrl,
  getAdjacentChampionId,
  getChampionViewModel,
  getSelectableChampions,
  localModels,
  pedestalModelUrl,
  type Champion,
  type Skill,
  type StatKey,
} from './champion-data'
import '../../styles.css'

type GeneratorMode = 'text' | 'image' | 'multiview'
type ViewKey = 'front' | 'left' | 'back' | 'right'
type TextureAlignment = 'original_image' | 'geometry'
type OrientationMode = 'default' | 'align_image'
type TextureQuality = 'standard' | 'detailed'
type AppRoute = 'champions' | 'model'
type SlideDirection = 'from-left' | 'from-right'

type TripoOutput = {
  model?: string
  base_model?: string
  pbr_model?: string
  rendered_image?: string
}

type TripoTask = {
  task_id: string
  status: 'queued' | 'running' | 'success' | 'failed' | 'banned' | 'expired' | 'cancelled' | 'unknown'
  output?: TripoOutput
  progress?: number
}

type TripoEnvelope<T> = {
  code: number
  data: T
  message?: string
}

const tripoTaskUrl = '/tripo-api/v2/openapi/task'
const tripoUploadUrl = '/tripo-api/v2/openapi/upload/sts'

const multiviewSlots: Array<{ key: ViewKey; label: string; hint: string; required?: boolean }> = [
  { key: 'front', label: '正面', hint: '必填', required: true },
  { key: 'left', label: '左侧', hint: '可选' },
  { key: 'back', label: '背面', hint: '可选' },
  { key: 'right', label: '右侧', hint: '可选' },
]

const createEmptyViewFiles = (): Record<ViewKey, File | null> => ({
  front: null,
  left: null,
  back: null,
  right: null,
})

const taskStatusLabels: Record<TripoTask['status'], string> = {
  queued: '排队中',
  running: '生成中',
  success: '生成成功',
  failed: '生成失败',
  banned: '内容未通过',
  expired: '任务已过期',
  cancelled: '任务已取消',
  unknown: '未知状态',
}

function getRouteFromLocation(): AppRoute {
  return window.location.pathname === '/model' ? 'model' : 'champions'
}

const statLabels: Array<{ key: StatKey; label: string; icon: typeof Swords }> = [
  { key: 'damage', label: '伤害', icon: Crosshair },
  { key: 'mobility', label: '机动', icon: Zap },
  { key: 'survivability', label: '生存', icon: Shield },
  { key: 'utility', label: '功能', icon: Wind },
  { key: 'difficulty', label: '难度', icon: Swords },
]

function HeroModel({ modelUrl }: { modelUrl: string }) {
  const groupRef = useRef<THREE.Group>(null)
  const { scene } = useGLTF(modelUrl)
  const model = useMemo(() => {
    const clone = scene.clone(true)
    clone.traverse((object) => {
      if ((object as THREE.Mesh).isMesh) {
        const mesh = object as THREE.Mesh
        mesh.castShadow = true
        mesh.receiveShadow = true
      }
    })
    const bounds = new THREE.Box3().setFromObject(clone)
    const size = new THREE.Vector3()
    const center = new THREE.Vector3()
    bounds.getSize(size)
    bounds.getCenter(center)
    clone.position.x -= center.x
    clone.position.y -= bounds.min.y
    clone.position.z -= center.z

    const largestAxis = Math.max(size.x, size.y, size.z, 1)
    return {
      scene: clone,
      scale: 2.85 / largestAxis,
    }
  }, [scene])

  useFrame((_, delta) => {
    if (!groupRef.current) return
    groupRef.current.rotation.y += delta * 0.22
    groupRef.current.position.y = -1.38 + Math.sin(Date.now() * 0.0012) * 0.035
  })

  return (
    <group ref={groupRef} position={[0, -1.38, 0]} rotation={[0, -0.38, 0]} scale={model.scale}>
      <primitive object={model.scene} />
    </group>
  )
}

function PedestalModel() {
  const { scene } = useGLTF(pedestalModelUrl)
  const model = useMemo(() => {
    const clone = scene.clone(true)
    clone.traverse((object) => {
      if ((object as THREE.Mesh).isMesh) {
        const mesh = object as THREE.Mesh
        mesh.castShadow = true
        mesh.receiveShadow = true
      }
    })

    const bounds = new THREE.Box3().setFromObject(clone)
    const size = new THREE.Vector3()
    const center = new THREE.Vector3()
    bounds.getSize(size)
    bounds.getCenter(center)
    clone.position.x -= center.x
    clone.position.y -= bounds.min.y
    clone.position.z -= center.z

    const largestAxis = Math.max(size.x, size.y, size.z, 1)
    return {
      scene: clone,
      scale: 3.35 / largestAxis,
    }
  }, [scene])

  return (
    <group position={[0, -1.48, 0]} rotation={[0, -0.18, 0]} scale={model.scale}>
      <primitive object={model.scene} />
    </group>
  )
}

function ChampionStage({ modelUrl }: { modelUrl: string }) {
  return (
    <Canvas
      camera={{ position: [3.4, 1.85, 5.6], fov: 35 }}
      frameloop="always"
      gl={{ alpha: false, antialias: true, preserveDrawingBuffer: true }}
      onCreated={({ camera }) => camera.lookAt(0, 0.12, 0)}
      shadows
    >
      <color attach="background" args={['#14283b']} />
      <fog attach="fog" args={['#14283b', 5.8, 9.8]} />
      <ambientLight intensity={1.28} />
      <directionalLight
        castShadow
        intensity={2.75}
        position={[3.4, 5.2, 2.6]}
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
      />
      <pointLight intensity={5.5} position={[-2.9, 1.6, 2.1]} color="#52d7e3" />
      <pointLight intensity={2.4} position={[2.6, 2.2, -1.6]} color="#f0efe6" />
      <Suspense
        fallback={
          <Html center>
            <span className="model-loader">MODEL LOADING</span>
          </Html>
        }
      >
        <HeroModel key={modelUrl} modelUrl={modelUrl} />
        <PedestalModel />
      </Suspense>
      <OrbitControls enablePan={false} minDistance={3.8} maxDistance={6.2} minPolarAngle={1.05} maxPolarAngle={1.42} />
    </Canvas>
  )
}

function getFileType(file: File) {
  if (file.type.includes('png')) return 'png'
  if (file.type.includes('webp')) return 'webp'
  return 'jpg'
}

async function readTripoResponse<T>(response: Response): Promise<TripoEnvelope<T>> {
  const json = (await response.json()) as TripoEnvelope<T>
  if (!response.ok || json.code !== 0) {
    throw new Error(json.message || `Tripo request failed: ${response.status}`)
  }
  return json
}

function GeneratorPanel({ onModelReady }: { onModelReady: (url: string) => void }) {
  const [apiKey, setApiKey] = useState(() => localStorage.getItem('tripo-api-key') ?? '')
  const [mode, setMode] = useState<GeneratorMode>('text')
  const [prompt, setPrompt] = useState('a low poly fantasy swordsman, game ready GLB asset')
  const [negativePrompt, setNegativePrompt] = useState('blurry, broken hands, extra limbs')
  const [faceLimit, setFaceLimit] = useState(5000)
  const [texture, setTexture] = useState(true)
  const [pbr, setPbr] = useState(true)
  const [textureQuality, setTextureQuality] = useState<TextureQuality>('detailed')
  const [textureAlignment, setTextureAlignment] = useState<TextureAlignment>('original_image')
  const [orientation, setOrientation] = useState<OrientationMode>('default')
  const [autoSize, setAutoSize] = useState(false)
  const [compressGeometry, setCompressGeometry] = useState(false)
  const [exportUv, setExportUv] = useState(true)
  const [modelSeed, setModelSeed] = useState('')
  const [textureSeed, setTextureSeed] = useState('')
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [multiviewFiles, setMultiviewFiles] = useState<Record<ViewKey, File | null>>(createEmptyViewFiles)
  const [taskId, setTaskId] = useState('')
  const [progress, setProgress] = useState(0)
  const [status, setStatus] = useState('就绪')
  const [resultUrl, setResultUrl] = useState('')
  const [previewUrl, setPreviewUrl] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isPolling, setIsPolling] = useState(false)
  const busy = isSubmitting || isPolling

  const saveApiKey = (value: string) => {
    setApiKey(value)
    if (value.trim()) localStorage.setItem('tripo-api-key', value.trim())
    else localStorage.removeItem('tripo-api-key')
  }

  const parseOptionalInteger = (value: string, label: string) => {
    if (!value.trim()) return undefined
    const parsed = Number(value)
    if (!Number.isInteger(parsed)) throw new Error(`${label} 必须是整数`)
    return parsed
  }

  const uploadFile = async (file: File, label: string) => {
    setStatus(`正在上传${label}`)
    const formData = new FormData()
    formData.append('file', file)

    const response = await fetch(tripoUploadUrl, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey.trim()}`,
      },
      body: formData,
    })
    const json = await readTripoResponse<{ image_token: string }>(response)
    return json.data.image_token
  }

  const createBasePayload = () => {
    const modelSeedValue = parseOptionalInteger(modelSeed, '模型种子')
    const textureSeedValue = parseOptionalInteger(textureSeed, '纹理种子')

    return {
      model_version: 'P1-20260311',
      face_limit: Math.min(20000, Math.max(48, faceLimit)),
      texture,
      pbr,
      texture_quality: textureQuality,
      auto_size: autoSize,
      export_uv: exportUv,
      ...(compressGeometry ? { compress: 'geometry' } : {}),
      ...(modelSeedValue !== undefined ? { model_seed: modelSeedValue } : {}),
      ...(textureSeedValue !== undefined ? { texture_seed: textureSeedValue } : {}),
    }
  }

  const createImagePayload = async () => {
    if (!imageFile) throw new Error('请选择一张 png、jpg 或 webp 图片')
    const fileToken = await uploadFile(imageFile, '参考图')

    return {
      ...createBasePayload(),
      type: 'image_to_model',
      file: {
        type: getFileType(imageFile),
        file_token: fileToken,
      },
      texture_alignment: textureAlignment,
      orientation,
    }
  }

  const createMultiviewPayload = async () => {
    const selectedFiles = multiviewSlots.map((slot) => multiviewFiles[slot.key])
    const selectedCount = selectedFiles.filter(Boolean).length
    if (!multiviewFiles.front) throw new Error('多视角模式必须上传正面图')
    if (selectedCount < 2) throw new Error('多视角模式至少需要两张参考图')

    setStatus(`正在上传 ${selectedCount} 张视角图`)
    const files = await Promise.all(
      selectedFiles.map(async (file, index) => {
        if (!file) return {}
        const token = await uploadFile(file, multiviewSlots[index].key)
        return {
          type: getFileType(file),
          file_token: token,
        }
      }),
    )

    return {
      ...createBasePayload(),
      type: 'multiview_to_model',
      files,
      texture_alignment: textureAlignment,
      orientation,
    }
  }

  const pollTask = async (id: string) => {
    setIsPolling(true)
    setStatus('正在查询任务')

    try {
      for (let attempt = 0; attempt < 120; attempt += 1) {
        const response = await fetch(`${tripoTaskUrl}/${id}`, {
          headers: { Authorization: `Bearer ${apiKey.trim()}` },
        })
        const json = await readTripoResponse<TripoTask>(response)
        const task = json.data
        setProgress(task.progress ?? 0)
        setStatus(taskStatusLabels[task.status] ?? task.status)

        if (task.status === 'success') {
          const output = task.output ?? {}
          const modelUrl = output.pbr_model ?? output.model ?? output.base_model ?? ''
          if (!modelUrl) throw new Error('任务成功但没有返回模型 URL')

          setResultUrl(modelUrl)
          setPreviewUrl(output.rendered_image ?? '')
          onModelReady(modelUrl)
          setStatus('模型已就绪')
          return
        }

        if (!['queued', 'running'].includes(task.status)) {
          throw new Error(`任务结束但未成功：${task.status}`)
        }

        await new Promise((resolve) => setTimeout(resolve, 3000))
      }

      throw new Error('轮询超时，请稍后手动刷新任务')
    } finally {
      setIsPolling(false)
    }
  }

  const createTask = async () => {
    if (!apiKey.trim()) {
      setStatus('缺少 API 密钥')
      return
    }

    setIsSubmitting(true)
    setProgress(0)
    setResultUrl('')
    setPreviewUrl('')

    try {
      const payload = await (async () => {
        if (mode === 'image') return createImagePayload()
        if (mode === 'multiview') return createMultiviewPayload()
        if (!prompt.trim()) throw new Error('提示词不能为空')
        return {
          ...createBasePayload(),
          type: 'text_to_model',
          prompt,
          ...(negativePrompt.trim() ? { negative_prompt: negativePrompt } : {}),
        }
      })()

      setStatus('正在创建任务')
      const response = await fetch(tripoTaskUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey.trim()}`,
        },
        body: JSON.stringify(payload),
      })
      const json = await readTripoResponse<{ task_id: string }>(response)
      setTaskId(json.data.task_id)
      await pollTask(json.data.task_id)
    } catch (error) {
      setStatus(error instanceof Error ? error.message : '未知错误')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleImageChange = (event: ChangeEvent<HTMLInputElement>) => {
    setImageFile(event.target.files?.[0] ?? null)
  }

  const handleViewFileChange = (view: ViewKey, event: ChangeEvent<HTMLInputElement>) => {
    setMultiviewFiles((current) => ({
      ...current,
      [view]: event.target.files?.[0] ?? null,
    }))
  }

  return (
    <section className="generator-panel" aria-label="GLB 生成配置">
      <div className="generator-heading">
        <WandSparkles size={24} />
        <div>
          <h3>GLB 生成器</h3>
          <p>Tripo P1-20260311 · 文本 / 单图 / 多视角</p>
        </div>
      </div>

      <label className="generator-field">
        <span>
          <KeyRound size={15} />
          API 密钥
        </span>
        <input
          value={apiKey}
          onChange={(event) => saveApiKey(event.target.value)}
          placeholder="tsk_***"
          type="password"
        />
      </label>

      <div className="segmented-control" aria-label="生成方式">
        <button className={mode === 'text' ? 'active' : ''} type="button" onClick={() => setMode('text')} disabled={busy}>
          文本生成
        </button>
        <button className={mode === 'image' ? 'active' : ''} type="button" onClick={() => setMode('image')} disabled={busy}>
          单图参考
        </button>
        <button className={mode === 'multiview' ? 'active' : ''} type="button" onClick={() => setMode('multiview')} disabled={busy}>
          多参考图
        </button>
      </div>

      {mode === 'text' ? (
        <>
          <label className="generator-field">
            <span>提示词</span>
            <textarea value={prompt} onChange={(event) => setPrompt(event.target.value)} />
          </label>
          <label className="generator-field">
            <span>反向提示词</span>
            <input value={negativePrompt} onChange={(event) => setNegativePrompt(event.target.value)} />
          </label>
        </>
      ) : mode === 'image' ? (
        <label className="generator-file">
          <Upload size={20} />
          <span>{imageFile ? imageFile.name : '选择参考图'}</span>
          <input accept="image/png,image/jpeg,image/webp" type="file" onChange={handleImageChange} />
        </label>
      ) : (
        <div className="multiview-group">
          <p className="generator-note">顺序固定为正面 / 左侧 / 背面 / 右侧。正面必填，另选至少一个侧面或背面。</p>
          <div className="multiview-grid">
            {multiviewSlots.map((slot) => {
              const file = multiviewFiles[slot.key]
              return (
                <label
                  key={slot.key}
                  className={`view-upload${slot.required ? ' required' : ''}${file ? ' has-file' : ''}`}
                >
                  <Upload size={17} />
                  <span className="view-name">{slot.label}</span>
                  <span className="view-meta">{file ? file.name : slot.hint}</span>
                  <input
                    accept="image/png,image/jpeg,image/webp"
                    type="file"
                    onChange={(event) => handleViewFileChange(slot.key, event)}
                  />
                </label>
              )
            })}
          </div>
        </div>
      )}

      <div className="generator-grid">
        <label className="generator-field">
          <span>面数上限</span>
          <input
            max={20000}
            min={48}
            type="number"
            value={faceLimit}
            onChange={(event) => setFaceLimit(Number(event.target.value))}
          />
        </label>
        <label className="generator-field">
          <span>模型种子</span>
          <input value={modelSeed} onChange={(event) => setModelSeed(event.target.value)} placeholder="随机" />
        </label>
        <label className="generator-field">
          <span>纹理种子</span>
          <input value={textureSeed} onChange={(event) => setTextureSeed(event.target.value)} placeholder="随机" />
        </label>
      </div>

      <div className="generator-options">
        <label>
          <input checked={texture} type="checkbox" onChange={(event) => setTexture(event.target.checked)} />
          纹理
        </label>
        <label>
          <input checked={pbr} type="checkbox" onChange={(event) => setPbr(event.target.checked)} />
          PBR 材质
        </label>
        <label>
          <input checked={autoSize} type="checkbox" onChange={(event) => setAutoSize(event.target.checked)} />
          自动尺寸
        </label>
        <label>
          <input checked={compressGeometry} type="checkbox" onChange={(event) => setCompressGeometry(event.target.checked)} />
          几何压缩
        </label>
        <label>
          <input checked={exportUv} type="checkbox" onChange={(event) => setExportUv(event.target.checked)} />
          导出 UV
        </label>
        <label className="select-field">
          纹理质量
          <select value={textureQuality} onChange={(event) => setTextureQuality(event.target.value as TextureQuality)}>
            <option value="standard">标准</option>
            <option value="detailed">精细</option>
          </select>
        </label>
        {mode !== 'text' ? (
          <>
            <label className="select-field">
              纹理对齐
              <select value={textureAlignment} onChange={(event) => setTextureAlignment(event.target.value as TextureAlignment)}>
                <option value="original_image">贴近原图</option>
                <option value="geometry">贴合几何</option>
              </select>
            </label>
            <label className="select-field">
              朝向
              <select value={orientation} onChange={(event) => setOrientation(event.target.value as OrientationMode)}>
                <option value="default">默认</option>
                <option value="align_image">对齐图片</option>
              </select>
            </label>
          </>
        ) : null}
      </div>

      <button className="generate-button" type="button" disabled={busy} onClick={createTask}>
        <WandSparkles size={18} />
        {busy ? '生成中' : '发起生成'}
      </button>

      <div className="generator-status">
        <span>{status}</span>
        <strong>{progress}%</strong>
        <i style={{ width: `${progress}%` }} />
      </div>

      <div className="task-row">
        <input value={taskId} onChange={(event) => setTaskId(event.target.value)} placeholder="任务 ID" />
        <button type="button" disabled={!taskId || isPolling || !apiKey.trim()} onClick={() => void pollTask(taskId)}>
          <RefreshCw size={16} />
        </button>
      </div>

      {previewUrl ? <img className="generated-preview" src={previewUrl} alt="" /> : null}

      {resultUrl ? (
        <div className="result-actions">
          <button type="button" onClick={() => onModelReady(resultUrl)}>
            <Eye size={16} />
            预览
          </button>
          <a href={resultUrl} rel="noreferrer" target="_blank">
            <Download size={16} />
            下载
          </a>
          <button type="button" onClick={() => void navigator.clipboard.writeText(resultUrl)}>
            <Copy size={16} />
          </button>
        </div>
      ) : null}
    </section>
  )
}

function ChampionCard({ champion, selected, onSelect }: { champion: Champion; selected: boolean; onSelect: () => void }) {
  const unavailable = champion.locked || !champion.modelUrl

  return (
    <button
      className={`champion-card${selected ? ' selected' : ''}`}
      type="button"
      onClick={onSelect}
      disabled={unavailable}
      aria-disabled={unavailable}
    >
      <span className="portrait-frame">
        <img src={champion.portrait} alt="" />
      </span>
      <span className="champion-card-copy">
        <strong>{champion.name}</strong>
        <span>{champion.title}</span>
      </span>
      {unavailable ? <Lock size={18} strokeWidth={2.3} /> : <Swords size={18} strokeWidth={2.2} />}
    </button>
  )
}

function StatRow({ label, value, icon: Icon }: { label: string; value: number; icon: typeof Swords }) {
  const filled = Math.round(value / 10)

  return (
    <div className="stat-row">
      <Icon size={18} strokeWidth={2} />
      <span>{label}</span>
      <span className="stat-bars" aria-label={`${label} ${value}`}>
        {Array.from({ length: 10 }).map((_, index) => (
          <i key={index} className={index < filled ? 'filled' : ''} />
        ))}
      </span>
      <strong>{value}</strong>
    </div>
  )
}

function SkillRow({ skill }: { skill: Skill }) {
  return (
    <div className="skill-row">
      <span className="skill-orb">{skill.key}</span>
      <div>
        <strong>{skill.name}</strong>
        <p>{skill.description}</p>
      </div>
    </div>
  )
}

function ChampionSelectPage() {
  const [selectedId, setSelectedId] = useState(defaultChampionId)
  const [slideDirection, setSlideDirection] = useState<SlideDirection | undefined>()
  const [transitionCount, setTransitionCount] = useState(0)
  const selectedChampion = getChampionViewModel(selectedId)
  const selectableChampions = getSelectableChampions()

  const selectChampion = (championId: string) => {
    const currentIndex = selectableChampions.findIndex((champion) => champion.id === selectedId)
    const nextIndex = selectableChampions.findIndex((champion) => champion.id === championId)
    if (nextIndex < 0 || nextIndex === currentIndex) return

    setSlideDirection(nextIndex > currentIndex ? 'from-right' : 'from-left')
    setTransitionCount((count) => count + 1)
    setSelectedId(championId)
  }

  const navigateChampion = (direction: 'previous' | 'next') => {
    setSlideDirection(direction === 'next' ? 'from-right' : 'from-left')
    setTransitionCount((count) => count + 1)
    setSelectedId(getAdjacentChampionId(selectedId, direction))
  }

  return (
    <main className="champion-select-shell">
      <section className="roster-panel" aria-label="英雄列表">
        <div className="brand-lockup">
          <Swords size={36} strokeWidth={1.6} />
          <div>
            <h1>英雄</h1>
            <p>英雄列表</p>
          </div>
          <button className="icon-button" type="button" aria-label="收起列表">
            <Menu size={19} />
          </button>
        </div>

        <div className="champion-list">
          {champions.map((champion) => (
            <ChampionCard
              key={champion.id}
              champion={champion}
              selected={champion.id === selectedId}
              onSelect={() => {
                if (champion.modelUrl) selectChampion(champion.id)
              }}
            />
          ))}
        </div>

        <button className="filter-button" type="button">
          <Filter size={18} />
          英雄筛选
        </button>

        <div className="roster-tabs">
          <button type="button" aria-label="战士">
            <Shield size={18} />
          </button>
          <button type="button" aria-label="刺客">
            <Crosshair size={18} />
          </button>
          <button type="button" aria-label="法师">
            <Zap size={18} />
          </button>
          <button type="button" aria-label="攻略">
            <BookOpen size={18} />
          </button>
        </div>
      </section>

      <section className="hero-stage-panel" aria-label="英雄模型">
        <div className="hero-title">
          <Swords size={42} strokeWidth={1.4} />
          <div>
            <h2>{selectedChampion.name}</h2>
            <p>{selectedChampion.title}</p>
            <blockquote>{selectedChampion.quote}</blockquote>
          </div>
        </div>

        <div className="stage-frame">
          <button
            className="nav-arrow left"
            type="button"
            aria-label="上一个英雄"
            onClick={() => navigateChampion('previous')}
          >
            <ChevronLeft size={31} />
          </button>
          <div key={`${selectedChampion.id}-${transitionCount}`} className={`stage-transition ${slideDirection ?? ''}`}>
            <ChampionStage modelUrl={selectedChampion.modelUrl} />
          </div>
          <button
            className="nav-arrow right"
            type="button"
            aria-label="下一个英雄"
            onClick={() => navigateChampion('next')}
          >
            <ChevronRight size={31} />
          </button>
        </div>

      </section>

      <aside className="info-panel" aria-label="英雄信息">
        <div className="profile-header">
          <img src={selectedChampion.avatar} alt="" />
          <div>
            <h2>{selectedChampion.name}</h2>
            <p>{selectedChampion.title}</p>
            <span>
              <Swords size={16} />
              {selectedChampion.role}
            </span>
          </div>
        </div>

        <div className="panel-rule" />
        <h3>属性</h3>
        <div className="stat-stack">
          {statLabels.map((stat) => (
            <StatRow
              key={stat.key}
              label={stat.label}
              value={selectedChampion.stats[stat.key]}
              icon={stat.icon}
            />
          ))}
        </div>

        <div className="panel-rule" />
        <h3>技能</h3>
        <div className="skill-stack">
          {selectedChampion.skills.map((skill) => (
            <SkillRow key={skill.key} skill={skill} />
          ))}
        </div>

        <div className="lore-strip">
          <Wind size={34} />
          <p>{selectedChampion.lore}</p>
        </div>
      </aside>
    </main>
  )
}

function ModelLabPage({
  modelUrl,
  onModelReady,
  onBack,
}: {
  modelUrl: string
  onModelReady: (url: string) => void
  onBack: () => void
}) {
  const selectedLocalModel = localModels.find((model) => model.url === modelUrl)
  const modelLabel = selectedLocalModel ? selectedLocalModel.name : 'Tripo 生成结果'

  return (
    <main className="model-lab-shell">
      <section className="model-lab-stage" aria-label="GLB 模型预览">
        <div className="model-lab-nav">
          <button type="button" onClick={onBack}>
            <ArrowLeft size={19} />
            英雄列表
          </button>
          <div>
            <h1>GLB 模型工作台</h1>
            <p>生成、轮询并预览 Tripo GLB 模型</p>
          </div>
        </div>

        <div className="model-preview-frame stage-frame">
          <ChampionStage modelUrl={modelUrl} />
        </div>

        <div className="model-output-strip">
          <span>当前模型</span>
          <strong>{modelLabel}</strong>
          <code>{modelUrl}</code>
        </div>

        <div className="model-library" aria-label="本地 GLB 模型库">
          <div>
            <span>本地模型库</span>
            <strong>{localModels.length} 个 GLB</strong>
          </div>
          <div className="model-library-list">
            {localModels.map((model) => (
              <button
                key={model.id}
                className={model.url === modelUrl ? 'active' : ''}
                type="button"
                onClick={() => onModelReady(model.url)}
              >
                <span>{model.name}</span>
                <small>{model.fileName}</small>
              </button>
            ))}
          </div>
        </div>
      </section>

      <aside className="model-lab-config" aria-label="GLB 生成配置">
        <GeneratorPanel onModelReady={onModelReady} />
      </aside>
    </main>
  )
}

function ChampionsApp() {
  const [route, setRoute] = useState<AppRoute>(getRouteFromLocation)
  const [modelUrl, setModelUrl] = useState(defaultModelUrl)

  useEffect(() => {
    const handlePopState = () => setRoute(getRouteFromLocation())
    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [])

  const navigate = (nextRoute: AppRoute) => {
    const nextPath = nextRoute === 'model' ? '/model' : '/'
    if (window.location.pathname !== nextPath) {
      window.history.pushState(null, '', nextPath)
    }
    setRoute(nextRoute)
    window.scrollTo({ top: 0, left: 0 })
  }

  if (route === 'model') {
    return <ModelLabPage modelUrl={modelUrl} onModelReady={setModelUrl} onBack={() => navigate('champions')} />
  }

  return <ChampionSelectPage />
}

localModels.forEach((model) => useGLTF.preload(model.url))
useGLTF.preload(pedestalModelUrl)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ChampionsApp />
  </StrictMode>,
)
