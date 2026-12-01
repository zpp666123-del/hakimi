# 哈基米 · 项目交接（HANDOFF）

> 给接手的模型：这份文档是自包含的。读完后你应该知道代码在哪、怎么跑、怎么验证、
> 怎么部署、当前改到哪一步、以及哪些坑不要重复踩。
> 最后更新：2026-12-01 15:10 (GMT+8)，对应 commit `46e9ec2`。

---

## 0. 项目是什么

纯前端「撸猫」模拟器：鼠标/触摸在猫背上滑动，毛会顺着方向倒、皮肤跟着下陷，
按住不动是捏合，滑到尾巴会甩尾。由第三方站点 `pet-the-cat.pages.dev` 逆向而来，
重品牌化后开源，部署到 GitHub Pages，并以 iframe 嵌入 `hongyuan.website` 首页。

无框架、无构建依赖、零 npm 包。核心是 **WebGL1 分层合成**：

```
shade() 阴影 → drawSkin()（drawDigits() 再 drawPalm()）→ FurContact（仅长毛猫）
→ ghost/dissolve 换猫残影 → moonlight 暗色模式
```

掌心层绘制在手指网格**之上**，这一点决定了虎口一带的很多约束。

---

## 1. 关键地址与路径

| 用途 | 地址 / 路径 |
| --- | --- |
| **GitHub 仓库** | `https://github.com/zpp666123-del/hakimi.git` |
| 仓库网页 | `https://github.com/zpp666123-del/hakimi` |
| 分支 | `main`（直接推 `HEAD`，无 PR 流程） |
| **GitHub Pages** | `https://zpp666123-del.github.io/hakimi/` |
| 嵌入站点（玩具本体） | `https://hongyuan.website/hakimi/` |
| 站点首页（含撸猫模块） | `https://hongyuan.website/` |
| 本地项目根 | `D:\2026-11-30-16-05-28\hakimi\` |
| 本地验证工作区 | `C:\Users\hwzha\WorkBuddy\2026-11-30-17-07-44\` |
| 服务器 | `ubuntu@159.75.187.240`，密钥 `~/.ssh/id_ed25519` |
| 服务器玩具目录 | `/srv/hakimi/`（`app.js` / `index.html` / `style.css` / `assets/`） |
| 服务器首页 nginx root | `/srv/hongyuan/releases/<时间戳>/`（**另一套发布流程**） |
| 工作区验收图 | `<工作区>\hakimi-home-preview\` |
| 工作区记忆日志 | `<工作区>\.workbuddy\memory\2026-12-01.md` |

> 运维信息（服务器地址、部署路径）请勿外传；交接只写路径与方式，不含密钥内容。

---

## 2. 当前 HEAD 与提交历史

`git status` 干净，HEAD = `46e9ec2`。最近提交（新→旧）：

| commit | 内容 |
| --- | --- |
| `46e9ec2` | 拇指二关节：远节往掌侧扣回，别再反弓（`straight: -12`） |
| `7a51895` | 拇指回到最初版并加关节限位；猫学会自己摆尾/甩尾/沉身 |
| `9ac2d3b` | 长毛猫：指尖那团毛别再实心铺到指甲上 |
| `5d0bcc1` | 拇指虎口：指根先钉死，别把素材里那道缝撕开 |
| `6a30ed6` | 换猫不再分两步，呼噜去掉次低频的风声 |
| `86640c7` | 手型：远端指节绕指间关节外旋，抵消素材内钩；指扇间距调匀 |
| `5519c33` | 手型：拇指外张、手指拉长变细 |
| `441ff82` | 食指静止角度从外撇改为竖直 |
| `08ade8f` | 初版（「把最初版的拇指拿回来」时以这个为准） |

当前线上三份 `app.js` 的 md5 一致：`647f2072f25f68a138c787ada3eb135f`
（本地 LF 版 / `/srv/hakimi/app.js` / GitHub Pages）。

---

## 3. 当前代码状态（**最重要**，别重复调参）

定位请 grep 关键字，行号会变。

### 3.1 拇指（用户反复调过 4 轮，约束极强）

`baseDigits[4]`（`OverheadHand` 的 IIFE 内）：

```js
{ m: [207, 473], p: [140, 415], tip: [84, 350], splay: -0.24, curl: 0.81, straight: -12 },
```

`smallHand.thumb` 抠图多边形是**初版**形状：

```js
thumb: [ [0, 320], [148, 320], [181, 376], [214, 437], [232, 465], [246, 514], [0, 514] ],
```

`poseDigits()` 里两道**只作用于 `i === 4`** 的硬限位：

```js
straight: i === 4
  ? clamp((f.straight || 0) * (Math.PI / 180), -12 * (Math.PI / 180), 0)
  : ((f.straight || 0) * Math.PI) / 180,
