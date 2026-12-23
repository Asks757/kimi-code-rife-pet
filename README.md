# Kimi Code 监控面板 + 桌面宠物 + 龙娘 4 倍补帧效果安装包

给一台新的 Kimi Code 桌面客户端安装：

1. **Kimi Code Monitor 用量监控面板（`panel`）**：在客户端侧栏底部显示套餐额度、token 消耗和布局编辑等。
2. **官方桌面宠物插件（`pet`）**：提供宠物加载、状态联动、拖拽、悬停互动、鼠标视线跟随、50%–150% 缩放等能力。
3. **定制补帧龙娘「Codex龙娘·全动作补帧」**：在原生插件基础上，把插画风龙娘的动作离线补成 **4 倍帧率**，并改为平滑缩放渲染。

## 效果预览

![running 4x 效果预览](preview/running-4x.gif)

补帧细节：

- 使用 **RIFE 4.25 lite** 模型对原始图集离线插值，中间帧提前生成进静态 WebP 图集（1536×7696，无损编码），客户端运行时**不做任何 AI 计算**，不额外占用显卡或模型推理 CPU。
- 8 组动作补为约 4 倍帧数（工作动作 `running` 从 6 帧变 21 帧，每帧 30ms；挥手/跳跃/失败从 4～8 帧补到 13～29 帧），**每组动作单轮总时长与原版逐毫秒一致**，动作不变快、不变慢。
- 保留原版待机眨眼节奏和鼠标视线跟随（视线跟随读的固定行列不受影响）。
- 原插件默认用像素画方式渲染（`pixelated`），对插画风素材会出现边缘锯齿；本补丁改为平滑缩放（`image-rendering: auto`）。
- 播放器改为每行 8 格自动折行读帧，因此仍满足官方图集“宽 1536px”校验。

---

## 一、前置要求

- 目标电脑已安装 **Kimi Code 桌面客户端**（本包在 Linux 版客户端实测；脚本同时支持 macOS 和 Windows 的常见安装目录）。
- 网络能访问 GitHub，尤其是 `raw.githubusercontent.com`（官方监控面板和 pet 插件默认从该域名下载组件包）。若公司网络打不开该域名，见「常见问题 1」。
- 安装脚本**不要求电脑另外安装 Node.js 或 Python**：会自动借用客户端自带的运行时（Linux 上用 `ELECTRON_RUN_AS_NODE=1` 调起客户端程序）。

---

## 二、最快安装方式

### 方式 A：让目标电脑上的 Kimi Code 帮你装（推荐，最省事）

在目标电脑上用 Git 或下载 ZIP 拿到本仓库后，打开 Kimi Code 对话框，直接发送下面这段话（把 `<本仓库本地路径>` 改成实际解压路径）：

```text
请帮我在这台电脑上安装 Kimi Code Monitor 监控面板、pet 桌面宠物插件，以及本地已准备好的补帧龙娘效果。
1. 如果还没有 kimi-code-monitor 技能，请下载 https://raw.githubusercontent.com/bfjnbvf/kimi-code-monitor/main/releases/skill/kcm-skill-v15.1.zip
   （SHA-256 应为 b1b441b27f430812d6007a136256963a7d228ff9ebebc0b977bd42ce860a37cc），
   解压到 ~/.kimi-code/skills/ 下（解压后会得到 kimi-code-monitor 目录）。
2. 用技能自带的 kcmctl.mjs 安装并开启 panel 和 pet（pet 依赖 panel，先装 panel）。
   如果脚本提示找不到 Node 或客户端，请设置环境变量 KCM_RUNTIME_EXE 指向 Kimi Code 客户端可执行文件（Linux 如 /opt/Kimi Code/kimi-code），
   客户端目录不在默认位置时给命令加 --app "<desktop-dist 绝对路径>"。
3. 然后进入 <本仓库本地路径> 目录，运行安装脚本（Linux/macOS 用 bash install.sh，Windows 用 install.cmd），
   加上 --app 参数指向 desktop-dist 目录（例如 Linux 的 /opt/Kimi Code/resources/desktop-dist）。
4. 跑完执行 doctor.mjs 确认自检全部通过，最后提醒我按 Ctrl+R（macOS Cmd+R）重载客户端。
```

### 方式 B：自己在终端执行命令

```bash
# 1. 获取本仓库（若已上传 GitHub，替换为你的仓库地址；也可直接下载 ZIP 解压）
git clone https://github.com/Asks757/kimi-code-rife-pet.git
cd kimi-code-rife-pet

# 2. 运行安装脚本（会自动安装缺失的官方 panel / pet，再打补帧补丁）
# Linux 客户端不在 macOS 默认路径时，建议显式带上 --app 指向 desktop-dist：
bash install.sh --app "/opt/Kimi Code/resources/desktop-dist"

# macOS（客户端在 /Applications/Kimi Code.app 时）：
./install.sh

# Windows（在 CMD 或 PowerShell 中）：
install.cmd
```

