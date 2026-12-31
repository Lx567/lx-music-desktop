<template>
  <material-popup-btn ref="btn_ref" :class="$style.btnContent" @show="handleShow" @hide="handleHide">
    <button :class="[$style.btn, { [$style.active]: isOpen }]" aria-label="当前播放列表">
      <svg version="1.1" xmlns="http://www.w3.org/2000/svg" xlink="http://www.w3.org/1999/xlink" width="100%" viewBox="0 0 24 24" space="preserve">
        <use xlink:href="#icon-playlist" />
      </svg>
    </button>
    <template #content>
      <div :class="$style.panel">
        <div :class="$style.header">
          <div :class="$style.tabs">
            <div
              :class="[$style.tabItem, { [$style.activeTab]: currentTab == 'list' }]"
              @click="currentTab = 'list'"
            >
              <span>当前播放</span>
              <span :class="$style.badge">{{ musics.length }}</span>
            </div>
            <div
              v-if="tempPlayList.length"
              :class="[$style.tabItem, { [$style.activeTab]: currentTab == 'temp' }]"
              @click="currentTab = 'temp'"
            >
              <span>稍后播放</span>
              <span :class="$style.badge">{{ tempPlayList.length }}</span>
            </div>
          </div>

          <div :class="$style.headerRight">
            <span v-if="currentTab == 'list'" :class="$style.listTag" :title="currentListName">{{ currentListName }}</span>
            <button v-if="currentTab == 'temp'" :class="$style.clearBtn" title="清空稍后播放" @click="handleClearTemp">
              清空
            </button>
            <button v-if="currentTab == 'list'" :class="$style.actionBtn" title="定位到当前播放" @click="scrollToActive('smooth')">
              <svg version="1.1" xmlns="http://www.w3.org/2000/svg" xlink="http://www.w3.org/1999/xlink" height="15px" viewBox="0 0 24 24" space="preserve">
                <use xlink:href="#icon-testPlay" />
              </svg>
            </button>
          </div>
        </div>

        <template v-if="isOpen">
          <div v-if="currentTab == 'list'" ref="listRef" :class="['scroll', $style.listContent]">
            <div v-if="musics.length" :class="$style.songList">
              <div
                v-for="(item, index) in musics"
                :key="item.id || index"
                :class="[$style.item, { [$style.active]: item.id === activeMusicId, 'queue-active-item': item.id === activeMusicId }]"
                @click="handlePlay(index)"
              >
                <div :class="$style.itemIdx">
                  <svg v-if="item.id === activeMusicId" :class="$style.playingIcon" version="1.1" xmlns="http://www.w3.org/2000/svg" xlink="http://www.w3.org/1999/xlink" viewBox="0 0 24 24">
                    <use :xlink:href="isPlay ? '#icon-sound' : '#icon-pause'" />
                  </svg>
                  <span v-else>{{ index + 1 }}</span>
                </div>
                <div :class="$style.itemMain">
                  <div :class="$style.songName" :title="item.name">{{ item.name }}</div>
                  <div :class="$style.singer" :title="item.singer">{{ item.singer }}</div>
                </div>
                <div :class="$style.itemInterval">{{ item.interval ?? '' }}</div>
              </div>
            </div>
            <div v-else :class="$style.empty">
              <svg version="1.1" xmlns="http://www.w3.org/2000/svg" xlink="http://www.w3.org/1999/xlink" height="40px" viewBox="0 0 24 24" space="preserve">
                <use xlink:href="#icon-playlist" />
              </svg>
              <p>播放列表暂无歌曲</p>
            </div>
          </div>

          <div v-else ref="tempListRef" :class="['scroll', $style.listContent]">
            <div v-if="tempPlayList.length" :class="$style.songList">
              <div
                v-for="(item, index) in tempPlayList"
                :key="item.musicInfo.id || index"
                :class="[$style.item, { [$style.active]: item.musicInfo.id === activeMusicId, 'queue-active-item': item.musicInfo.id === activeMusicId }]"
                @click="handlePlayTemp(index)"
              >
                <div :class="$style.itemIdx">
                  <svg v-if="item.musicInfo.id === activeMusicId" :class="$style.playingIcon" version="1.1" xmlns="http://www.w3.org/2000/svg" xlink="http://www.w3.org/1999/xlink" viewBox="0 0 24 24">
                    <use :xlink:href="isPlay ? '#icon-sound' : '#icon-pause'" />
                  </svg>
                  <span v-else>{{ index + 1 }}</span>
                </div>
                <div :class="$style.itemMain">
                  <div :class="$style.songName" :title="item.musicInfo.name">{{ item.musicInfo.name }}</div>
                  <div :class="$style.singer" :title="item.musicInfo.singer">{{ item.musicInfo.singer }}</div>
                </div>
                <button :class="$style.delBtn" title="移除" @click.stop="handleRemoveTemp(index)">
                  <svg version="1.1" xmlns="http://www.w3.org/2000/svg" xlink="http://www.w3.org/1999/xlink" height="14px" viewBox="0 0 24 24" space="preserve">
                    <use xlink:href="#icon-close" />
                  </svg>
                </button>
              </div>
            </div>
            <div v-else :class="$style.empty">
              <p>稍后播放列表为空</p>
            </div>
          </div>
        </template>
      </div>
    </template>
  </material-popup-btn>