```

`joints` 计算里：

```js
if (i === 4) angle = clamp(angle, -0.46, 0.46);
```

`digitPoint()` 里保留**虎口防裂**修复：

```js
const gain = smooth(id === 4 ? 26 : -8, id === 4 ? 100 : 67, along);
```

**为什么是这些值（务必理解，别再往回改）**：

1. `splay: -0.432` + `straight: -10` 曾把拇指掰过掌指关节、像反关节 → 退回初版 `-0.24`。
2. 把 `straight` 归零后，拇指又变成从指尖到虎口**一条直线往后反弓** → 用户要远节在二关节
   往掌侧扣回形成 L 形折角。
3. `straight` 只在 `along > f.prox`（远端指节）生效，正是二关节开合：
   **正值越摊越反弓，负值才往掌侧扣回**。实测扫过 −16°~+12°：
   −14° 起收拢态远节左缘出现凹口、−16° 有折断感，**−12° 三态全干净**。
4. 限位 −12°~0° 是双向的：正值（反弓方向）不许走，超过 −12°（反折方向）也不许越。
5. **四指与整体手型绝对不能动** —— 用户每次都强调「只修改大拇指」。

### 3.2 长毛猫

- `longCoats = new Set(["ragdoll", "siberian", "norwegian"])`
- `FurContact.makeMargin()` 里的 `rim = 1 - smooth(2, 12, inside)`：贴皮肤轮廓 2px 保留、
  往里 12px 渐隐，防止实心毛铺到指甲上形成灰黑污渍。短毛猫不走这条路径。

### 3.3 猫的主动行为（`OverheadCat`）

- `reset()`：`this.alive = { sway, hold, phase, flick, flickDir, sink, idle, cue, cueT, wait }`
- `aliveTick(dt, petting, quiet)`：连续摸满 3 秒把 `sway` 升到 1，停手续摆 2.6 秒；
  空闲 >8 秒随机甩尾或沉身。
- `tailExtra(k)`：尾根不动、越靠尾尖摆幅越大，叠加到现有尾巴骨架。
- 摆尾周期 `period = 2.75 - 1.05 * level`，`level = clamp(0.4*load + 0.6*glide)`
  （只搭手约 2.36 秒一个来回，一直摸约 1.92 秒）。
- `move()` 的 `sink` 让身子往下塌一下。
- **`animating(dt)` 必须保留**：静止时主循环会节流掉帧，自主摆尾/甩尾/沉身全靠它算「还在动」。

### 3.4 坐标与调试开关

- art space：`artWidth = 1024`、`artHeight = 1536`；`assets/hand-slim.avif` 是 `450×720`，
  故 `sx = 1024/450`、`sy = 1536/720`。`baseDigits` / `smallHand.gaps` / `smallHand.thumb`
  都是 art 坐标。
- `?cat=<id>` **必须用来固定猫**：否则 `seatOnEdge` 会挪手，两次截图不可比。
  可用 id 见 `app.js` 里 `names` 表（`hana` 三花、`saba` 银虎斑、`ragdoll`、`siberian`、
  `norwegian`、`mugi` 橘猫…）。
- `?embed=1` 嵌入模式；`?nofringe=1` / `?noshade=1` / `?skipdigits=1` / `?skippalm=1`
  是各 scratch 目录里的临时调试开关，**不在主干代码里**，别去 grep 主干。

---

## 4. 构建与部署

### 4.1 本地

```bash
cd D:/2026-11-30-16-05-28/hakimi
node -e "new Function(require('fs').readFileSync('app.js','utf8'));console.log('OK')"   # 语法
node build-inline.js          # 生成 index.inline.html（约 979KB，被 .gitignore 忽略）
node serve.js                 # http://127.0.0.1:8899；资源走 fetch，不能用 file://
```

### 4.2 推送 GitHub（→ GitHub Pages 自动同步）

```bash
git add -A && git commit -m "..." && git push origin HEAD
```

### 4.3 部署到服务器

**必须先转 LF**（踩过坑，见 §6）：

```bash
tr -d '\r' < app.js > /tmp/hakimi-app-lf.js
scp -i ~/.ssh/id_ed25519 /tmp/hakimi-app-lf.js ubuntu@159.75.187.240:/tmp/hakimi-app.js
ssh -i ~/.ssh/id_ed25519 ubuntu@159.75.187.240 \
  "sudo install -o ubuntu -g ubuntu -m 644 /tmp/hakimi-app.js /srv/hakimi/app.js"
