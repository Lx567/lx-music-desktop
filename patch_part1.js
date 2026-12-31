const fs = require('fs');
const path = require('path');

// 1. Update src/main/modules/winMain/main.ts
{
  const file = path.join(__dirname, 'src/main/modules/winMain/main.ts');
  let content = fs.readFileSync(file, 'utf8');
  content = content.replace(/resizable:\s*false,/, 'resizable: true,');
  content = content.replace(/maximizable:\s*false,/, 'maximizable: true,\n    minWidth: 600,\n    minHeight: 400,');
  content = content.replace(
    /export const maximize = \(\) => \{\r?\n\s*if \(!browserWindow\) return\r?\n\s*browserWindow\.maximize\(\)\r?\n\}/,
    'export const maximize = () => {\n  if (!browserWindow) return\n  if (browserWindow.isMaximized()) browserWindow.unmaximize()\n  else browserWindow.maximize()\n}'
  );
  fs.writeFileSync(file, content, 'utf8');
  console.log('Patched main.ts');
}

// 2. Update src/main/app.ts to add switches for audio protection & background stability
{
  const file = path.join(__dirname, 'src/main/app.ts');
  let content = fs.readFileSync(file, 'utf8');
  if (!content.includes('disable-background-timer-throttling')) {
    content = content.replace(
      /applyElectronEnvParams\(\)\r?\n/,
      `applyElectronEnvParams()\n  app.commandLine.appendSwitch('disable-background-timer-throttling')\n  app.commandLine.appendSwitch('disable-renderer-backgrounding')\n  app.commandLine.appendSwitch('disable-features', 'HardwareMediaKeyHandling')\n`
    );
    fs.writeFileSync(file, content, 'utf8');
    console.log('Patched app.ts');
  }
}

// 3. Update src/common/types/desktop_lyric.d.ts to include 'toggle_play'
{
  const file = path.join(__dirname, 'src/common/types/desktop_lyric.d.ts');
  let content = fs.readFileSync(file, 'utf8');
  content = content.replace(
    /type WinMainActions = 'get_info' \| 'get_status' \| 'get_analyser_data_array'/,
    "type WinMainActions = 'get_info' | 'get_status' | 'get_analyser_data_array' | 'toggle_play'"
  );
  fs.writeFileSync(file, content, 'utf8');
  console.log('Patched desktop_lyric.d.ts');
}

// 4. Update src/common/defaultSetting.ts to default pauseHide to false
{
  const file = path.join(__dirname, 'src/common/defaultSetting.ts');
  let content = fs.readFileSync(file, 'utf8');
  content = content.replace(
    /'desktopLyric\.pauseHide': true,/,
    "'desktopLyric.pauseHide': false,"
  );
  fs.writeFileSync(file, content, 'utf8');
  console.log('Patched defaultSetting.ts');
}
