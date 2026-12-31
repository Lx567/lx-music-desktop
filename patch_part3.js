const fs = require('fs');
const path = require('path');

// 1. Update src/renderer/components/layout/Icons.vue
{
  const file = path.join(__dirname, 'src/renderer/components/layout/Icons.vue');
  let content = fs.readFileSync(file, 'utf8');

  const newIcons = `      <g id="icon-window-maximize" fill="currentColor">
        <path d="M4,4H20V20H4V4M6,6V18H18V6H6Z" />
      </g>
      <g id="icon-playlist" fill="currentColor">
        <path d="M15,6H3V8H15V6M15,10H3V12H15V10M3,16H11V14H3V16M17,6V14.18C16.69,14.07 16.35,14 16,14A3,3 0 0,0 13,17A3,3 0 0,0 16,20A3,3 0 0,0 19,17V8H22V6H17Z" />
      </g>
      <g id="icon-play-next" fill="currentColor">
        <path d="M16 18h2V6h-2v12zm-10 0l8.5-6L6 6v12z" />
      </g>
`;

  if (!content.includes('id="icon-window-maximize"')) {
    content = content.replace(
      '<g id="icon-window-minimize" fill="currentColor">',
      newIcons + '      <g id="icon-window-minimize" fill="currentColor">'
    );
    fs.writeFileSync(file, content, 'utf8');
    console.log('Patched Icons.vue');
  }
}

// 2. Update src/renderer/components/layout/Toolbar/ControlBtns.vue
{
  const file = path.join(__dirname, 'src/renderer/components/layout/Toolbar/ControlBtns.vue');
  let content = fs.readFileSync(file, 'utf8');

  // Import maxWindow
  content = content.replace(
    "import { minWindow, closeWindow } from '@renderer/utils/ipc'",
    "import { minWindow, maxWindow, closeWindow } from '@renderer/utils/ipc'"
  );

  // Add Maximize button
  const maxBtnTemplate = `    <button type="button" :class="[$style.btn, $style.min]" :aria-label="$t('min')" ignore-tip :title="$t('min')" @click="minWindow">
      <svg version="1.1" xmlns="http://www.w3.org/2000/svg" xlink="http://www.w3.org/1999/xlink" height="60%" viewBox="0 0 24 24" space="preserve">
        <use xlink:href="#icon-window-minimize-2" />
      </svg>
    </button>
    <button type="button" :class="[$style.btn, $style.max]" :aria-label="$t('max')" ignore-tip :title="$t('max')" @click="maxWindow">
      <svg version="1.1" xmlns="http://www.w3.org/2000/svg" xlink="http://www.w3.org/1999/xlink" height="50%" viewBox="0 0 24 24" space="preserve">
        <use xlink:href="#icon-window-maximize" />
      </svg>
    </button>`;

  content = content.replace(
    /<button type="button" :class="\[\$style\.btn, \$style\.min\]"[\s\S]*?<\/button>/,
    maxBtnTemplate
  );

  fs.writeFileSync(file, content, 'utf8');
  console.log('Patched Toolbar/ControlBtns.vue');
}

// 3. Update src/renderer/components/layout/Aside/ControlBtns.vue
{
  const file = path.join(__dirname, 'src/renderer/components/layout/Aside/ControlBtns.vue');
  let content = fs.readFileSync(file, 'utf8');

  content = content.replace(
    "import { minWindow, closeWindow } from '@renderer/utils/ipc'",
    "import { minWindow, maxWindow, closeWindow } from '@renderer/utils/ipc'"
  );

  const newBtns = `    <button type="button" :class="[$style.btn, $style.close]" :aria-label="$t('close')" ignore-tip :title="$t('close')" @click="closeWindow">
      <svg :class="$style.controlBtniIcon" version="1.1" xmlns="http://www.w3.org/2000/svg" xlink="http://www.w3.org/1999/xlink" width="100%" viewBox="0 0 24 24" space="preserve">
        <use xlink:href="#icon-window-close" />
      </svg>
    </button>
    <button type="button" :class="[$style.btn, $style.min]" :aria-label="$t('min')" ignore-tip :title="$t('min')" @click="minWindow">
      <svg :class="$style.controlBtniIcon" version="1.1" xmlns="http://www.w3.org/2000/svg" xlink="http://www.w3.org/1999/xlink" width="100%" viewBox="0 0 24 24" space="preserve">
        <use xlink:href="#icon-window-minimize" />
      </svg>
    </button>
    <button type="button" :class="[$style.btn, $style.max]" :aria-label="$t('max')" ignore-tip :title="$t('max')" @click="maxWindow">
      <svg :class="$style.controlBtniIcon" version="1.1" xmlns="http://www.w3.org/2000/svg" xlink="http://www.w3.org/1999/xlink" width="100%" viewBox="0 0 24 24" space="preserve">
        <use xlink:href="#icon-window-maximize" />
      </svg>
    </button>`;

  content = content.replace(
    /<button type="button" :class="\[\$style\.btn, \$style\.close\]"[\s\S]*?<\/button>\s*<button type="button" :class="\[\$style\.btn, \$style\.min\]"[\s\S]*?<\/button>/,
    newBtns
  );

  content = content.replace(
    /\/\/\s*&\.max\s*\{[\s\S]*?\/\/\s*\}/,
    '&.max {\n    background-color: var(--color-btn-max);\n  }'
  );

  fs.writeFileSync(file, content, 'utf8');
  console.log('Patched Aside/ControlBtns.vue');
}