</template>

<script setup>
import { ref, computed, nextTick, watch, onBeforeUnmount } from '@common/utils/vueTools'
import { playMusicInfo, playInfo, isPlay, tempPlayList } from '@renderer/store/player/state'
import { getList, removeTempPlayList, clearTempPlayeList } from '@renderer/store/player/action'
import { userLists, defaultList, loveList } from '@renderer/store/list/state'
import { playList, playNext } from '@renderer/core/player'
import { LIST_IDS } from '@common/constants'

const btn_ref = ref(null)
const isOpen = ref(false)
const currentTab = ref('list')
const listRef = ref(null)
const tempListRef = ref(null)

const currentListId = computed(() => {
  return playInfo.playerListId ?? playMusicInfo.listId ?? defaultList.id
})

const currentListName = computed(() => {
  const id = currentListId.value
  if (!id || id === defaultList.id) return '播放列表'
  if (id === loveList.id) return '我的收藏'
  if (id === LIST_IDS.DOWNLOAD) return '下载列表'
  const found = userLists.find(l => l.id === id)
  if (found) return found.name
  return '播放列表'
})

const musics = computed(() => {
  return getList(currentListId.value) ?? []
})

const activeMusicId = computed(() => {
  return playMusicInfo.musicInfo?.id ?? ''
})

watch(tempPlayList, (newList) => {
  if (!newList.length && currentTab.value === 'temp') {
    currentTab.value = 'list'
  }
})

const scrollToActive = (behavior = 'auto') => {
  void nextTick(() => {
    const container = currentTab.value === 'list' ? listRef.value : tempListRef.value
    if (!container) return
    const activeEl = container.querySelector('.queue-active-item')
    if (activeEl) {
      activeEl.scrollIntoView({ block: 'center', behavior })
    }
  })
}

const handleKeyDown = (e) => {
  if (e.key === 'Escape') {
    btn_ref.value?.hide()
  }
}

const handleShow = () => {
  isOpen.value = true
  window.addEventListener('keydown', handleKeyDown)
  scrollToActive('auto')
}

const handleHide = () => {
  isOpen.value = false
  window.removeEventListener('keydown', handleKeyDown)
}

onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleKeyDown)
})

const handlePlay = (index) => {
  playList(currentListId.value, index)
}

const handlePlayTemp = (index) => {
  if (index === 0) {
    void playNext()
  } else {
    const item = tempPlayList.splice(index, 1)[0]
    tempPlayList.unshift(item)
    void playNext()
  }
}

const handleRemoveTemp = (index) => {
  removeTempPlayList(index)
}

const handleClearTemp = () => {
  clearTempPlayeList()
}
</script>

<style lang="less" module>
@import '@renderer/assets/styles/layout.less';

.btnContent {
  flex: none;
  height: 100%;
}

.btn {
  position: relative;
  justify-content: center;
  align-items: center;
  transition: color @transition-normal, background-color 0.2s ease, transform 0.2s cubic-bezier(0.22, 1, 0.36, 1);
  cursor: pointer;
  background-color: transparent;
  border: none;
  box-sizing: border-box;
  width: var(--control-btn-size, 24px);
  height: var(--control-btn-size, auto);
  padding: var(--control-btn-padding, 0);
  border-radius: var(--control-btn-radius, 0);
  display: flex;
  flex-flow: column nowrap;

  svg {
    transition: opacity @transition-fast;
    opacity: var(--control-btn-icon-opacity, .6);
    filter: drop-shadow(0 0 1px rgba(0, 0, 0, 0.2));
  }
  &:hover, &.active {
    background-color: var(--control-btn-hover-bg, transparent);
    transform: var(--control-btn-hover-scale, none);
    svg {
      opacity: .95;
    }
  }
  &.active {
    background-color: var(--control-btn-active-bg, var(--control-btn-hover-bg, transparent));
    svg {
      color: var(--color-primary);
      opacity: 1;
    }
  }
  &:active {
    transform: var(--control-btn-active-scale, none);
    svg {
      opacity: 1;
    }
  }
}

