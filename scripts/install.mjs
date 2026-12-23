#!/usr/bin/env node
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(HERE, "..");
const ASSET_FILE = path.join(PROJECT_ROOT, "assets", "pet-codex-dragon-girl-rife4x.webp");
const ASSET_SHA256 = "83fda959346b12f3f286dca1824b65e1822097c1649f421383d4a2c2fc8d56d8";
const PET_ID = "pet-codex-dragon-girl-rife4x";
const PET_ENTRY = {
  id: PET_ID,
  originalId: "codex-dragon-girl--orient37-rife4x-full",
  name: "Codex龙娘·全动作补帧",
  author: "orient37 (RIFE 4x)",
  source: "local-rife-interp",
  sourceUrl: "local-rife-interp",
  assetExt: "webp"
};

const NEW_STATES = {
  "running-right": { row: 14, durations: [30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 220] },
  "running-left": { row: 18, durations: [30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 220] },
  waving: { row: 22, durations: [35, 35, 35, 35, 35, 35, 35, 35, 35, 35, 35, 35, 280] },
  jumping: { row: 24, durations: [35, 35, 35, 35, 35, 35, 35, 35, 35, 35, 35, 35, 35, 35, 35, 35, 280] },
  failed: { row: 27, durations: [35, 35, 35, 35, 35, 35, 35, 35, 35, 35, 35, 35, 35, 35, 35, 35, 35, 35, 35, 35, 35, 35, 35, 35, 35, 35, 35, 35, 240] },
  waiting: { row: 31, durations: [38, 38, 37, 37, 38, 38, 37, 37, 38, 38, 37, 37, 38, 38, 37, 37, 38, 38, 37, 37, 260] },
  running: { row: 11, durations: [30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 220] },
  review: { row: 34, durations: [38, 38, 37, 37, 38, 38, 37, 37, 38, 38, 37, 37, 38, 38, 37, 37, 38, 38, 37, 37, 280] }
};

const EXCLUDED_FROM_HASH = new Set(["usage-daily.js", "usage-daily-version.js", "wallet.js", "fetch-wallet.mjs"]);

function log(msg) { console.log(msg); }
function fail(msg) { throw new Error(msg); }

function atomicWrite(file, content) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = path.join(path.dirname(file), `.rife-tmp-${process.pid}-${Math.random().toString(36).slice(2)}`);
  try {
    fs.writeFileSync(tmp, content, { mode: fs.existsSync(file) ? fs.statSync(file).mode : 0o600 });
    fs.renameSync(tmp, file);
  } catch (e) {
    fs.rmSync(tmp, { force: true });
    throw e;
  }
}

function readJson(file, fallback) {
  try { return JSON.parse(fs.readFileSync(file, "utf8")); } catch { return fallback; }
}

function sha256File(file) {
  return crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex");
}

function payloadHash(kcmDir) {
  const files = [];
  const walk = (dir, rel) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const relPath = rel ? `${rel}/${entry.name}` : entry.name;
      if (entry.isDirectory()) walk(path.join(dir, entry.name), relPath);
      else if (!EXCLUDED_FROM_HASH.has(entry.name) && relPath !== "pet" && !relPath.startsWith("pet/")) files.push(relPath);
    }
  };
  walk(kcmDir, "");
  const lines = files
    .map((rel) => `${sha256File(path.join(kcmDir, rel))}  ./${rel}`)
    .sort((a, b) => Buffer.compare(Buffer.from(a), Buffer.from(b)));
  return crypto.createHash("sha256").update(lines.map((l) => `${l}\n`).join("")).digest("hex").slice(0, 8);
}