安装完成后，**按 `Ctrl+R`（macOS 为 `Cmd+R`）重载客户端**即可看到效果。补帧龙娘约 1 秒内也会同步宠物配置，但播放器代码改动必须重载页面才会加载。

---

## 三、手动分步安装官方监控面板和 pet 插件（想一步步看清过程的用法）

如果目标机器还没装 Kimi Code Monitor 技能，手动安装步骤如下（版本对应上游 `panel 4.0.1` / `pet 1.0.0` / `skill 15.1`）：

### 1. 安装管理技能（skill）

下载技能包：

- 地址：`https://raw.githubusercontent.com/bfjnbvf/kimi-code-monitor/main/releases/skill/kcm-skill-v15.1.zip`
- 也可从上游 GitHub Release 下载同名文件：`https://github.com/bfjnbvf/kimi-code-monitor/releases/tag/v4.0.1`
- SHA-256：`b1b441b27f430812d6007a136256963a7d228ff9ebebc0b977bd42ce860a37cc`

解压到用户技能目录（压缩包内自带 `kimi-code-monitor/` 顶层目录，直接解压到 `skills/` 下即可）：

- Linux / macOS：`~/.kimi-code/skills/`（最终路径为 `~/.kimi-code/skills/kimi-code-monitor/SKILL.md`）
- Windows：`%USERPROFILE%\.kimi-code\skills\`

### 2. 用官方 `kcmctl.mjs` 安装 `panel` 和 `pet`

官方组件下载地址（`kcmctl` 会自动下载、校验 SHA-256 并安装，不需要手动下这两个 zip）：

- `panel 4.0.1`：`https://raw.githubusercontent.com/bfjnbvf/kimi-code-monitor/main/releases/panel/kcm-panel-v4.0.1.zip`
- `pet 1.0.0`：`https://raw.githubusercontent.com/bfjnbvf/kimi-code-monitor/main/releases/pet/kcm-pet-v1.0.0.zip`

执行安装：

```bash
SKILL_DIR="$HOME/.kimi-code/skills/kimi-code-monitor"

# Linux 若 run.sh 提示找不到客户端，先导出客户端主程序路径：
export KCM_RUNTIME_EXE="/opt/Kimi Code/kimi-code"

# 先装 panel（pet 依赖 panel），再装 pet；--app 传 desktop-dist 目录最稳妥
bash "$SKILL_DIR/scripts/run.sh" kcmctl.mjs install panel --app "/opt/Kimi Code/resources/desktop-dist"
bash "$SKILL_DIR/scripts/run.sh" kcmctl.mjs install pet --app "/opt/Kimi Code/resources/desktop-dist"

# 查看状态与自检
bash "$SKILL_DIR/scripts/run.sh" kcmctl.mjs status
bash "$SKILL_DIR/scripts/run.sh" doctor.mjs --app "/opt/Kimi Code/resources/desktop-dist"
```

macOS / Windows 默认路径安装时通常不需要 `--app`，直接运行 `bash <SKILL_DIR>/scripts/run.sh kcmctl.mjs install panel`（Windows 用 `scripts\run.cmd`）即可。

按 `Ctrl+R`（macOS `Cmd+R`）重载客户端后，侧栏底部会出现用量监控面板。

### 3. 装上补帧龙娘和播放器补丁

官方安装好 `panel` 和 `pet` 后，在本仓库目录运行：

```bash
# Linux 示例（已装 panel 和 pet 时也可用 --skip-official-install 跳过重查）
bash install.sh --app "/opt/Kimi Code/resources/desktop-dist"

# macOS / Windows 默认路径：
./install.sh
# 或 Windows：
install.cmd
```

脚本会自动完成：

- 把补帧图集写入宠物长期素材库（`~/.kimi-code/kcm/pets/assets/`），作为一只**独立的新宠物**「Codex龙娘·全动作补帧」登记到 `pets.json`，**不覆盖任何原有宠物**。
- 把当前选中的宠物切换为这只补帧龙娘，同步 `active.webp` 和 `config.js` 到 `desktop-dist/kcm/pet/`。
- 修改 `desktop-dist/kcm/panel-app.js` 的 3 处：
  1. 宠物图片渲染从像素化改为平滑缩放；
  2. 切帧坐标支持每行 8 格自动折行；
  3. `STATES` 中 8 组动作指向底部新增的补帧行和对应帧时长（`idle` 原封不动）。
- 写入前做语法检查，随后按官方算法重新计算 `kcm` 目录载荷哈希，刷新 `index.html` 中 `loader.js?v=...` 缓存参数（避免浏览器读到旧缓存或 `doctor` 报缓存参数不一致）。

---

## 四、日常互动怎么触发动作

