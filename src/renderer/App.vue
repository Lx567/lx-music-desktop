<template>
  <div id="container" class="view-container">
    <layout-aside id="left" />
    <div id="right">
      <layout-toolbar id="toolbar" />
      <layout-view id="view" />
      <layout-play-bar id="player" />
    </div>
    <layout-icons />
    <layout-change-log-modal />
    <layout-update-modal />
    <layout-pact-modal />
    <layout-sync-mode-modal />
    <layout-sync-auth-code-modal />
    <layout-play-detail />
    <div v-if="!isFullscreen && !isMaximized" class="win-resize-handle win-resize-top" @mousedown="handleStartResize('top', $event)" />
    <div v-if="!isFullscreen && !isMaximized" class="win-resize-handle win-resize-bottom" @mousedown="handleStartResize('bottom', $event)" />
    <div v-if="!isFullscreen && !isMaximized" class="win-resize-handle win-resize-left" @mousedown="handleStartResize('left', $event)" />
    <div v-if="!isFullscreen && !isMaximized" class="win-resize-handle win-resize-right" @mousedown="handleStartResize('right', $event)" />
    <div v-if="!isFullscreen && !isMaximized" class="win-resize-handle win-resize-top-left" @mousedown="handleStartResize('top-left', $event)" />
    <div v-if="!isFullscreen && !isMaximized" class="win-resize-handle win-resize-top-right" @mousedown="handleStartResize('top-right', $event)" />
    <div v-if="!isFullscreen && !isMaximized" class="win-resize-handle win-resize-bottom-left" @mousedown="handleStartResize('bottom-left', $event)" />
    <div v-if="!isFullscreen && !isMaximized" class="win-resize-handle win-resize-bottom-right" @mousedown="handleStartResize('bottom-right', $event)" />
  </div>
</template>

<script setup>
import { onMounted } from '@common/utils/vueTools'
// import BubbleCursor from '@common/utils/effects/cursor-effects/bubbleCursor'
// import '@common/utils/effects/snow.min'
import useApp from '@renderer/core/useApp'
import { setWindowSize } from '@renderer/utils/ipc'
import { isFullscreen, isMaximized } from '@renderer/store'

useApp()

const handleStartResize = (direction, event) => {
  event.preventDefault()
  event.stopPropagation()
  const startX = event.screenX
  const startY = event.screenY
  const startWidth = window.outerWidth
  const startHeight = window.outerHeight

  const onMouseMove = (e) => {
    const deltaX = e.screenX - startX
    const deltaY = e.screenY - startY
    let newWidth = startWidth
    let newHeight = startHeight

    if (direction.includes('right')) newWidth = Math.max(600, startWidth + deltaX)
    if (direction.includes('left')) newWidth = Math.max(600, startWidth - deltaX)
    if (direction.includes('bottom')) newHeight = Math.max(400, startHeight + deltaY)
    if (direction.includes('top')) newHeight = Math.max(400, startHeight - deltaY)

    setWindowSize(newWidth, newHeight)
  }

  const onMouseUp = () => {
    window.removeEventListener('mousemove', onMouseMove)
    window.removeEventListener('mouseup', onMouseUp)
  }

  window.addEventListener('mousemove', onMouseMove)
  window.addEventListener('mouseup', onMouseUp)
}


onMounted(() => {
  document.getElementById('root').style.display = 'block'

  // const styles = getComputedStyle(document.documentElement)
  // window.lxData.bubbleCursor = new BubbleCursor({
  //   fillStyle: styles.getPropertyValue('--color-primary-alpha-900'),
  //   strokeStyle: styles.getPropertyValue('--color-primary-alpha-700'),
  // })
})

// onBeforeUnmount(() => {
//   window.lxData.bubbleCursor?.destroy()
// })

</script>


<style lang="less">
@import './assets/styles/index.less';
@import './assets/styles/layout.less';