function refreshLoaderTag(dist) {
  const indexFile = path.join(dist, "index.html");
  const kcmDir = path.join(dist, "kcm");
  if (!fs.existsSync(indexFile) || !fs.existsSync(kcmDir)) return;
  let html = fs.readFileSync(indexFile, "utf8");
  html = html.replace(/\s*<script\b[^>]*\bsrc=(["'])\/kcm\/loader\.js(?:\?[^"']*)?\1[^>]*><\/script>/g, "");
  const idx = html.indexOf("</head>");
  if (idx < 0) fail("index.html 中未找到 </head>，无法刷新脚本缓存参数");
  const hash = payloadHash(kcmDir);
  const needsNewline = idx > 0 && html[idx - 1] !== "\n";
  const tag = `      <script src="/kcm/loader.js?v=${hash}"></script>${needsNewline ? "" : "\n"}`;
  const next = html.slice(0, idx) + (needsNewline ? "\n" : "") + tag + html.slice(idx);
  atomicWrite(indexFile, next);
  log(`已刷新 loader.js 缓存参数：v=${hash}`);
}

function findDistFromApp(app) {
  if (!app) return "";
  const base = path.basename(app.replace(/[\\/]+$/, ""));
  const candidates = base === "desktop-dist"
    ? [app]
    : [
        path.join(app, "resources", "desktop-dist"),
        path.join(app, "Contents", "Resources", "desktop-dist")
      ];
  return candidates.find((c) => fs.existsSync(path.join(c, "index.html"))) || "";
}

function resolveDist(opts) {
  if (opts.dist) {
    if (!fs.existsSync(path.join(opts.dist, "index.html"))) fail(`--dist 指定的目录不是有效的 desktop-dist（缺 index.html）：${opts.dist}`);
    return path.resolve(opts.dist);
  }
  const home = os.homedir();
  const candidates = [];
  if (opts.app) candidates.push(opts.app);
  if (process.env.KIMI_CODE_APP_DIR) candidates.push(process.env.KIMI_CODE_APP_DIR);
  candidates.push(
    "/opt/Kimi Code/resources/desktop-dist",
    "/opt/kimi-code/resources/desktop-dist",
    "/Applications/Kimi Code.app/Contents/Resources/desktop-dist",
    path.join(home, "Applications/Kimi Code.app/Contents/Resources/desktop-dist"),
    path.join(process.env.LOCALAPPDATA || "", "Programs", "Kimi Code", "resources", "desktop-dist"),
    "C:\\Program Files\\Kimi Code\\resources\\desktop-dist"
  );
  for (const c of candidates) {
    if (!c) continue;
    const d = findDistFromApp(c);
    if (d) return path.resolve(d);
  }
  fail("未自动找到 Kimi Code 的 desktop-dist 目录，请用 --app 或 --dist 指定（Linux 可传 /opt/Kimi Code/resources/desktop-dist）");
}

function patchPanelApp(panelFile) {
  const original = fs.readFileSync(panelFile, "utf8");
  let s = original;

  const pixPair = "image-rendering:pixelated;image-rendering:crisp-edges;";
  if (s.includes(pixPair)) s = s.split(pixPair).join("image-rendering:auto;");
  else if (s.includes("image-rendering:pixelated;")) s = s.split("image-rendering:pixelated;").join("image-rendering:auto;");
  if (!s.includes("image-rendering:auto;")) fail("未找到宠物 image-rendering 样式声明");

  const oldPos = "el.style.backgroundPosition = `${-frame * CELL_W * scale}px ${-def.row * CELL_H * scale}px`;";
  const newPos = "el.style.backgroundPosition = `${-(frame % COLS) * CELL_W * scale}px ${-(def.row + Math.floor(frame / COLS)) * CELL_H * scale}px`;";
  if (s.includes(oldPos)) {
    s = s.replace(oldPos, newPos);
  } else if (!s.includes("frame % COLS")) {
    fail("未找到预期的 showFrame 切帧代码，面板版本可能与补丁不兼容");
  }

  for (const [key, st] of Object.entries(NEW_STATES)) {
    const escKey = key.replace(/[-]/g, "\\-");
    const re = new RegExp(`(["']?${escKey}["']?\\s*:\\s*)\\{\\s*row:\\s*\\d+,\\s*durations:\\s*\\[[^\\]]*\\]\\s*\\}`);
    const matches = s.match(new RegExp(re.source, "g")) || [];
    if (matches.length !== 1) fail(`在 STATES 中定位 ${key} 失败（匹配数 ${matches.length}），面板版本可能与补丁不兼容`);
    const val = `{ row: ${st.row}, durations: ${JSON.stringify(st.durations)} }`;
    s = s.replace(re, `$1${val}`);
  }

  return { content: s, changed: s !== original };
}

function writePanelApp(panelFile, content) {
  const tmp = path.join(path.dirname(panelFile), `.panel-app-rife-${process.pid}.js`);
  try {
    fs.writeFileSync(tmp, content, { mode: fs.statSync(panelFile).mode });
    const chk = spawnSync(process.execPath, ["--check", tmp], {
      encoding: "utf8",
      env: { ...process.env, ELECTRON_RUN_AS_NODE: "1" }
    });
    if (chk.status !== 0) fail(`patch 后语法检查失败：${chk.stderr || chk.stdout}`);
    fs.renameSync(tmp, panelFile);
  } finally {
    fs.rmSync(tmp, { force: true });
  }
}

function publishPet(dist, petsHome, config, pets) {
  const runtime = path.join(dist, "kcm", "pet");
  fs.mkdirSync(runtime, { recursive: true });
  const active = pets.find((p) => p.id === config.activeId) || null;
  const assetExt = active && active.assetExt === "png" ? "png" : "webp";

  if (config.enabled && active) {
    const src = path.join(petsHome, "assets", `${active.id}.${assetExt}`);
    if (!fs.existsSync(src)) fail(`宠物素材不存在：${src}`);
    const tmpAsset = path.join(runtime, `.active.tmp-${process.pid}.${assetExt}`);
    fs.copyFileSync(src, tmpAsset);
    fs.renameSync(tmpAsset, path.join(runtime, `active.${assetExt}`));
    fs.rmSync(path.join(runtime, assetExt === "png" ? "active.webp" : "active.png"), { force: true });
  } else {
    fs.rmSync(path.join(runtime, "active.webp"), { force: true });
    fs.rmSync(path.join(runtime, "active.png"), { force: true });
  }
  const publicConfig = {
    enabled: Boolean(config.enabled && active),
    activeId: active ? config.activeId : "",
    scale: Number.isFinite(config.scale) ? config.scale : 100,
    revision: config.revision,
    assetExt
  };
  atomicWrite(path.join(runtime, "config.js"), `window.__kcmPetConfig = ${JSON.stringify(publicConfig)};\n`);
}

function runOfficialKcm(skillDir, kimiHome, dist, runtimeExe) {
  const runSh = path.join(skillDir, "scripts", "run.sh");
  const runCmd = path.join(skillDir, "scripts", "run.cmd");
  const isWin = process.platform === "win32";
  if (!fs.existsSync(isWin ? runCmd : runSh)) {
    fail(`未找到 KCM 管理技能脚本：${isWin ? runCmd : runSh}。请先按 README 安装 kimi-code-monitor 技能，或手动装好 panel 与 pet 后再运行本脚本。`);
  }
  const env = { ...process.env };
  if (runtimeExe) env.KCM_RUNTIME_EXE = runtimeExe;

  const call = (args) => {
    const cmd = isWin ? runCmd : runSh;
    const full = isWin ? ["cmd.exe", "/d", "/s", "/c", cmd, ...args] : ["bash", cmd, ...args];
    log(`执行：${full.join(" ")}`);
    const r = spawnSync(full[0], full.slice(1), { stdio: "inherit", env });
    if (r.status !== 0) fail(`命令退出码 ${r.status}：${args.join(" ")}`);
  };

  const needPanel = !fs.existsSync(path.join(dist, "kcm", "loader.js"));
  const petManager = path.join(kimiHome, "kcm", "pet", "adapter", "pet-manager.mjs");
  const needPet = !fs.existsSync(petManager);

  if (needPanel) {
    call(["kcmctl.mjs", "install", "panel", "--app", dist]);
    if (!fs.existsSync(path.join(dist, "kcm", "loader.js"))) fail("官方 panel 安装后未生成 loader.js");
  } else {
    log("官方用量监控面板（panel）已存在，保留现有面板文件与配置");
  }

  if (needPet) {
    call(["kcmctl.mjs", "install", "pet", "--app", dist]);
    if (!fs.existsSync(petManager)) fail("官方 pet 插件安装后未找到 pet-manager.mjs");
  } else {
    log("官方桌面宠物插件（pet）已存在，保留适配器");
  }

  call(["kcmctl.mjs", "enable", "pet", "--app", dist]);
}

function install(opts) {
  const kimiHome = path.resolve(opts.kimiHome || process.env.KIMI_CODE_HOME || path.join(os.homedir(), ".kimi-code"));
  const dist = resolveDist(opts);
  const petsHome = path.join(kimiHome, "kcm", "pets");
  log(`目标 desktop-dist：${dist}`);
  log(`KIMI_CODE_HOME：${kimiHome}`);

  const runtimeExe = process.env.KCM_RUNTIME_EXE || (process.env.ELECTRON_RUN_AS_NODE ? process.execPath : "");

  if (opts.restore) {
    const rootBak = path.join(kimiHome, "kcm", "rife-pet-backup");
    const pointer = readJson(path.join(rootBak, "latest.json"), null);
    if (!pointer || !pointer.dir || !fs.existsSync(pointer.dir)) fail("没有找到可还原的备份（rife-pet-backup/latest.json）");
    const bDir = pointer.dir;
    const panelFile = path.join(dist, "kcm", "panel-app.js");
    const bakPanel = path.join(bDir, "panel-app.js");
    if (fs.existsSync(bakPanel)) {
      atomicWrite(panelFile, fs.readFileSync(bakPanel));
      refreshLoaderTag(dist);
      log(`已从备份还原 panel-app.js：${bDir}`);
    }
    const bakCfg = readJson(path.join(bDir, "config.json"), null);
    const curPets = readJson(path.join(petsHome, "pets.json"), []);
    const curCfg = readJson(path.join(petsHome, "config.json"), {});
    let nextCfg;
    if (bakCfg) {
      const targetPet = bakCfg.activeId ? curPets.find((p) => p.id === bakCfg.activeId) : null;
      const ext = targetPet && targetPet.assetExt === "png" ? "png" : "webp";
      const stillThere = Boolean(targetPet && fs.existsSync(path.join(petsHome, "assets", `${targetPet.id}.${ext}`)));
      nextCfg = {
        enabled: stillThere ? bakCfg.enabled !== false : false,
        activeId: stillThere ? bakCfg.activeId : "",
        scale: Number.isFinite(curCfg.scale) ? curCfg.scale : (bakCfg.scale || 100),
        revision: Math.max(Date.now(), (curCfg.revision || 0) + 1)
      };
    } else {
      nextCfg = { enabled: false, activeId: "", scale: curCfg.scale || 100, revision: Date.now() };
    }
    atomicWrite(path.join(petsHome, "config.json"), JSON.stringify(nextCfg, null, 2) + "\n");
    publishPet(dist, petsHome, nextCfg, curPets);
    log("已还原安装前的宠物选择（补帧素材仍保留在宠物库中，可手动切换）");
    log("完成！请在 Kimi Code 客户端按重载快捷键（Windows/Linux Ctrl+R，macOS Cmd+R）。");
    return;
  }

  if (!fs.existsSync(ASSET_FILE)) fail(`缺少素材文件：${ASSET_FILE}`);
  const digest = sha256File(ASSET_FILE);
  if (digest !== ASSET_SHA256) fail(`素材 SHA-256 校验失败：${digest}`);

  if (!opts.skipOfficialInstall) {
    const skillDir = path.resolve(opts.skillDir || path.join(kimiHome, "skills", "kimi-code-monitor"));
    runOfficialKcm(skillDir, kimiHome, dist, runtimeExe);
  }

  const panelFile = path.join(dist, "kcm", "panel-app.js");
  if (!fs.existsSync(panelFile)) fail(`未找到 ${panelFile}，官方 panel 尚未正确安装`);

  const built = patchPanelApp(panelFile);
  if (built.changed) {
    const bRoot = path.join(kimiHome, "kcm", "rife-pet-backup");
    const bDir = path.join(bRoot, new Date().toISOString().replace(/[:.]/g, "-"));
    fs.mkdirSync(bDir, { recursive: true });
    fs.copyFileSync(panelFile, path.join(bDir, "panel-app.js"));
    for (const f of ["config.json", "pets.json"]) {
      const src = path.join(petsHome, f);
      if (fs.existsSync(src)) fs.copyFileSync(src, path.join(bDir, f));
    }
    atomicWrite(path.join(bRoot, "latest.json"), JSON.stringify({ dir: bDir, createdAt: Date.now() }, null, 2) + "\n");
    log(`已备份当前播放器与宠物配置到：${bDir}`);
    writePanelApp(panelFile, built.content);
    log("已更新 panel-app.js（平滑缩放 + 8 列自动折行 + 8 组 4 倍补帧动作表）");
  } else {
    log("panel-app.js 已是目标补丁状态，跳过写入并保留原有还原备份");
  }
  refreshLoaderTag(dist);

  fs.mkdirSync(path.join(petsHome, "assets"), { recursive: true });
  atomicWrite(path.join(petsHome, "assets", `${PET_ID}.webp`), fs.readFileSync(ASSET_FILE));

  const petsJsonPath = path.join(petsHome, "pets.json");
  const prevPets = readJson(petsJsonPath, []);
  const list = Array.isArray(prevPets) ? prevPets.filter((p) => p && p.id !== PET_ID) : [];
  list.push({ ...PET_ENTRY, addedAt: Date.now() });
  atomicWrite(petsJsonPath, JSON.stringify(list, null, 2) + "\n");

  const cfgPath = path.join(petsHome, "config.json");
  const prevCfg = readJson(cfgPath, {});
  const cfg = {
    enabled: true,
    activeId: PET_ID,
    scale: Number.isFinite(prevCfg.scale) ? prevCfg.scale : 100,
    revision: Math.max(Date.now(), (prevCfg.revision || 0) + 1)
  };
  atomicWrite(cfgPath, JSON.stringify(cfg, null, 2) + "\n");
  publishPet(dist, petsHome, cfg, list);

  log("");
  log("安装完成！当前宠物已切换为「Codex龙娘·全动作补帧」。");
  log("请在 Kimi Code 客户端按重载快捷键（Windows/Linux Ctrl+R，macOS Cmd+R）生效。");
  log("如需还原：重新运行本脚本并加 --restore 参数。");
}

function parseArgs(argv) {
  const opts = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--app") opts.app = argv[++i];
    else if (a === "--dist") opts.dist = argv[++i];
    else if (a === "--kimi-home") opts.kimiHome = argv[++i];
    else if (a === "--skill-dir") opts.skillDir = argv[++i];
    else if (a === "--restore") opts.restore = true;
    else if (a === "--skip-official-install") opts.skipOfficialInstall = true;
    else if (a === "--help" || a === "-h") {
      console.log(`用法：
  bash install.sh [--app <客户端目录或desktop-dist>] [--dist <desktop-dist>] [--skill-dir <KCM技能目录>]
  bash install.sh --restore   # 还原补丁前的播放器与当前宠物

选项：
  --app <路径>                 Kimi Code 客户端目录，或直接传 desktop-dist 路径
  --dist <路径>                直接指定 desktop-dist 目录（优先级最高）
  --kimi-home <路径>           指定 KIMI_CODE_HOME（默认 ~/.kimi-code）
  --skill-dir <路径>           指定 kimi-code-monitor 技能目录（用于未安装 panel/pet 时自动调用 kcmctl）
  --skip-official-install      跳过官方 panel/pet 安装检查（确认两者已装好时可用）
  --restore                    使用最近一次的备份还原`);
      process.exit(0);
    } else {
      fail(`未知参数：${a}（用 --help 查看帮助）`);
    }
  }
  return opts;
}

try {
  install(parseArgs(process.argv.slice(2)));
} catch (e) {
  console.error(`错误：${e.message || e}`);
  process.exit(1);
}
