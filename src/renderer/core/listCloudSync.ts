import { gunzipSync } from 'zlib'
import { filterMusicList, fixNewMusicInfoQuality, toNewMusicInfo } from '@renderer/utils'
import { getListMusics, overwriteListFull, overwriteListMusics } from '@renderer/store/list/action'
import { defaultList, loveList, userLists } from '@renderer/store/list/state'
import { LIST_IDS } from '@common/constants'
import { toRaw } from '@common/utils/vueTools'

export const DEFAULT_LIST_CLOUD_URL = 'https://gitee.com/lx567567/lx-music-sources/raw/master/lx_list.lxmc'
const STORAGE_KEY = 'lx_list_cloud_sync_v1'
const TIMEOUT_MS = 180000

export interface ListCloudConfig {
  url: string
  autoSync: boolean
  lastHash: string
  lastSyncTime: number
}

export interface ListCloudSyncResult {
  status: 'synced' | 'unchanged'
  listCount: number
  songCount: number
}

export const getListCloudConfig = (): ListCloudConfig => {
  const defaults: ListCloudConfig = {
    url: DEFAULT_LIST_CLOUD_URL,
    autoSync: true,
    lastHash: '',
    lastSyncTime: 0,
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return defaults
    const parsed = JSON.parse(raw) as Partial<ListCloudConfig>
    return {
      ...defaults,
      ...parsed,
      url: typeof parsed.url === 'string' && parsed.url.trim() ? parsed.url.trim() : DEFAULT_LIST_CLOUD_URL,
    }
  } catch {
    return defaults
  }
}

export const saveListCloudConfig = (cfg: ListCloudConfig) => {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(cfg))
}

const hashBytes = (bytes: Uint8Array): string => {
  let h1 = 0xdeadbeef ^ bytes.length
  let h2 = 0x41c6ce57 ^ bytes.length
  for (let i = 0; i < bytes.length; i++) {
    const b = bytes[i]
    h1 = Math.imul(h1 ^ b, 2654435761)
    h2 = Math.imul(h2 ^ b, 1597334677)
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909)
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909)
  return `${bytes.length}:${(h2 >>> 0).toString(16)}:${(h1 >>> 0).toString(16)}`
}

const getAllLocalLists = async() => {
  const lists: any[] = []
  lists.push(await getListMusics(defaultList.id).then(musics => ({ ...defaultList, list: toRaw(musics) })))
  lists.push(await getListMusics(loveList.id).then(musics => ({ ...loveList, list: toRaw(musics) })))
  for await (const list of userLists) {
    lists.push(await getListMusics(list.id).then(musics => ({ ...toRaw(list), list: toRaw(musics) })))
  }
  return lists
}

const applyLists = async(lists: any[], isOld: boolean) => {
  const allLists = await getAllLocalLists()
  for (const list of lists) {
    try {
      const normalized = isOld
        ? filterMusicList((list.list || []).map((m: any) => toNewMusicInfo(m)))
        : filterMusicList(list.list || []).map((m: any) => fixNewMusicInfoQuality(m))
      const targetList = allLists.find(l => l.id == list.id)
      if (targetList) {
        targetList.list = normalized
      } else {
        allLists.push({
          name: list.name,
          id: list.id,
          list: normalized,
          source: list.source,
          sourceListId: list.sourceListId,
          locationUpdateTime: list.locationUpdateTime ?? null,
        })
      }
    } catch (err) {
      console.warn('[listCloudSync] skip list error:', err)
    }
  }
  // Remove any custom user lists no longer present in remote snapshot? Keep strictly matching remote userLists!
  const remoteIds = new Set(lists.map(l => String(l.id)))
  const def = allLists.shift().list
  const love = allLists.shift().list
  const filteredUserLists = allLists.filter(l => remoteIds.has(String(l.id)))
  await overwriteListFull({ defaultList: def, loveList: love, userList: filteredUserLists })
  return {
    listCount: lists.length,
    songCount: lists.reduce((sum, l) => sum + (l.list?.length ?? 0), 0),
  }
}

let isSyncing = false

export const syncPlayListFromCloud = async(force = false): Promise<ListCloudSyncResult> => {
  const cfg = getListCloudConfig()
  if (!cfg.url) throw new Error('未配置云端歌单地址')
  if (isSyncing) throw new Error('歌单正在同步中，请稍候')
  isSyncing = true

  const ctrl = new AbortController()
  const timer = window.setTimeout(() => { ctrl.abort() }, TIMEOUT_MS)
  try {
    const resp = await window.fetch(cfg.url, {
      method: 'GET',
      cache: 'no-store',
      headers: { 'Cache-Control': 'no-cache' },
      signal: ctrl.signal,
    })
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`)
    const buf = Buffer.from(await resp.arrayBuffer())
    const hash = hashBytes(buf)
    if (!force && cfg.lastHash && cfg.lastHash === hash) {
      return { status: 'unchanged', listCount: 0, songCount: 0 }
    }

    let text: string
    if (buf.length >= 2 && buf[0] === 0x1f && buf[1] === 0x8b) {
      text = gunzipSync(buf).toString('utf8')
    } else {
      text = buf.toString('utf8')
    }
    const parsed = JSON.parse(text)

    let stats = { listCount: 0, songCount: 0 }
    switch (parsed.type) {
      case 'playList_v2':
        stats = await applyLists(parsed.data || [], false)
        break
      case 'playList':
        stats = await applyLists(parsed.data || [], true)
        break
      case 'allData_v2':
        stats = await applyLists(parsed.playList || [], false)
        break
      case 'allData':
        if (parsed.defaultList) {
          const musics = filterMusicList((parsed.defaultList.list || []).map((m: any) => toNewMusicInfo(m)))
          await overwriteListMusics({ listId: LIST_IDS.DEFAULT, musicInfos: musics })
          stats = { listCount: 1, songCount: musics.length }
        } else {
          stats = await applyLists(parsed.playList || [], true)
        }
        break
      default:
        throw new Error(`不支持的备份格式：${String(parsed.type)}`)
    }

    saveListCloudConfig({
      ...cfg,
      lastHash: hash,
      lastSyncTime: Date.now(),
    })
    console.info('[listCloudSync] synced:', stats)
    return { status: 'synced', ...stats }
  } finally {
    window.clearTimeout(timer)
    isSyncing = false
  }
}
