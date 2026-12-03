---
slug: 17-ai-tools-unified-workbench
title: 17 款主流 AI 编程与对话工具统一管理工作台全景指南
description: 全面盘点定途（Dingtu）工作台原生支持的 17 款 AI 应用矩阵，覆盖 10 款编程 IDE/CLI、3 款任务桌面应用与 4 款对话网页容器的接入与隔离能力。
keywords: 17 款 AI 工具工作台, AI 编程工作台, Antigravity, Cursor, Windsurf, Manus, Claude Desktop, 定途 Dingtu
category: 全景能力
date: 2026-12-03
ogImage: /assets/desktop-17-ai-plaza.png
faqs:
  - q: 定途 2.0 桌面工作台原生支持哪 17 款 AI 应用？
    a: 包含 10 款编程 IDE 与 CLI（Antigravity、Codex CLI、Codex Desktop、GitHub Copilot、Windsurf、Kiro、Cursor、Grok CLI、Claude Code、Gemini CLI）、3 款任务与桌面应用（Claude Desktop、Meta Muse、Manus），以及 4 款网页对话容器（ChatGPT、Claude Web、Gemini、Grok）。
  - q: 必须全部使用这 17 款才能装定途吗？
    a: 不需要。你可以在「应用广场」中按需扫描检测本机已安装的工具，只把常用工具固定到左侧常驻导航栏。
  - q: 如果我已经有自己的网络工具，只用工作台统一管理这 17 款 AI 可以吗？
    a: 可以。工作台支持切换至「自有网络（own_network）」模式，也可以配合独立本地端口 127.0.0.1:17899 使用。
---

> **核心结论**：定途（Dingtu）2.0 通过统一应用注册表（`assistant-catalog.js`），将 **10 款 AI 编程 IDE/CLI、3 款任务与桌面容器、4 款网页对话容器** 收拢到一个控制面内，实现一站式安装检测、账号接管、多开隔离、配额查询与进程生命周期管理。

## 一、为什么需要统一的 AI 工具工作台？

一名现代开发者或效率工作者每天常用的 AI 工具往往跨越了 3 种完全不同的软件形态：
1. 跑在终端里的 **CLI Agent**（需要环境变量隔离与 JSONL 用量读取）；
2. 装在桌面上的 **AI 编程 IDE 与任务客户端**（需要配置目录、SQLite 或进程生命周期控制）；
3. 跑在浏览器里的 **网页版大模型与自主任务平台**（需要持久化 Cookie 与跨账号会话隔离）。

工具分散带来的直接成本是：启动入口混乱、账号状态割裂、切换耗时、端口与网络策略互相打架。

![定途 2.0 应用广场全收录 17 款 AI 应用与容器](/assets/desktop-17-ai-plaza.png)

## 二、17 款 AI 应用完整覆盖矩阵

定途工作台对每款应用并非简单的快捷方式跳转，而是分别实现了针对性的适配与隔离逻辑：

| 分类 | `appId` | 应用名称 | 原生接入与隔离能力 |
| --- | --- | --- | --- |
| **编程 IDE / CLI（10 款）** | `antigravity` | **Antigravity** | 桌面应用启动 + 本地凭据导入/无缝切换 + 额度查询 + 多开 |
| **编程 IDE / CLI** | `codex` | **Codex CLI** | `CODEX_HOME` 多开 + OAuth/Token 接管 + 配额监控 + 本地 JSONL 用量统计 |
| **编程 IDE / CLI** | `codex-desktop` | **Codex Desktop** | MSIX / 桌面客户端协同启动与统一进程关闭控制 |
| **编程 IDE / CLI** | `copilot` | **GitHub Copilot** | GitHub Device Flow 授权 + 配额实时同步 |
| **编程 IDE / CLI** | `windsurf` | **Windsurf** | 桌面 IDE 独立 `--user-data-dir` 多开与代理协同 |
| **编程 IDE / CLI** | `kiro` | **Kiro** | 桌面应用 + Token 导入/刷新与多实例运行 |
| **编程 IDE / CLI** | `cursor` | **Cursor** | 桌面 IDE 多开隔离 + 本机 SQLite/凭据切号与配额检查 |
| **编程 IDE / CLI** | `grok-cli` | **Grok CLI** | `GROK_HOME` 独立目录多开与环境变量注入 |
| **编程 IDE / CLI** | `claude-code` | **Claude Code** | `CLAUDE_CONFIG_DIR` 多开 + 额度同步 + 本地会话用量统计 |
| **编程 IDE / CLI** | `gemini-cli` | **Gemini CLI** | `GEMINI_CLI_HOME` 多开 + OAuth 授权与额度监控 |
| **任务与桌面容器（3 款）** | `claude-desktop` | **Claude Desktop** | 桌面客户端本机启动管理与受控网络链路衔接 |
| **任务与桌面容器** | `metamuse` | **Meta Muse** | `muse.ai` 独立应用壳层多实例 + 自动会话捕获 |
| **任务与桌面容器** | `manus` | **Manus** | `manus.im` 独立应用壳层多实例 + 持久化会话隔离 |
| **对话网页容器（4 款）** | `chatgpt` | **ChatGPT** | `chatgpt.com` 多账号容器并行 + 分区持久化登录态 |
| **对话网页容器** | `claude` | **Claude Web** | `claude.ai` 多账号容器并行 + 分区持久化登录态 |
| **对话网页容器** | `gemini-web` | **Gemini** | `gemini.google.com` 多账号容器并行 |
| **对话网页容器** | `grok` | **Grok** | `grok.com` 多账号容器并行 |

## 三、从「应用广场」到日常高频工作流

1. **一键本机扫描与导入**：打开工作台「应用广场」，自动识别电脑上已经安装好的 IDE/CLI，省去手动配路径的麻烦。
2. **自定义左侧常驻导航**：只把你每天高频使用的 3–5 款核心工具固定在左侧栏，保持工作区干净克制。
3. **统一进程控制与本地用量汇总**：在工作台关闭实例或查看会话统计时，支持统一回收对应进程并聚合各工具的脱敏 Token 消耗。
4. **移动伴侣端延伸**：搭配基于原生 Kotlin + Jetpack Compose 构建的 **Android 端**，可在手机端按应用勾选接管对应的移动端 AI 应用与浏览器，并同步查看 7/30/90 天团队与个人用量。