// 4. Update src/renderer/components/layout/PlayBar/ControlBtns.vue (Playlist toggle button)
{
  const file = path.join(__dirname, 'src/renderer/components/layout/PlayBar/ControlBtns.vue');
  let content = fs.readFileSync(file, 'utf8');

  // Add button in template
  const playlistBtn = `    <button :class="$style.titleBtn" :aria-label="$t('my_list')" ignore-tip :title="$t('my_list')" @click="handleTogglePlaylist">
      <svg version="1.1" xmlns="http://www.w3.org/2000/svg" xlink="http://www.w3.org/1999/xlink" height="100%" viewBox="0 0 24 24" space="preserve">
        <use xlink:href="#icon-playlist" />
      </svg>
    </button>
    <common-toggle-play-mode-btn />`;

  content = content.replace('<common-toggle-play-mode-btn />', playlistBtn);

  // Add router & handleTogglePlaylist in setup
  content = content.replace(
    "import { ref } from '@common/utils/vueTools'",
    "import { ref } from '@common/utils/vueTools'\nimport { useRouter } from '@common/utils/vueRouter'\nimport { defaultList } from '@renderer/store/list/state'"
  );

  const setupLogic = `    const router = useRouter()
    const handleTogglePlaylist = () => {
      const currentRoute = router.currentRoute.value
      if (currentRoute.path === '/list') {
        if (playMusicInfo.listId && currentRoute.query.id !== playMusicInfo.listId) {
          void router.push({
            path: '/list',
            query: {
              id: playMusicInfo.listId,
              scrollIndex: 0,
            },
          })
        } else {
          router.back()
        }
      } else {
        void router.push({
          path: '/list',
          query: {
            id: playMusicInfo.listId || defaultList.id,
          },
        })
      }
    }
    const addMusicTo = () => {`;

  content = content.replace('const addMusicTo = () => {', setupLogic);

  content = content.replace(
    'addMusicTo,',
    'addMusicTo,\n      handleTogglePlaylist,'
  );

  fs.writeFileSync(file, content, 'utf8');
  console.log('Patched PlayBar/ControlBtns.vue');
}

// 5. Update src/renderer/App.vue for edge drag resizing
{
  const file = path.join(__dirname, 'src/renderer/App.vue');
  let content = fs.readFileSync(file, 'utf8');

  const resizeHandles = `    <layout-play-detail />
    <div v-if="!isFullscreen" class="win-resize-handle win-resize-top" @mousedown="handleStartResize('top', $event)" />
    <div v-if="!isFullscreen" class="win-resize-handle win-resize-bottom" @mousedown="handleStartResize('bottom', $event)" />
    <div v-if="!isFullscreen" class="win-resize-handle win-resize-left" @mousedown="handleStartResize('left', $event)" />
    <div v-if="!isFullscreen" class="win-resize-handle win-resize-right" @mousedown="handleStartResize('right', $event)" />
    <div v-if="!isFullscreen" class="win-resize-handle win-resize-top-left" @mousedown="handleStartResize('top-left', $event)" />
    <div v-if="!isFullscreen" class="win-resize-handle win-resize-top-right" @mousedown="handleStartResize('top-right', $event)" />
    <div v-if="!isFullscreen" class="win-resize-handle win-resize-bottom-left" @mousedown="handleStartResize('bottom-left', $event)" />
    <div v-if="!isFullscreen" class="win-resize-handle win-resize-bottom-right" @mousedown="handleStartResize('bottom-right', $event)" />`;

  content = content.replace('<layout-play-detail />', resizeHandles);

  // Script additions
  const scriptAdd = `import { setWindowSize } from '@renderer/utils/ipc'
import { isFullscreen } from '@renderer/store'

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
`;

  content = content.replace('useApp()', 'useApp()\n' + scriptAdd);

  // Style additions
  const styleAdd = `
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
`;
  content = content + styleAdd;

  fs.writeFileSync(file, content, 'utf8');
  console.log('Patched App.vue');
}

