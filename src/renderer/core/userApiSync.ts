import { httpFetch } from '@renderer/utils/request'
import { getUserApiList, importUserApi, removeUserApi } from '@renderer/utils/ipc'
import { userApi } from '@renderer/store'
import { appSetting, updateSetting } from '@renderer/store/setting'
import { setUserApi } from '@renderer/core/apiSource'
import apiSourceInfo from '@renderer/utils/musicSdk/api-source-info'

export const DEFAULT_USER_API_SYNC_URL = 'https://gitee.com/lx567567/lx-music-sources/raw/master/sources.json'
const STORAGE_KEY = 'lx_user_api_sync_config_v2'
const MAX_USER_API_COUNT = 20
const MAX_SCRIPT_SIZE = 9_000_000

export interface SyncedMeta {
  remoteUrl: string
  syncedFrom: string
  name: string
  hash: string
}

export interface UserApiSyncConfig {
  url: string
  autoSync: boolean
  removeMissing: boolean
  lastSyncTime: number
  syncedMap: Record<string, SyncedMeta>
}

export interface UserApiSyncResult {
  added: number
  updated: number
  unchanged: number
  removed: number
  failed: number
  errors: string[]
}

interface RemoteSourceEntry {
  url: string
  script?: string
  name?: string
}

const simpleHash = (str: string): string => {
  let h1 = 0xdeadbeef ^ str.length
  let h2 = 0x41c6ce57 ^ str.length
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i)
    h1 = Math.imul(h1 ^ ch, 2654435761)
    h2 = Math.imul(h2 ^ ch, 1597334677)
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909)
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909)
  return `${str.length}:${(h2 >>> 0).toString(16)}:${(h1 >>> 0).toString(16)}`
}

const resolveUrl = (baseUrl: string, target: string): string => {
  const trimmed = target.trim()
  if (/^https?:\/\//i.test(trimmed)) return trimmed
  try {
    return new URL(trimmed, baseUrl).toString()
  } catch {
    return ''
  }
}

const parseManifest = (raw: unknown, manifestUrl: string): RemoteSourceEntry[] => {
  const entries: RemoteSourceEntry[] = []
  const pushItem = (item: unknown) => {
    if (typeof item === 'string') {
      const resolved = resolveUrl(manifestUrl, item)
      if (resolved) entries.push({ url: resolved })
      return
    }
    if (!item || typeof item !== 'object') return
    const obj = item as Record<string, unknown>
    if (obj.enabled === false) return
    const name = typeof obj.name === 'string' ? obj.name.trim() : undefined
    if (typeof obj.script === 'string' && obj.script.trim()) {
      const rawUrl = typeof obj.url === 'string' && obj.url.trim()
        ? resolveUrl(manifestUrl, obj.url)
        : `inline://${manifestUrl}#${encodeURIComponent(name || String(entries.length))}`
      entries.push({ url: rawUrl, script: obj.script, name })
      return
    }
    if (typeof obj.url === 'string' && obj.url.trim()) {
      const resolved = resolveUrl(manifestUrl, obj.url)
      if (resolved) entries.push({ url: resolved, name })
    }
  }

  if (Array.isArray(raw)) {
    raw.forEach(pushItem)
    return entries
  }
  if (raw && typeof raw === 'object') {
    const obj = raw as Record<string, unknown>
    const list = Array.isArray(obj.sources)
      ? obj.sources
      : Array.isArray(obj.urls)
        ? obj.urls
        : Array.isArray(obj.list)
          ? obj.list
          : null
    if (list) {
      list.forEach(pushItem)
      return entries
    }
  }
  if (typeof raw === 'string') {
    const trimmed = raw.trim()
    if (!trimmed) return []
    try {
      return parseManifest(JSON.parse(trimmed), manifestUrl)
    } catch {}
    for (const line of trimmed.split(/\r?\n/)) {
      const s = line.trim()
      if (!s || s.startsWith('#') || s.startsWith('//')) continue
      const resolved = resolveUrl(manifestUrl, s)
      if (resolved) entries.push({ url: resolved })
    }
  }
  return entries
}

const parseScriptName = (script: string, fallback?: string): string => {
  const header = /^\/\*[\S|\s]+?\*\//.exec(script)
  if (!header) return ''
  const nameMatch = header[0].match(/^\s?\*\s?@name\s(.+)$/m)
  const name = nameMatch ? nameMatch[1].trim() : (fallback?.trim() || '')
  return name.length > 24 ? `${name.substring(0, 24)}...` : name
}

export const getUserApiSyncConfig = (): UserApiSyncConfig => {
  const defaults: UserApiSyncConfig = {
    url: DEFAULT_USER_API_SYNC_URL,
    autoSync: true,
    removeMissing: true,
    lastSyncTime: 0,
    syncedMap: {},
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return defaults
    const parsed = JSON.parse(raw) as Partial<UserApiSyncConfig>
    return {
      ...defaults,
      ...parsed,
      url: typeof parsed.url === 'string' && parsed.url.trim() ? parsed.url.trim() : DEFAULT_USER_API_SYNC_URL,
      syncedMap: parsed.syncedMap && typeof parsed.syncedMap === 'object' ? parsed.syncedMap : {},
    }
  } catch {
    return defaults
  }
}

export const saveUserApiSyncConfig = (config: UserApiSyncConfig) => {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(config))
}

