---
slug: open-source-vs-full-edition-comparison
title: 定途开源学习版与官网完整版功能对比及选型指南
description: 透明对比定途（Dingtu）GitHub MIT 开源学习交流版（Desktop v0.2.2 / Android v0.1.0）与官网完整发行版的具体功能差异、已剥离模块清单及适用人群建议。
keywords: 定途开源版 vs 完整版, dingtu-client MIT, strong_tun 区别, AI 工作台选型, 定途 Dingtu
category: 版本与选型
date: 2026-12-03
ogImage: /assets/launch-slogan-v1.png
faqs:
  - q: 定途 GitHub 开源版有没有功能阉割核心的多账号或 17 款 AI 接入？
    a: 完全没有。17 款 AI 应用注册表、多账号原子切换、CLI/IDE/Web 三层并发多开隔离、5h/周额度看板、定时唤醒、本地 RFC 6238 TOTP 与 OS 原生钥匙串存储全部 100% 完整保留在开源仓中。
  - q: 为什么开源版剥离了 strong_tun 和 CDP 浏览器指纹模块？
    a: 为严格遵守开源安全边界并明确开源学习版与生产完整版的界线，仓库按公开提交规范精确剥离了涉及系统 UAC 提权、底层虚拟网卡中继、CDP 0ms 指纹注入与严格路由锁的模块。
  - q: 开源版后续可以直接平滑升级或对比体验官网完整版吗？
    a: 可以。两者共享一致的工作台交互架构、OAuth2 PKCE 授权流与 Ed25519 验签机制，用户随时可通过官网 demo 预览或下载正式版体验完整增强功能。
---

> **核心结论**：定途采用透明清晰的 **Open-Core（开放核心）** 模式——**GitHub MIT 开源版**完整提供工作台生产力底座（17 款 AI、多账号切换、多开隔离、额度看板、TOTP 与基础联通），**官网完整发行版**在此基础上叠加系统级提权按进程强代理（`strong_tun`）、全维环境指纹一致性加强与官方专属出口服务。

## 一、全维度功能对照表

以下对照严格基于当前开源仓（桌面端 `v0.2.2` / Android 端 `v0.1.0`）与官网正式发行版实际能力整理：

| 能力维度 | GitHub 开源学习交流版 (`MIT`) | 官网正式完整版 (`dingtu.noyapi.cn`) |
| --- | --- | --- |
| **OAuth2 PKCE + Ed25519 验签与 10m 租约续期** | 完整保留（含系统安全存储） | 完整保留 |
| **17 款 AI Agent 注册表与一键扫描导入** | 完整保留 | 完整保留 |
| **多账号原子切号、备份快照与读回自愈** | 完整保留 | 完整保留 |
| **5h 窗口 & 周额度对比看板 + `wakeup-scheduler`** | 完整保留 | 完整保留 |
| **本地加密 RFC 6238 2FA TOTP 与迁移二维码** | 完整保留 | 完整保留 |
| **CLI (`CLAUDE_CONFIG_DIR` / `CODEX_HOME` 等) 多开** | 完整保留 | 完整保留 |
| **桌面 IDE 副实例独立 `--user-data-dir` 多开** | 完整保留 | 完整保留 |
| **网页 AI `persist:` 分区 & 隔离 Chrome / Edge** | 完整保留（含 Clean UA 与端口扫描防护） | 完整保留 + 叠加底层指纹一致化 |
| **桌面端数据面网络模式** | 两态：`safe_tunnel` (`127.0.0.1:17899`) / `own_network` | 三态：新增 **`strong_tun`** 内核按进程强接管 |
| **Windows UAC 提权与 `dingtu-tun0` 零停机热中继** | **已剥离**（免管理员权限直接运行与学习） | **完整内置**（`tun-privilege` + `loopback-relay`） |
| **CDP 0ms 浏览器指纹、时区/语言/DNS/WebRTC 防护** | **已剥离** | **完整内置**（含一键「环境指纹自检」全绿校验） |
| **Android `VpnService` + `libbox.aar`** | 基础按应用 / 全局 TUN + 基础连通性探测 | 完整 `strict_route` + QUIC 阻断 + 时区/DoH 深度审计 |
| **随仓开源单元测试与源码审计** | 334 项桌面单测 + 37 项 Android 单测完全公开 | 基于同源架构持续构建发布 |

## 二、开源版精确剥离的模块清单（源码级透明）

在 GitHub 仓库的 `README.md` 与 `README.en.md` 中，已明确列出被剥离的模块范围，方便安全审计者与开发者核对：

- **桌面端 (`desktop/`)**：`tun-privilege.mjs`、`loopback-relay.mjs`、`anti-detect-fingerprint.mjs`、`strong_tun` / `dingtu-tun0` 控制开关与提权弹窗、`--host-resolver-rules` / `disable_non_proxied_udp` / `TZ`/`--lang` 覆写以及 `browser.fingerprintCheck`「环境指纹自检」控件。
- **Android 端 (`android/`)**：`AndroidLibboxConfigBuilder` 中的 `strict_route: true`、`route.rules` 的 `quic` 强制拒绝规则，以及 `ExitSelfCheckService` 中的系统时区一致性风控比对与深度 DoH 延时审计卡片。

## 三、如何根据自身场景选型？

### 选择 GitHub 开源版，如果你：
- 希望在本地审计每一行安全存储、IPC 边界与切号代码（MIT 协议）；
- 本机已有稳定的网络环境（开启 `own_network` 模式），核心刚需是 **统一管理 17 款 AI、多账号原子切号、CLI/IDE/Web 多开与看 5h/周额度**；
- 希望基于 Electron + `sing-box` + Kotlin Compose 做二次开发或自定义新的 AI 工具适配器。
👉 [前往 GitHub 仓库查看源码与 Releases](https://github.com/guowei-3399/dingtu-client)

### 选择官网完整版，如果你：
- 需要开箱即用的 **专属独立出口 + 专属备用出口接管**，避免多号共用杂乱出口触发风控；
- 希望在 Windows 上通过 **按进程 `strong_tun`（`dingtu-tun0`）** 彻底隔离 AI 进程流量而不干扰本机其他软件；
- 需要 **CDP 0ms 浏览器指纹、时区/语言/WebRTC/DNS 全栈一致化对齐** 与上线前「一键环境指纹自检」；
- 需要为团队成员分配独立子账号出口并追踪 7/30/90 天脱敏 AI 用量。
👉 [前往官网下载正式完整版](https://dingtu.noyapi.cn/download?utm_source=docs&utm_medium=seo_guide&utm_campaign=docs_v1) ｜ [查看套餐与早鸟活动](https://dingtu.noyapi.cn/pricing?utm_source=docs&utm_medium=seo_guide&utm_campaign=docs_v1)