.panel {
  width: 390px;
  max-width: calc(100vw - 80px);
  height: min(440px, calc(100vh - 150px));
  display: flex;
  flex-flow: column nowrap;
  overflow: hidden;
  font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", sans-serif;
}

.header {
  height: 44px;
  padding: 0 4px 10px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-bottom: 1px solid rgba(128, 128, 128, 0.16);
  flex: none;
}

.tabs {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 3px;
  border-radius: 10px;
  background-color: rgba(128, 128, 128, 0.14);
}

.tabItem {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 12.5px;
  font-weight: 500;
  cursor: pointer;
  color: var(--color-font-label);
  padding: 4px 10px;
  border-radius: 7px;
  transition: all 0.2s cubic-bezier(0.22, 1, 0.36, 1);

  &:hover {
    color: var(--color-font);
  }

  &.activeTab {
    color: var(--color-font);
    font-weight: 600;
    background-color: var(--color-content-background);
    box-shadow: 0 1px 4px rgba(0, 0, 0, 0.16);
  }
}

.badge {
  font-size: 11px;
  font-variant-numeric: tabular-nums;
  padding: 1px 6px;
  border-radius: 999px;
  background-color: var(--color-primary-alpha-900);
  color: var(--color-primary);
}

.headerRight {
  display: flex;
  align-items: center;
  gap: 6px;
}

.listTag {
  font-size: 12px;
  font-weight: 500;
  color: var(--color-primary);
  background-color: var(--color-primary-alpha-900);
  padding: 3px 10px;
  border-radius: 999px;
  max-width: 120px;
  .mixin-ellipsis-1();
}

.clearBtn {
  background: rgba(128, 128, 128, 0.12);
  border: none;
  cursor: pointer;
  font-size: 12px;
  color: var(--color-font-label);
  padding: 4px 10px;
  border-radius: 999px;
  transition: all @transition-fast;

  &:hover {
    color: var(--color-primary);
    background-color: var(--color-primary-alpha-900);
  }
}

.actionBtn {
  background: rgba(128, 128, 128, 0.12);
  border: none;
  cursor: pointer;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  color: var(--color-font-label);
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all @transition-fast;

  &:hover {
    color: var(--color-font);
    background-color: var(--color-primary-alpha-900);
    transform: scale(1.06);
  }
  svg {
    fill: currentColor;
  }
}

.listContent {
  flex: auto;
  overflow-y: auto;
  min-height: 0;
  padding: 6px 2px 2px;
}

.songList {
  display: flex;
  flex-flow: column nowrap;
  gap: 2px;
}

.item {
  display: flex;
  align-items: center;
  height: 46px;
  padding: 0 10px;
  border-radius: 10px;
  cursor: pointer;
  transition: background-color 0.18s ease, transform 0.18s ease;
  user-select: none;

  &:hover {
    background-color: rgba(128, 128, 128, 0.12);
  }

  &.active {
    background-color: var(--color-primary-alpha-900);

    .songName {
      color: var(--color-primary);
      font-weight: 600;
    }
  }
}

.itemIdx {
  width: 26px;
  font-size: 12px;
  color: var(--color-font-label);
  display: flex;
  align-items: center;
  justify-content: center;
  flex: none;
}

.playingIcon {
  width: 15px;
  height: 15px;
  fill: var(--color-primary);
}

.itemMain {
  flex: auto;
  min-width: 0;
  padding: 0 10px;
  display: flex;
  flex-flow: column nowrap;
  justify-content: center;
  gap: 2px;
}

.songName {
  font-size: 13px;
  color: var(--color-font);
  .mixin-ellipsis-1();
}

.singer {
  font-size: 11px;
  color: var(--color-font-label);
  .mixin-ellipsis-1();
}

.itemInterval {
  font-size: 12px;
  color: var(--color-font-label);
  flex: none;
  padding-left: 6px;
}

.delBtn {
  background: transparent;
  border: none;
  cursor: pointer;
  padding: 4px;
  border-radius: 4px;
  color: var(--color-font-label);
  display: flex;
  align-items: center;
  justify-content: center;
  opacity: 0.6;
  transition: all @transition-fast;

  &:hover {
    opacity: 1;
    color: var(--color-primary);
  }
  svg {
    fill: currentColor;
  }
}

.empty {
  flex: auto;
  height: 100%;
  display: flex;
  flex-flow: column nowrap;
  align-items: center;
  justify-content: center;
  gap: 12px;
  color: var(--color-font-label);
  font-size: 13px;
  svg {
    fill: currentColor;
    opacity: 0.4;
  }
}
</style>