let isSyncing = false

const SYNC_TIMEOUT_MS = 180000

const fetchRemote = async(url: string, options: Record<string, any> = {}, timeoutMs = SYNC_TIMEOUT_MS) => {
  const req = (httpFetch as unknown as (u: string, o?: any) => {
    promise: Promise<{ statusCode: number, body: unknown }>
    cancelHttp?: () => void
  })(url, { format: 'text', timeout: timeoutMs, read_timeout: timeoutMs, open_timeout: 30000, ...options })
  let timer: number | undefined
  const timeoutPromise = new Promise<never>((_, reject) => {
    timer = window.setTimeout(() => {
      try { req.cancelHttp?.() } catch {}
      reject(new Error('request timeout'))
    }, timeoutMs)
  })
  return Promise.race([req.promise, timeoutPromise]).finally(() => {
    if (timer != null) window.clearTimeout(timer)
  })
}

export const syncUserApisFromUrl = async(
  url?: string,
  options?: { removeMissing?: boolean, autoSync?: boolean },
): Promise<UserApiSyncResult> => {
  const config = getUserApiSyncConfig()
  const cleanUrl = (url ?? config.url).trim()
  if (!/^https?:\/\//i.test(cleanUrl)) {
    throw new Error('请输入有效的 HTTP/HTTPS 链接')
  }
  if (isSyncing) {
    throw new Error('正在同步中，请稍候')
  }

  isSyncing = true
  try {
    const removeMissing = options?.removeMissing ?? config.removeMissing
    const autoSync = options?.autoSync ?? config.autoSync

    const manifestResp = await fetchRemote(cleanUrl, {
      follow_max: 5,
      headers: { 'Cache-Control': 'no-cache' },
    })
    if (manifestResp.statusCode && manifestResp.statusCode >= 400) {
      throw new Error(`HTTP ${manifestResp.statusCode}`)
    }

    const entries = parseManifest(manifestResp.body, cleanUrl)
    if (!entries.length) {
      throw new Error('未在远程文件中解析到可用的音源链接或脚本')
    }

    const currentList = await getUserApiList()
    userApi.list = currentList

    const syncedMap: Record<string, SyncedMeta> = { ...config.syncedMap }
    const validIds = new Set(currentList.map(a => a.id))
    for (const id of Object.keys(syncedMap)) {
      if (!validIds.has(id)) delete syncedMap[id]
    }

    const result: UserApiSyncResult = {
      added: 0,
      updated: 0,
      unchanged: 0,
      removed: 0,
      failed: 0,
      errors: [],
    }

    const expectedUrls = new Set(entries.map(e => e.url))
    const expectedNames = new Set(entries.map(e => e.name).filter((n): n is string => Boolean(n)))

    const downloaded: Array<{ entry: RemoteSourceEntry, script: string, parsedName: string, hash: string }> = []

    await Promise.all(entries.map(async(entry) => {
      const label = entry.name || entry.url
      try {
        let script: string
        if (entry.script != null) {
          script = entry.script
        } else {
          const scriptResp = await fetchRemote(entry.url, {
            follow_max: 5,
            headers: { 'Cache-Control': 'no-cache' },
          }, SYNC_TIMEOUT_MS)
          if (scriptResp.statusCode && scriptResp.statusCode >= 400) {
            throw new Error(`HTTP ${scriptResp.statusCode}`)
          }
          if (typeof scriptResp.body !== 'string') {
            throw new Error('返回内容不是有效的 JS 脚本')
          }
          script = scriptResp.body
        }
        if (script.length > MAX_SCRIPT_SIZE) {
          throw new Error('Too large script')
        }
        if (!/^\/\*[\S|\s]+?\*\//.test(script)) {
          throw new Error('无效的自定义源文件')
        }
        const parsedName = parseScriptName(script, entry.name)
        if (parsedName) expectedNames.add(parsedName)
        downloaded.push({ entry, script, parsedName, hash: simpleHash(script) })
      } catch (err: any) {
        result.failed++
        result.errors.push(`${label}: ${err?.message ?? String(err)}`)
      }
    }))

    // If all downloads failed, leave local sources untouched
    if (!downloaded.length) {
      throw new Error(result.errors.join('\n') || '未能拉取到任何可用音源脚本')
    }

    const activeId = appSetting['common.apiSource']
    let newActiveId = ''
    const seenIds = new Set<string>()

    // Strict mirror mode: remove any local source not listed in remote manifest FIRST
    if (removeMissing) {
      const removeIds = userApi.list
        .filter(api => {
          const meta = syncedMap[api.id]
          const matchUrl = Boolean(meta && expectedUrls.has(meta.remoteUrl))
          const matchName = expectedNames.has(api.name)
          return !matchUrl && !matchName
        })
        .map(api => api.id)
      if (removeIds.length) {
        const nextList = await removeUserApi([...removeIds])
        userApi.list = nextList
        for (const id of removeIds) delete syncedMap[id]
        result.removed = removeIds.length
      }
    }

    for (const { entry, script, parsedName, hash } of downloaded) {
      const label = entry.name || entry.url
      try {
        const existingByUrl = Object.entries(syncedMap).find(([, meta]) => meta.remoteUrl === entry.url)?.[0]
        const existing = existingByUrl
          ? userApi.list.find(a => a.id === existingByUrl)
          : (parsedName ? userApi.list.find(a => a.name === parsedName) : undefined)

        if (existing) {
          const oldMeta = syncedMap[existing.id]
          if (oldMeta && oldMeta.hash === hash && oldMeta.remoteUrl === entry.url && oldMeta.syncedFrom === cleanUrl) {
            seenIds.add(existing.id)
            result.unchanged++
            continue
          }

          const wasActive = existing.id === activeId || existing.id === newActiveId
          const { apiInfo, apiList } = await importUserApi(script)
          userApi.list = apiList
          const nextList = await removeUserApi([existing.id])
          userApi.list = nextList
          delete syncedMap[existing.id]
          syncedMap[apiInfo.id] = { remoteUrl: entry.url, syncedFrom: cleanUrl, name: apiInfo.name, hash }
          seenIds.add(apiInfo.id)
          if (wasActive) newActiveId = apiInfo.id
          result.updated++
        } else {
          if (userApi.list.length >= MAX_USER_API_COUNT) {
            throw new Error('已达到自定义源数量上限（20）')
          }
          const { apiInfo, apiList } = await importUserApi(script)
          userApi.list = apiList
          syncedMap[apiInfo.id] = { remoteUrl: entry.url, syncedFrom: cleanUrl, name: apiInfo.name, hash }
          seenIds.add(apiInfo.id)
          result.added++
        }
      } catch (err: any) {
        result.failed++
        result.errors.push(`${label}: ${err?.message ?? String(err)}`)
      }
    }

    // If active source was removed (or replaced), switch cleanly to the replacement or first remote source
    const activeStillExists = userApi.list.some(api => api.id === activeId)
    if (newActiveId) {
      updateSetting({ 'common.apiSource': newActiveId })
      void setUserApi(newActiveId)
    } else if (/^user_api/.test(activeId) && !activeStillExists) {
      const preferred = userApi.list.find(api => seenIds.has(api.id))?.id ??
        userApi.list[0]?.id ??
        apiSourceInfo.find(api => !api.disabled)?.id ??
        ''
      if (preferred) {
        updateSetting({ 'common.apiSource': preferred })
        void setUserApi(preferred)
      }
    }

    saveUserApiSyncConfig({
      url: cleanUrl,
      autoSync,
      removeMissing,
      lastSyncTime: Date.now(),
      syncedMap,
    })

    console.info('[userApiSync] done:', result)
    return result
  } finally {
    isSyncing = false
  }
}