// 6. Update src/renderer/components/material/ListButtons.vue (Add Play Next button)
{
  const file = path.join(__dirname, 'src/renderer/components/material/ListButtons.vue');
  let content = fs.readFileSync(file, 'utf8');

  const playLaterBtn = `    <button v-if="playBtn" type="button" :aria-label="$t('list__play')" @contextmenu.capture.stop @click.stop="handleClick('play')">
      <svg v-once version="1.1" xmlns="http://www.w3.org/2000/svg" xlink="http://www.w3.org/1999/xlink" height="100%" viewBox="0 0 287.386 287.386" space="preserve">
        <use xlink:href="#icon-testPlay" />
      </svg>
    </button>
    <button v-if="playLaterBtn" type="button" :aria-label="$t('list__play_later')" ignore-tip :title="$t('list__play_later')" @contextmenu.capture.stop @click.stop="handleClick('playLater')">
      <svg v-once version="1.1" xmlns="http://www.w3.org/2000/svg" xlink="http://www.w3.org/1999/xlink" height="100%" viewBox="0 0 24 24" space="preserve">
        <use xlink:href="#icon-play-next" />
      </svg>
    </button>`;

  content = content.replace(/<button v-if="playBtn"[\s\S]*?<\/button>/, playLaterBtn);

  content = content.replace(
    'playBtn: {',
    'playLaterBtn: {\n      type: Boolean,\n      default: true,\n    },\n    playBtn: {'
  );

  fs.writeFileSync(file, content, 'utf8');
  console.log('Patched ListButtons.vue');
}

// 7. Update src/renderer/views/List/MusicList/index.vue (handle playLater action)
{
  const file = path.join(__dirname, 'src/renderer/views/List/MusicList/index.vue');
  let content = fs.readFileSync(file, 'utf8');

  content = content.replace(
    "case 'play':\n          handlePlayMusic(index, true)\n          break",
    "case 'play':\n          handlePlayMusic(index, true)\n          break\n        case 'playLater':\n          handlePlayMusicLater(index, true)\n          break"
  );

  fs.writeFileSync(file, content, 'utf8');
  console.log('Patched MusicList/index.vue');
}

// 8. Update src/renderer/components/material/OnlineList/index.vue (handle playLater action)
{
  const file = path.join(__dirname, 'src/renderer/components/material/OnlineList/index.vue');
  let content = fs.readFileSync(file, 'utf8');

  content = content.replace(
    "case 'play':\n          void handlePlayMusic(index, true)\n          break",
    "case 'play':\n          void handlePlayMusic(index, true)\n          break\n        case 'playLater':\n          handlePlayMusicLater(index, true)\n          break"
  );

  fs.writeFileSync(file, content, 'utf8');
  console.log('Patched OnlineList/index.vue');
}

// 9. Update src/renderer/plugins/Tips/Tips.js & src/renderer/plugins/Tips/index.js (Prevent Blank Bubble)
{
  const file = path.join(__dirname, 'src/renderer/plugins/Tips/Tips.js');
  let content = fs.readFileSync(file, 'utf8');
  content = content.replace(
    'if (!position) return',
    'if (!position || !message || !String(message).trim()) return'
  );
  fs.writeFileSync(file, content, 'utf8');
  console.log('Patched Tips.js');
}
{
  const file = path.join(__dirname, 'src/renderer/plugins/Tips/index.js');
  let content = fs.readFileSync(file, 'utf8');
  content = content.replace(
    'let msg = getTips(event.target)',
    'let msg = getTips(event.target)?.trim()'
  );
  fs.writeFileSync(file, content, 'utf8');
  console.log('Patched Tips/index.js');
}

