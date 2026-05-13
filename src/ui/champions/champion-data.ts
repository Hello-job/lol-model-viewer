export type StatKey = 'damage' | 'mobility' | 'survivability' | 'utility' | 'difficulty'

export type Skill = {
  key: string
  name: string
  description: string
}

export type LocalModel = {
  id: string
  name: string
  fileName: string
  url: string
}

export type Champion = {
  id: string
  name: string
  title: string
  role: string
  portrait: string
  avatar: string
  quote: string
  lore: string
  modelUrl?: string
  locked?: boolean
  stats: Record<StatKey, number>
  skills: Skill[]
}

export const localModels: LocalModel[] = [
  { id: 'yasuo', name: '亚索', fileName: 'yasuo.glb', url: '/champions/models/yasuo.glb' },
  { id: 'lux', name: '拉克丝', fileName: 'lks.glb', url: '/champions/models/lks.glb' },
  { id: 'jinx', name: '金克丝', fileName: 'jks.glb', url: '/champions/models/jks.glb' },
]

export const defaultChampionId = 'yasuo'
export const defaultModelUrl = localModels[0].url
export const pedestalModelUrl = '/champions/models/dizuo.glb'

const yasuoSkills: Skill[] = [
  { key: '被动', name: '浪客之道', description: '移动积攒剑意，暴击伤害降低但出手更快。' },
  { key: 'Q', name: '斩钢闪', description: '向前出剑，命中后叠加旋风。' },
  { key: 'W', name: '风之障壁', description: '制造一道气流之墙，阻挡敌方飞行物。' },
  { key: 'E', name: '踏前斩', description: '向目标突进，连续穿梭战场。' },
  { key: 'R', name: '狂风绝息斩', description: '闪烁至被击飞的敌方英雄身旁，完成终结。' },
]

const jinxSkills: Skill[] = [
  { key: '被动', name: '罪恶快感', description: '参与击败后获得爆发移速和攻速，持续追击目标。' },
  { key: 'Q', name: '枪炮交响', description: '切换鱼骨头与轻机枪，在射程和攻速间取舍。' },
  { key: 'W', name: '震荡电磁波', description: '发射远程电磁束，命中后造成伤害并减速。' },
  { key: 'E', name: '嚼火者手雷', description: '布置一排陷阱，禁锢踩中的敌人。' },
  { key: 'R', name: '超究极死神飞弹', description: '发射全图飞弹，距离越远威力越强。' },
]

const luxSkills: Skill[] = [
  { key: '被动', name: '光芒四射', description: '技能标记敌人，下一次攻击引爆额外魔法伤害。' },
  { key: 'Q', name: '光之束缚', description: '发射光球，束缚路径上的敌方单位。' },
  { key: 'W', name: '曲光屏障', description: '掷出法杖，为来回路径上的友军套上护盾。' },
  { key: 'E', name: '透光奇点', description: '制造可引爆的光区，造成范围伤害和减速。' },
  { key: 'R', name: '终极闪光', description: '短暂蓄力后释放远距离光束，贯穿战场。' },
]

const ahriSkills: Skill[] = [
  { key: '被动', name: '摄魂夺魄', description: '命中和击败敌人时积攒精魄，回复自身生命。' },
  { key: 'Q', name: '欺诈宝珠', description: '掷出并收回宝珠，往返造成不同类型伤害。' },
  { key: 'W', name: '妖异狐火', description: '释放狐火自动追踪附近敌人。' },
  { key: 'E', name: '魅惑妖术', description: '魅惑首个命中的敌人，使其走向阿狸。' },
  { key: 'R', name: '灵魄突袭', description: '向目标方向突进，可连续施放并收割战局。' },
]