| 动作 | 是否补帧 | 触发方式 |
|---|---|---|
| 工作动作 `running` | 21 帧 / 30ms | AI 思考、调用工具执行、输出回复时自动播放 |
| 完成评审 `review` | 21 帧 | 从忙碌状态刚切回待机时自动播放一小段 |
| 跳跃 `jumping` | 17 帧 / 35ms | 鼠标在她身上停留约 0.3 秒，或拖动后松手 |
| 挥手 `waving` | 13 帧 / 35ms | 按住向上拖动 |
| 左右跑 `running-left/right` | 各 29 帧 / 30ms | 按住向左或向右快速拖动 |
| 失败 `failed` | 29 帧 / 35ms | 遇到限流、离线、未授权等状态 |
| 等待 `waiting` | 21 帧 | 面板内部状态表保留（默认状态映射较少触发） |
| 待机眨眼 `idle` | 原版未补 | 无操作时播放（保留刻意停顿，补帧会让停顿变怪） |
| 鼠标视线跟随 | 原版未动 | 鼠标在宠物周围约 500px 内移动时看向鼠标方向 |

提示：30ms 一帧已接近浏览器 `setTimeout` 定时器的日常抖动量级，偶尔会有一点点节奏细微不均，属于正常现象，不是图坏了。

---

## 五、还原、更新与卸载

### 一键还原安装前的播放器和当前宠物

```bash
# 参数（--app / --dist / --kimi-home）与安装时保持一致
bash install.sh --restore --app "/opt/Kimi Code/resources/desktop-dist"
# Windows: install.cmd --restore
```

- 会用安装前自动保存的备份还原 `panel-app.js`，并刷新缓存哈希、切回之前的宠物。
- 备份位置：`~/.kimi-code/kcm/rife-pet-backup/`（只有第一次真正改动播放器时才会生成，重复运行安装脚本不会覆盖干净备份）。
- 还原后补帧素材仍保留在宠物库里，方便以后再切回来。

### 插件或客户端更新后怎么办

- **面板 / pet 插件更新或 `repair` 后**：官方可能把 `panel-app.js` 恢复为原版。补帧图集宽 1536 仍能正常加载（只是退回原版帧率），重新运行一次本安装脚本（`bash install.sh ...`）即可恢复补帧效果；即使重复跑，还原备份也仍然是最初的干净版本。
- **Kimi Code 客户端大版本更新后**：注入文件可能被清除，先运行官方恢复 `kcmctl.mjs repair --all`（或重装 `panel`），再运行一次本安装脚本，按 `Ctrl+R` / `Cmd+R` 重载。

### 官方卸载注意事项

- `kcmctl.mjs disable pet`：只关闭显示，保留素材。
- `kcmctl.mjs uninstall pet` 或 `uninstall panel`：**会删除宠物长期库 `~/.kimi-code/kcm/pets/` 里的所有已下载素材（包括这只补帧龙娘）以及运行时副本**。想保留素材请只用 `disable`，不要直接卸载。

---

## 六、常见问题

1. **`kcmctl` 下载组件失败，提示 `raw.githubusercontent.com` 连不上**
   - 官方组件从 `raw.githubusercontent.com` 下载。如果网络仅限制该域名但允许代理，给终端配置 `HTTPS_PROXY` 后再运行安装脚本即可（`install.sh` 会把环境变量传给 `kcmctl`）。
   - 安装好官方组件后，本仓库的补帧素材和脚本都在本地包内，安装补帧过程**不再访问任何外部下载地址**。

2. **重载后宠物消失了**
   - 先确认官方 `panel` 安装正常：跑 `doctor.mjs`，看 `PASS 缓存参数与载荷哈希一致` 是否通过。
   - 若刚跑过官方修复导致 `panel-app.js` 被还原，重新运行本安装脚本。

3. **非默认安装目录怎么传参**
   - 本包脚本支持 `--dist "<desktop-dist 完整路径>"` 直接指定载荷目录，优先级最高。
   - 例如 Linux 装在 `/opt/Kimi Code` 时，可传 `--dist "/opt/Kimi Code/resources/desktop-dist"`（或 `--app` 传同一路径）。

---

## 文件结构与来源说明

```text
.
├── install.sh / install.cmd        # 跨平台启动壳（自动找 node 或客户端运行时）
├── scripts/install.mjs             # 安装与 --restore 主逻辑（纯 Node 内置模块，无外部依赖）
├── assets/pet-codex-dragon-girl-rife4x.webp   # 离线 4 倍补帧图集（无损 WebP）
├── preview/running-4x.gif          # 效果预览动图
└── SHA256SUMS.txt                  # 素材校验值
```

素材与项目来源：

- 原宠物形象：`Codex龙娘·居家版`（原 ID `codex-dragon-girl--orient37`），原作者 **orient37**，来源画廊 `awesome-codex-pet`。社区素材权利归原作者所有，本仓库仅做个人桌面宠物补帧分享。
- 监控面板与宠物插件：[bfjnbvf/kimi-code-monitor](https://github.com/bfjnbvf/kimi-code-monitor)（本包未修改其上游仓库，仅在本地打播放器补丁）。
- 补帧模型：Practical-RIFE 4.25 lite（作者 hzwer 等，MIT License），使用 Hugging Face `t9749/rife-4.25-lite-onnx` 导出的 ONNX 模型离线推理生成。