// 10. Update src/lang/zh-cn.json
{
  const file = path.join(__dirname, 'src/lang/zh-cn.json');
  let content = fs.readFileSync(file, 'utf8');
  content = content.replace('"list__play_later": "稍后播放"', '"list__play_later": "下一首播放"');
  content = content.replace('"toggle_source_failed": "换源失败，请尝试手动在搜索页指定其他来源搜索该歌曲播放"', '"toggle_source_failed": ""');
  fs.writeFileSync(file, content, 'utf8');
  console.log('Patched zh-cn.json');
}

// 11. Wire autoSourceSwitch into action.ts, usePlayEvent.ts, usePlayProgress.ts
{
  const file = path.join(__dirname, 'src/renderer/core/player/action.ts');
  let content = fs.readFileSync(file, 'utf8');
  if (!content.includes('autoSwitchSourceOrNext')) {
    content = "import { autoSwitchSourceOrNext } from '@renderer/core/music/autoSourceSwitch'\n" + content;
  }
  // Replace error handling in setMusicUrl
  content = content.replace(
    /void getMusicPlayUrl\(musicInfo, isRefresh\)\.then\(\(url\) => \{[\s\S]*?\}\)\.catch\(\(err: any\) => \{[\s\S]*?\}\)\.finally/,
    `void getMusicPlayUrl(musicInfo, isRefresh).then((url) => {
    if (!url) return
    setResource(url)
  }).catch((err: any) => {
    console.log('[PlayerAction] URL fetch failed:', err)
    void autoSwitchSourceOrNext(musicInfo)
  }).finally`
  );
  fs.writeFileSync(file, content, 'utf8');
  console.log('Patched action.ts');
}

{
  const file = path.join(__dirname, 'src/renderer/core/useApp/usePlayer/usePlayEvent.ts');
  let content = fs.readFileSync(file, 'utf8');
  if (!content.includes('autoSwitchSourceOrNext')) {
    content = "import { autoSwitchSourceOrNext } from '@renderer/core/music/autoSourceSwitch'\n" + content;
  }
  content = content.replace(
    /const handleError = \(errCode\?: number\) => \{[\s\S]*?const handleSetPlayInfo = \(\) => \{/,
    `const handleError = (errCode?: number) => {
    if (!musicInfo.id) return
    clearLoadingTimeout()
    if (window.lx.isPlayedStop) return
    if (!isEmpty()) setStop()
    if (playMusicInfo.musicInfo && errCode !== 1 && retryNum < 1) {
      retryNum++
      setMusicUrl(playMusicInfo.musicInfo, true)
      return
    }

    if (playMusicInfo.musicInfo) {
      void autoSwitchSourceOrNext(playMusicInfo.musicInfo)
    } else {
      void playNext(true)
    }
  }

  const handleSetPlayInfo = () => {`
  );

  // In startLoadingTimeout:
  content = content.replace(
    /if \(prevTimeoutId == musicInfo\.id\) \{[\s\S]*?\} else \{[\s\S]*?\}/,
    `if (playMusicInfo.musicInfo) {
          void autoSwitchSourceOrNext(playMusicInfo.musicInfo)
        } else {
          void playNext(true)
        }`
  );

  fs.writeFileSync(file, content, 'utf8');
  console.log('Patched usePlayEvent.ts');
}

{
  const file = path.join(__dirname, 'src/renderer/core/useApp/usePlayer/usePlayProgress.ts');
  let content = fs.readFileSync(file, 'utf8');
  if (!content.includes('autoSwitchSourceOrNext')) {
    content = "import { autoSwitchSourceOrNext } from '@renderer/core/music/autoSourceSwitch'\n" + content;
  }
  content = content.replace(
    'setMaxplayTime(getDuration())',
    `const duration = getDuration()
    setMaxplayTime(duration)
    if (duration > 0 && duration < 30 && playMusicInfo.musicInfo) {
      console.warn('Audio duration < 30s, auto switching source...')
      void autoSwitchSourceOrNext(playMusicInfo.musicInfo)
      return
    }`
  );
  fs.writeFileSync(file, content, 'utf8');
  console.log('Patched usePlayProgress.ts');
}