html {
  height: 100vh;
}
html, body {
  // overflow: hidden;
  box-sizing: border-box;
}

body {
  user-select: none;
  height: 100%;
  font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", "PingFang SC", "Microsoft YaHei UI", "Segoe UI", sans-serif;
  -webkit-font-smoothing: antialiased;
}
#root {
  height: 100%;
  position: relative;
  overflow: hidden;
  color: var(--color-font);
  background: var(--background-image) var(--background-image-position) no-repeat;
  background-size: var(--background-image-size);
  transition: background-color @transition-normal;
  background-color: var(--color-content-background);
  box-sizing: border-box;
}

.disableAnimation * {
  transition: none !important;
  animation: none !important;
}

.transparent {
  background: transparent;
  padding: @shadow-app;
  #body {
    border-radius: 14px;
  }
  #root {
    box-shadow: 0 8px 22px rgba(0, 0, 0, 0.36), 0 0 0 1px rgba(255, 255, 255, 0.08);
    border-radius: 14px;
  }
}
.disableTransparent {
  background-color: var(--color-content-background);

  #body {
    border: 1Px solid var(--color-primary-light-500);
  }

  #right {
    border-top-left-radius: 0;
    border-bottom-left-radius: 0;
  }

  // #view { // 偏移5px距离解决非透明模式下右侧滚动条无法拖动的问题
  //   margin-right: 5Px;
  // }
}
.maximized {
  padding: 0 !important;
  #body {
    border-radius: 0;
  }
  #root {
    box-shadow: none;
    border-radius: 0;
  }
  #right {
    border-top-left-radius: 0;
    border-bottom-left-radius: 0;
  }
}
.fullscreen {
  padding: 0 !important;
  background-color: var(--color-content-background);

  #body {
    border-radius: 0;
  }
  #root {
    box-shadow: none;
    border-radius: 0;
  }
  #right {
    border-top-left-radius: 0;
    border-bottom-left-radius: 0;
  }
}

#container {
  position: relative;
  display: flex;
  height: 100%;
  background-color: var(--color-app-background);
}

#left {
  flex: none;
  width: @width-app-left;
  border-right: 1px solid rgba(128, 128, 128, 0.14);
}
#right {
  flex: auto;
  display: flex;
  flex-flow: column nowrap;
  transition: background-color @transition-normal;
  background-color: var(--color-main-background);

  border-top-left-radius: 14px;
  border-bottom-left-radius: 14px;
  overflow: hidden;
  box-shadow: -2px 0 16px rgba(0, 0, 0, 0.12);
}
#toolbar, #player {
  flex: none;
}
#view {
  position: relative;
  flex: auto;
  // display: flex;
  min-height: 0;
}

.view-container {
  transition: opacity @transition-normal;
}
#root.show-modal > .view-container {
  opacity: .9;
}
#view.show-modal > .view-container {
  opacity: .2;
}

.win-resize-handle {
  position: fixed;
  z-index: 99999;
  -webkit-app-region: no-drag;
}
.win-resize-top { top: 0; left: 12px; right: 12px; height: 6px; cursor: ns-resize; }
.win-resize-bottom { bottom: 0; left: 12px; right: 12px; height: 6px; cursor: ns-resize; }
.win-resize-left { left: 0; top: 12px; bottom: 12px; width: 6px; cursor: ew-resize; }
.win-resize-right { right: 0; top: 12px; bottom: 12px; width: 6px; cursor: ew-resize; }
.win-resize-top-left { top: 0; left: 0; width: 14px; height: 14px; cursor: nwse-resize; }
.win-resize-top-right { top: 0; right: 0; width: 14px; height: 14px; cursor: nesw-resize; }
.win-resize-bottom-left { bottom: 0; left: 0; width: 14px; height: 14px; cursor: nesw-resize; }
.win-resize-bottom-right { bottom: 0; right: 0; width: 14px; height: 14px; cursor: nwse-resize; }
</style>
