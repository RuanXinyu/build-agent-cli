# CLI 打包与安装系统设计

**Goal:** 为 BuildAgentCLI 提供完整的打包和安装方案：打包为 tarball 通过网站分发，用户通过 curl/PowerShell 一键安装。

**Scope:** 打包脚本、安装脚本、环境依赖检查脚本。不涉及网站搭建。

---

## 脚本目录（项目中）

所有脚本维护在 `packages/tools/src/scripts/` 下，按 tool 分目录：

```
packages/tools/src/scripts/
├── buildagentcli/          # CLI 安装编排脚本
│   ├── install.sh          # Linux/macOS 入口
│   └── install.ps1         # Windows 入口
├── nodejs/                 # Node.js 环境检查和安装
│   ├── install.sh
│   └── install.ps1
├── git/                    # Git 环境检查和安装
│   ├── install.sh
│   └── install.ps1
└── python/                 # Python 环境检查和安装
    ├── install.sh
    └── install.ps1
```

每个 tool 目录独立负责自己的环境检测和安装。

---

## 打包产物

打包脚本 `scripts/build/pack.sh` 生成 tarball：

```
buildagentcli-v<version>.tar.gz
├── cli/                          # CLI 本体
│   ├── bin/                      # 入口（run.js）
│   ├── dist/                     # 编译产物
│   ├── node_modules/             # production 依赖（预装）
│   ├── package.json
│   └── oclif.manifest.json
└── scripts/tools/
    ├── buildagentcli/
    ├── nodejs/
    ├── git/
    └── python/
```

CLI 本体预装 production 依赖，用户安装时无需联网拉 npm 包。

---

## 安装流程

### Linux / macOS

```
curl -fsSL https://xxx/install.sh | bash
```

install.sh（即 `scripts/tools/buildagentcli/install.sh`）执行：

1. 解析参数（`--version` 指定版本，默认 latest）
2. 从下载网站下载 tarball 到临时目录
3. 解压到 `~/.buildagentcli/versions/<version>/`
4. 检查 Node.js >= 18 → 无则调用 `scripts/tools/nodejs/install.sh`
5. 检查 git → 无则调用 `scripts/tools/git/install.sh`
6. 在 `cli/` 目录执行 `npm link`（创建全局 `bac` 命令）
7. 输出 `bac --version` 确认成功
8. 清理临时文件

### Windows

```
powershell -ExecutionPolicy Bypass -File install.ps1
```

install.ps1（即 `scripts/tools/buildagentcli/install.ps1`）执行：

1. 检查 git 是否安装 → 无则下载 git-for-windows 静默安装
2. 通过 git bash 执行 install.sh（共享同一套安装逻辑）

PowerShell 只负责确保 git 可用，核心逻辑委托给 install.sh。

---

## 各 tool 脚本职责

| 脚本 | 职责 |
|------|------|
| `buildagentcli/install.sh` | 下载 tarball、解压、编排依赖检查、npm link |
| `buildagentcli/install.ps1` | Windows 入口：确保 git 可用，委托 git bash 执行 install.sh |
| `nodejs/install.sh` | 检测 Node.js 版本，低于 18 则安装（Linux via 二进制下载） |
| `nodejs/install.ps1` | 检测 Node.js 版本，Windows 下下载安装 |
| `git/install.sh` | 检测 git，无则通过 apt/yum/brew 安装 |
| `git/install.ps1` | 检测 git，无则下载 git-for-windows 静默安装 |
| `python/install.sh` | 检测 Python，无则安装 |
| `python/install.ps1` | 检测 Python，无则安装 |

---

## 打包脚本

`scripts/build/pack.sh`（开发/CI 用）：

1. 读取 `packages/cli/package.json` 中的 version
2. `pnpm build` 构建所有包
3. 在 `packages/cli` 下执行 `oclif manifest` 生成 manifest
4. 创建临时目录，复制 `packages/cli/` 的 bin/、dist/、package.json
5. 在临时目录执行 `npm install --production`（安装 production 依赖）
6. 复制 `packages/tools/src/scripts/` 到临时目录的 `scripts/tools/`
7. 打包为 `buildagentcli-v<version>.tar.gz`
8. 清理临时目录

---

## 关键变量（占位，部署时替换）

```bash
BASE_URL="https://xxx"            # 下载网站地址
DOWNLOAD_URL="${BASE_URL}/builds"  # tarball 下载路径
```

版本号从 `packages/cli/package.json` 的 `version` 字段读取。

---

## 安装目标路径

```
~/.buildagentcli/
├── versions/
│   ├── 0.1.0/          # 完整安装（cli/ + scripts/）
│   └── 0.2.0/          # 新版本
└── current → versions/0.2.0/  # 符号链接（可选，供手动切换）
```

npm link 创建全局命令指向安装目录中的 cli/。安装新版本时 npm link 自动替换指向。
