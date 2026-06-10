# Desk Boss

Windows 像素老板桌面宠物 MVP，使用 Electron + Vite + TypeScript 构建。

## 运行

```powershell
npm.cmd install
npm.cmd run dev
```

如果 PowerShell 允许直接执行 npm，也可以把 `npm.cmd` 换成 `npm`。

如果当前网络导致 Electron npm 包下载不完整，`npm.cmd run dev` 会自动尝试使用已经生成的免安装版 exe 作为 Electron 外壳，并加载 Vite 开发页。

## 构建

```powershell
npm.cmd run build
npm.cmd run dist
```

`npm.cmd run dist` 默认生成免安装的 Windows 可执行目录：

```text
release/win-unpacked/Desk Boss.exe
```

如果之后需要 NSIS 安装器，可在网络能访问 Electron Builder 依赖下载源时运行：

```powershell
npm.cmd run dist:installer
```

在受限沙盒或 Vite 无法读取配置的环境里，可以使用：

```powershell
npm.cmd run build:fallback
node scripts\package-unpacked.mjs
```

这会用 TypeScript 直接生成渲染端产物，并刷新 `release/win-unpacked/resources/app.asar`。

## 替换素材

素材放在：

```text
public/assets/pet/
```

当前已把根目录的 `dongzuo.png` 导入为透明背景的动作精灵图，每帧 `314x314`，一行动画帧横向排列。替换后在 `public/config/pet.config.json` 里更新对应动作的 `sprite`、`frameWidth`、`frameHeight`、`frames`、`fps` 等字段。

如果要重新从 `dongzuo.png` 生成精灵图：

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\import-dongzuo-sprites.ps1
```

## 替换菜单和文案

右键菜单配置在：

```text
public/config/menu.config.json
```

随机动作、气泡、动作定义在：

```text
public/config/pet.config.json
```

改完配置后重启应用即可生效。
