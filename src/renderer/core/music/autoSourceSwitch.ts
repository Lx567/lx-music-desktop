import { userApi } from '@renderer/store'
import { appSetting } from '@renderer/store/setting'
import { setUserApi } from '@renderer/core/apiSource'
import { playMusicInfo } from '@renderer/store/player/state'
import { playNext, setMusicUrl } from '@renderer/core/player'
import { setAllStatus } from '@renderer/store/player/action'

let currentTrackMusicId = ''
const triedUserApis = new Set<string>()
let isSwitching = false

export const resetSourceTracking = (musicId?: string) => {
  if (musicId && currentTrackMusicId !== musicId) {
    currentTrackMusicId = musicId
    triedUserApis.clear()
    if (appSetting['common.apiSource']) {
      triedUserApis.add(appSetting['common.apiSource'])
    }
  }
}

export const autoSwitchSourceOrNext = async(musicInfo: LX.Music.MusicInfo | LX.Download.ListItem): Promise<boolean> => {
  if (isSwitching) return false
  isSwitching = true

  try {
    const mId = musicInfo.id
    if (currentTrackMusicId !== mId) {
      resetSourceTracking(mId)
    }

    // Check available user APIs
    const apiList = userApi.list || []
    if (apiList.length > 1) {
      const nextApi = apiList.find(api => !triedUserApis.has(api.id))
      if (nextApi) {
        triedUserApis.add(nextApi.id)
        console.log(`[AutoSource] Silently switching userApi to: ${nextApi.name || nextApi.id}`)
        await setUserApi(nextApi.id)
        isSwitching = false
        setMusicUrl(musicInfo, true)
        return true
      }
    }

    // If all user APIs have been tried (or none available), switch to next song directly and silently
    console.log('[AutoSource] All sources exhausted for current song, silently skipping to next song')
    setAllStatus('')
    isSwitching = false
    void playNext(true)
    return true
  } catch (err) {
    console.error('[AutoSource] Switch error:', err)
    setAllStatus('')
    isSwitching = false
    void playNext(true)
    return false
  }
}
