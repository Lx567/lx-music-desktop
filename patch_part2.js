const fs = require('fs');
const path = require('path');

// 1. src/renderer/core/lyric.ts
{
  const file = path.join(__dirname, 'src/renderer/core/lyric.ts');
  let content = fs.readFileSync(file, 'utf8');
  if (!content.includes("from '@renderer/core/player'")) {
    content = "import { togglePlay } from '@renderer/core/player'\n" + content;
  }
  if (!content.includes("case 'toggle_play':")) {
    content = content.replace(
      "case 'get_status':",
      "case 'toggle_play':\n      togglePlay()\n      break\n    case 'get_status':"
    );
  }
  fs.writeFileSync(file, content, 'utf8');
  console.log('Patched renderer/core/lyric.ts');
}

// 2. src/renderer-lyric/core/lyric.ts (keep lyrics on stop/pause)
{
  const file = path.join(__dirname, 'src/renderer-lyric/core/lyric.ts');
  let content = fs.readFileSync(file, 'utf8');
  content = content.replace(
    /export const stop = \(\) => \{\r?\n\s*lrc\.setLyric\(''\)\r?\n\s*\/\/ setLines\(\[\]\)\r?\n\s*setText\('', 0\)\r?\n\}/,
    "export const stop = () => {\n  lrc.pause()\n}"
  );
  fs.writeFileSync(file, content, 'utf8');
  console.log('Patched renderer-lyric/core/lyric.ts');
}

// 3. src/renderer-lyric/useApp/usePauseHide.ts (never hide desktop lyrics when paused)
{
  const file = path.join(__dirname, 'src/renderer-lyric/useApp/usePauseHide.ts');
  const newContent = `import { ref } from '@common/utils/vueTools'

export default () => {
  return ref(false)
}
`;
  fs.writeFileSync(file, newContent, 'utf8');
  console.log('Patched renderer-lyric/useApp/usePauseHide.ts');
}

// 4. src/renderer-lyric/components/layout/LyricHorizontal/useLyric.js
{
  const file = path.join(__dirname, 'src/renderer-lyric/components/layout/LyricHorizontal/useLyric.js');
  let content = fs.readFileSync(file, 'utf8');
  if (!content.includes('sendDesktopLyricInfo')) {
    content = "import { sendDesktopLyricInfo } from '@lyric/core/mainWindowChannel'\n" + content;
  }
  
  // Add click tracking variables
  content = content.replace(
    "let msDownScrollY = 0",
    "let msDownScrollY = 0\n  let clickStartX = 0\n  let clickStartY = 0\n  let clickStartTime = 0\n  let hasDragged = false"
  );

  // In handleLyricDown
  content = content.replace(
    "const handleLyricDown = (target, x, y) => {",
    "const handleLyricDown = (target, x, y) => {\n    clickStartX = x\n    clickStartY = y\n    clickStartTime = Date.now()\n    hasDragged = false"
  );

  // In handleMove
  content = content.replace(
    "const handleMove = (x, y) => {",
    "const handleMove = (x, y) => {\n    if (Math.abs(x - clickStartX) > 6 || Math.abs(y - clickStartY) > 6) hasDragged = true"
  );

  // In handleMouseMsUp
  content = content.replace(
    "const handleMouseMsUp = () => {\n    isMsDown.value = false\n    winEvent.isMsDown = false\n    if (isWin) setWindowResizeable(true)\n  }",
    "const handleMouseMsUp = () => {\n    const wasDown = isMsDown.value || winEvent.isMsDown\n    isMsDown.value = false\n    winEvent.isMsDown = false\n    if (isWin) setWindowResizeable(true)\n    if (wasDown && !hasDragged && (Date.now() - clickStartTime < 400)) {\n      sendDesktopLyricInfo('toggle_play')\n    }\n  }"
  );

  fs.writeFileSync(file, content, 'utf8');
  console.log('Patched LyricHorizontal/useLyric.js');
}

// 5. src/renderer-lyric/components/layout/LyricVertical/useLyric.js
{
  const file = path.join(__dirname, 'src/renderer-lyric/components/layout/LyricVertical/useLyric.js');
  let content = fs.readFileSync(file, 'utf8');
  if (!content.includes('sendDesktopLyricInfo')) {
    content = "import { sendDesktopLyricInfo } from '@lyric/core/mainWindowChannel'\n" + content;
  }
  
  // Add click tracking variables
  content = content.replace(
    "let msDownScrollX = 0",
    "let msDownScrollX = 0\n  let clickStartX = 0\n  let clickStartY = 0\n  let clickStartTime = 0\n  let hasDragged = false"
  );

  // In handleLyricDown
  content = content.replace(
    "const handleLyricDown = (target, x, y) => {",
    "const handleLyricDown = (target, x, y) => {\n    clickStartX = x\n    clickStartY = y\n    clickStartTime = Date.now()\n    hasDragged = false"
  );

  // In handleMove
  content = content.replace(
    "const handleMove = (x, y) => {",
    "const handleMove = (x, y) => {\n    if (Math.abs(x - clickStartX) > 6 || Math.abs(y - clickStartY) > 6) hasDragged = true"
  );

  // In handleMouseMsUp
  content = content.replace(
    "const handleMouseMsUp = () => {\n    isMsDown.value = false\n    winEvent.isMsDown = false\n    if (isWin) setWindowResizeable(true)\n  }",
    "const handleMouseMsUp = () => {\n    const wasDown = isMsDown.value || winEvent.isMsDown\n    isMsDown.value = false\n    winEvent.isMsDown = false\n    if (isWin) setWindowResizeable(true)\n    if (wasDown && !hasDragged && (Date.now() - clickStartTime < 400)) {\n      sendDesktopLyricInfo('toggle_play')\n    }\n  }"
  );

  fs.writeFileSync(file, content, 'utf8');
  console.log('Patched LyricVertical/useLyric.js');
}

// 6. src/renderer-lyric/components/layout/useDrag.js
{
  const file = path.join(__dirname, 'src/renderer-lyric/components/layout/useDrag.js');
  let content = fs.readFileSync(file, 'utf8');
  if (!content.includes('sendDesktopLyricInfo')) {
    content = "import { sendDesktopLyricInfo } from '@lyric/core/mainWindowChannel'\n" + content;
  }

  content = content.replace(
    "const winEvent = {",
    "let clickStartX = 0\n  let clickStartY = 0\n  let clickStartTime = 0\n  let hasDragged = false\n  const winEvent = {"
  );

  content = content.replace(
    "const handleLyricDown = (target, x, y) => {",
    "const handleLyricDown = (target, x, y) => {\n    clickStartX = x\n    clickStartY = y\n    clickStartTime = Date.now()\n    hasDragged = false"
  );

  content = content.replace(
    "const handleMove = (x, y) => {",
    "const handleMove = (x, y) => {\n    if (Math.abs(x - clickStartX) > 6 || Math.abs(y - clickStartY) > 6) hasDragged = true"
  );

  content = content.replace(
    "const handleMouseMsUp = () => {\n    winEvent.isMsDown = false\n    if (isWin) setWindowResizeable(true)\n  }",
    "const handleMouseMsUp = () => {\n    const wasDown = winEvent.isMsDown\n    winEvent.isMsDown = false\n    if (isWin) setWindowResizeable(true)\n    if (wasDown && !hasDragged && (Date.now() - clickStartTime < 400)) {\n      sendDesktopLyricInfo('toggle_play')\n    }\n  }"
  );

  fs.writeFileSync(file, content, 'utf8');
  console.log('Patched useDrag.js');
}