```

首页里若还要同步 `index.html` / `style.css` / `assets/`，用同样方式拷到 `/srv/hakimi/`。

### 4.4 校验三方一致

```bash
md5sum /tmp/hakimi-app-lf.js
ssh ... "md5sum /srv/hakimi/app.js"
curl -s "https://zpp666123-del.github.io/hakimi/app.js?v=$RANDOM$RANDOM" | md5sum
```

三者应完全相同。GitHub Pages CDN **首次常返回空文件**（`d41d8cd9...`），带随机参数重试 2~3 次。

服务器本机验站点路径要用 `-sL`（有 308 跳 https）并带 Host：

```bash
curl -sL -H 'Host: hongyuan.website' http://127.0.0.1/hakimi/app.js | md5sum
```

本机直接 `curl https://hongyuan.website` 会 TLS 握手失败（代理/schannel 环境问题），
但浏览器/CDP 渲染正常，不是站点故障。

---

## 5. 首页嵌入链路（**独立于本项目，且会被覆盖**）

首页由 `/etc/nginx/sites-enabled/hongyuan.conf` 提供，`root` 指向
`/srv/hongyuan/releases/<最新时间戳>/`，属主 `root`，由**另一套发布流程**管理。

nginx 里玩具站的映射仍在：

```
location ^~ /hakimi/ { root /srv; try_files $uri $uri/ =404; }
location = /hakimi  { return 301 /hakimi/; }
```

首页的撸猫模块是 `<section id="mo-yu">`（HTML + 内联 `<style>` + 内联挂载 `<script>`，
自包含 192 行），位于 hero 与 `#works` 之间，通过 `IntersectionObserver` 懒加载
`iframe src="/hakimi/?embed=1"`，带「全屏撸猫」「换一只」按钮，用 `postMessage`
处理 `hakimi:shuffle` / `hakimi:fullscreen`。

**2026-12-01 14:58 事故**：整站改版到 `20261201T070000Z-ink-contrast-v1423`，
换成「作品库」数据驱动列表，把 `mo-yu` 整段删了（新版 `index.html` 和 `works.json`
里 `hakimi`/`iframe` 出现次数均为 0），导致用户看到「首页怎么不显示了」。
已从上一版 `20261130T034937Z-site-previews/index.html` 切出模块、插回新版并实测恢复。

- 备份：`/srv/hongyuan/releases/20261201T070000Z-ink-contrast-v1423/index.html.bak-before-hakimi-20261201T150814Z`
- 本地副本：`<工作区>\_homefix\`（`old_index.html` / `new_index.html` / `cat_block.html` /
  `merged_index.html` / `verify_home.py`）
- 验收图：`hakimi-home-preview/19-首页撸猫模块-恢复.png`

> ⚠️ **下次整站发布会再次覆盖这个模块**。要根治，需把 `mo-yu` 加进首页源码模板，
> 或给 `works.json` 增加哈基米作品条目。这是目前最主要的遗留风险。

---

## 6. 验证工具链

本地已有服务（`run_in_background` 起的，重启会话后需重开）：

- `http://127.0.0.1:18580/` 静态服务，根目录 = 工作区，scratch 目录 `_x` / `_g` 等挂在这里
- CDP：`http://127.0.0.1:9390/json`（Chrome 远程调试端口）

工作区脚本（用法都是位置参数）：

| 脚本 | 用途 |
| --- | --- |
| `render2.py <目录> <输出前缀> <cat> <w> <h> <dpr> [extra]` | 渲染 rest/hover/press/stroke 四态，固定 `?embed=1&cat=` |
| `render_url.py <完整URL> <前缀> <cat> <w> <h> <dpr>` | 用线上 URL 渲染四态（实测 GitHub Pages / hongyuan.website） |
| `probe_angle.py <目录> <cat>` | 在 `joints` 里埋 `window.__ta` 采样拇指关节角 min/max（需 scratch 版带探针） |
| `land.py` / `rate.py` / `catch.py` / `idle.py` / `sway.py` / `diag.py` / `probe.py` | 主动行为的触发、速度、甩尾/沉身抓帧与状态轮询 |

scratch 目录约定：复制 `_x` 的 `index.html` / `style.css` / `assets`，再覆盖改过的 `app.js`，
即可单独渲染某个候选版本，互不干扰。`_g` = 最终版，`_gz` = 带角度探针的最终版。