const zarekSkills: Skill[] = [
  { key: '被动', name: '虚空裂隙', description: '技能命中后撕开裂隙，短暂削弱目标护甲。' },
  { key: 'Q', name: '断界刃', description: '向前挥出虚空刀锋，命中后获得护盾。' },
  { key: 'W', name: '坍缩领域', description: '制造减速区域，延迟后造成范围伤害。' },
  { key: 'E', name: '相位跃迁', description: '穿过短距离空间，强化下一次攻击。' },
  { key: 'R', name: '终末回廊', description: '锁定敌人展开决斗领域，短时间内限制逃脱。' },
]

export const champions: Champion[] = [
  {
    id: 'yasuo',
    name: '亚索',
    title: '疾风剑豪',
    role: '战士 / 刺客',
    portrait: '/champions/yasuo-thumb.png',
    avatar: '/champions/yasuo-avatar.png',
    quote: '死亡如风，常伴吾身。',
    lore: '疾风之力，无人可挡。掌控风向，主宰战场。',
    modelUrl: '/champions/models/yasuo.glb',
    stats: { damage: 85, mobility: 95, survivability: 60, utility: 50, difficulty: 80 },
    skills: yasuoSkills,
  },
  {
    id: 'jinx',
    name: '金克丝',
    title: '暴走萝莉',
    role: '射手',
    portrait: '/champions/jinx-thumb.png',
    avatar: '/champions/jinx-thumb.png',
    quote: '规则就是用来被炸开的。',
    lore: '远程火力覆盖战场，越打越快，越追越凶。',
    modelUrl: '/champions/models/jks.glb',
    stats: { damage: 92, mobility: 52, survivability: 36, utility: 58, difficulty: 62 },
    skills: jinxSkills,
  },
  {
    id: 'lux',
    name: '拉克丝',
    title: '光辉女郎',
    role: '法师 / 辅助',
    portrait: '/champions/lux-thumb.png',
    avatar: '/champions/lux-thumb.png',
    quote: '只要有光，就有希望。',
    lore: '用束缚、护盾与远距离光束掌控节奏。',
    modelUrl: '/champions/models/lks.glb',
    stats: { damage: 74, mobility: 42, survivability: 48, utility: 90, difficulty: 44 },
    skills: luxSkills,
  },
  {
    id: 'ahri',
    name: '阿狸',
    title: '九尾妖狐',
    role: '法师 / 刺客',
    portrait: '/champions/ahri-thumb.png',
    avatar: '/champions/ahri-thumb.png',
    quote: '别把我的温柔当成弱点。',
    lore: '灵巧法师，以魅惑和位移寻找刺杀窗口。',
    locked: true,
    stats: { damage: 78, mobility: 88, survivability: 42, utility: 72, difficulty: 55 },
    skills: ahriSkills,
  },
  {
    id: 'zarek',
    name: '泽瑞克',
    title: '虚空行者',
    role: '虚空 / 决斗者',
    portrait: '/champions/zarek-thumb.png',
    avatar: '/champions/zarek-thumb.png',
    quote: '虚空会记住每一道伤口。',
    lore: '近身决斗型战士，依靠空间裂隙压迫对手。',
    locked: true,
    stats: { damage: 90, mobility: 70, survivability: 68, utility: 38, difficulty: 85 },
    skills: zarekSkills,
  },
]

export function getChampionViewModel(championId: string): Champion & { modelUrl: string } {
  const champion = champions.find((item) => item.id === championId && item.modelUrl) ?? champions[0]
  return {
    ...champion,
    modelUrl: champion.modelUrl ?? defaultModelUrl,
  }
}

export function getSelectableChampions() {
  return champions.filter((champion) => !champion.locked && champion.modelUrl)
}

export function getAdjacentChampionId(championId: string, direction: 'previous' | 'next') {
  const selectableChampions = getSelectableChampions()
  const currentIndex = selectableChampions.findIndex((champion) => champion.id === championId)
  const safeIndex = currentIndex >= 0 ? currentIndex : 0
  const offset = direction === 'next' ? 1 : -1
  const nextIndex = (safeIndex + offset + selectableChampions.length) % selectableChampions.length
  return selectableChampions[nextIndex]?.id ?? defaultChampionId
}