**验收图**（`hakimi-home-preview/`，按编号即迭代顺序）：
`13` 虎口、`14` 长毛指尖、`15a` 摸够摆尾、`16` 空闲微动作、`17` 拇指回初版、
`18` 二关节往掌侧扣回、`19` 首页模块恢复。

---

## 7. 已知坑（别重复踩）

1. **CRLF/LF**：本地工作区 `app.js` 是 CRLF，git 仓库与 GitHub Pages 是 LF
   （`.gitattributes` 有 `* text=auto eol=lf`）。直接 `scp` 会让服务器 md5 与 Pages 差
   5354 字节（每行一个 `\r`）。部署前必须 `tr -d '\r'`。
2. **`-sL`**：不带 `-L` 拿到的是 308 重定向页，md5 是假值。
3. **跨页面截图不能直接 diff**：呼吸/梳毛动画相位不同，全身毛发都会差 mean≈5。
   先看四角背景是否为 0 判断布局一致，再看差异是否集中在目标区域。
4. **截图对比必须 `?cat=<id>` 固定猫**，否则 `seatOnEdge` 挪手。
5. **0.1 秒间隔连拍「抖动」是假 bug**：CDP 截图实际约 0.9 秒一帧，对约 2.4 秒周期的
   摆动产生采样混叠；`phase` 平滑单调，代码没抖。
6. **press/stroke 时手会挪到画面中部偏右**，rest 和收拢态要用不同裁切框
   （1400×910 dpr2 下：rest 拇指 `(620,960,960,1210)`；收拢态 `(1180,980,1480,1260)`）。
7. 早期废弃方案（别再试）：`destination-out` + `blur` 软化拇指切口会出黑 halo；
   掌心皮肤垫在拇指下会造成半透明幽灵；沿拇指轴做软渐变会糊到毛上。
8. 素材里拇指与掌心之间**本来就有透明虎口折痕**，`digitPoint` 的 `gain` 起点后移
   正是为了不撕开它；任何「把拇指整段转开」的改法都会让缺口回来。

---

## 8. 素材与授权

代码 MIT（见 `LICENSE`）。**画面素材不包括在内**：猫、手的照片与布料背景来自
[pet-the-cat.pages.dev](https://pet-the-cat.pages.dev/)，版权归原作者
[@zubububu](https://x.com/zubububu)。仓库公开 ≠ 授权商用或再分发。
`assets/atlas.json` 有每张图的裁切坐标，换图按同尺寸切即可。

---

## 9. 用户偏好与协作约定

- **中文沟通**。
- 改动范围极敏感：说「只修改大拇指」就真的只动拇指相关参数，四指与整体手型一个字都不能改。
- 「**绝对不可以反折**」是硬红线：任何角度、任何按压/捏合状态都不许出现超过关节限位的反关节。
- 喜欢**改前/改后对照图**，并会用手绘绿色折线/红色箭头标注期望形状 —— 先放大读懂标注方向，
  再用参数扫描 + 视觉对比定取值，不要凭推理猜方向。
- 提需求时会按「性价比」排序，优先做成本低、效果像「活物」的改动。
- 每次改完要：语法检查 → 四态/多猫视觉验收 → 验收图 → README → 重建 inline →
  commit/push → 部署 → 三方 md5 校验 → 线上实测。

---

## 10. 待办 / 未完成

1. **首页模块的持久化**（最高优先）：把 `mo-yu` 加进首页源码模板或 `works.json`，
   否则下次整站发布又会消失。用户当前只选了「恢复线上」，没选根治。
2. 早前提出但**未采纳**的候选：首次载入时猫的入场轻推、整手 `yaw` 旋转。
3. 若继续调拇指：`-13°` 是「折角更明显」的可试上限，`-14°` 起收拢态会出现凹口
   （但用户红线是绝不反折，建议维持 `-12`）。

---

## 11. 接手后的第一步清单

```bash
# 1. 拿代码
git clone https://github.com/zpp666123-del/hakimi.git
cd hakimi && git log --oneline -8

# 2. 确认线上与 HEAD 一致
curl -s "https://zpp666123-del.github.io/hakimi/app.js?v=$RANDOM" | md5sum

# 3. 本地跑起来
node serve.js            # http://127.0.0.1:8899

# 4. 改动前先读 README.md 的「实现要点」和本文 §3、§7
# 5. 验证用工作区的 render2.py / render_url.py（需本地 18580 静态服务 + 9390 CDP）
```

有疑问先查 `<工作区>\.workbuddy\memory\2026-12-01.md`，里面按时间记了每轮排查的
根因、废弃方案和实测数据。
