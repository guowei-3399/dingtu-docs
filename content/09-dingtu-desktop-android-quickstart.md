---
slug: dingtu-desktop-android-quickstart
title: 定途双端快速上手指南：桌面端 2.0 与 Android 随身伴侣配置教程
description: 10 分钟完成定途（Dingtu）桌面端（Windows/macOS）与 Android 原生客户端的下载安装、PKCE 授权登录、17 款 AI 工具一键接管、多账号导入与移动端按应用分流设置。
keywords: 定途教程, Dingtu 快速上手, 定途桌面端配置, 定途 Android 分流, 127.0.0.1:17899, 定途 Dingtu
category: 上手教程
date: 2026-12-03
ogImage: /assets/android-phone-connect-dark.png
faqs:
  - q: 新手应该下载 GitHub 开源版还是官网正式发行版？
    a: 如果你想审计源码、二次开发，或者只需要多账号切换、目录多开与基础本地代理（127.0.0.1:17899），GitHub Releases 的开源版即可满足；如果你希望直接获得一键可用的专属独立出口、Windows strong_tun 按进程强接管与浏览器环境指纹自检，推荐在官网下载正式完整版。
  - q: 桌面端启动后，本机其他不需要走工作台的软件会被影响吗？
    a: 不会。基础模式下工作台仅在 127.0.0.1:17899 提供受控入口，或者在「自有网络」模式下完全不接管系统流量；完整版开启 strong_tun 后也默认仅按白名单接管工作台内的受管 AI 进程。
  - q: Android 客户端支持只让特定 AI App 走隧道吗？
    a: 支持。Android 端内置「按应用分流」清单，可精准勾选目标 AI 应用与浏览器（并支持自动伴随 Google 服务），其余国内日常 App 保持直连。
---

> **核心结论**：定途（Dingtu）将复杂的多账号隔离与受控链路封装为开箱即用的双端界面——桌面端 5 分钟完成账号导入与 17 款 AI 接管，Android 端 3 分钟完成按应用分流配置。

## 一、获取客户端（两套渠道按需选择）

1. **官网正式完整版**（推荐日常高频生产使用，含完整 `strong_tun`、环境指纹自检与官方出口）：
   👉 前往 [https://dingtu.noyapi.cn/download](https://dingtu.noyapi.cn/download?utm_source=docs&utm_medium=seo_guide&utm_campaign=docs_v1) 下载对应系统安装包并核对页面提供的 SHA-256 校验值。
2. **GitHub 开源学习交流版**（MIT 协议，适合源码审计与纯本地多账号/多开）：
   👉 前往 [GitHub Releases](https://github.com/guowei-3399/dingtu-client/releases) 下载桌面便携包或 Android APK。
3. **免安装网页功能体验**：
   👉 直接访问 [https://dingtu.noyapi.cn/demo](https://dingtu.noyapi.cn/demo?utm_source=docs&utm_medium=seo_guide&utm_campaign=docs_v1) 无需登录即可交互预览工作台全部核心界面。

## 二、桌面端 2.0 四步快速上手

### 第一步：OAuth2 PKCE 授权登录
打开定途桌面端，点击「授权登录」跳转官网授权页完成一次授权（`OAuth2 PKCE`），授权凭据将加密写入系统原生凭据管理器，顶部实时显示账户状态与剩余可用流量。

### 第二步：选择运行模式
在总览页顶部根据自己的需求选择模式：
- **基础代理（`safe_tunnel`）**：监听 `127.0.0.1:17899`，自动协同工作台启动的 AI 工具；
- **强代理 TUN（`strong_tun`，完整版专属）**：通过 UAC 受控提权拉起 `dingtu-tun0`，对工作台内 AI 与浏览器进程执行底层强接管；
- **自有网络（`own_network`）**：如果你本机已有稳定网络方案，只使用定途的多账号切号、额度监控与多开隔离。

### 第三步：在「应用广场」扫描并导入 AI 账号
1. 点击左侧 **「应用广场」**，浏览全部 17 款内置支持的 AI 工具，把常用工具固定到左侧边栏；
2. 点击 **「一键导入本机已登录账号」**（或导入 Token / JSON / 扫描 2FA TOTP 二维码），工作台会自动显示各账号的 **5h 额度** 与 **Weekly 周额度**；
3. 为不同账号填写清晰备注与分组标签。

### 第四步：开启并行多开与独立容器
进入 **「应用多开」** 页签：
- 为 `Claude Code`、`Codex CLI`、`Gemini CLI` 选择不同账号分别打开终端实例；
- 为 `ChatGPT`、`Claude Web`、`Manus` 选择「安全容器」或「隔离 Chrome / Edge」，实现多个账号长期在线不串号。

## 三、Android 移动端随身伴侣配置（`API 26+`）

![Android 端暗色连接主页与按应用分流](/assets/android-phone-connect-dark.png)

1. 安装并打开定途 Android 应用（原生 Kotlin + Jetpack Compose 构建），完成 PKCE 授权登录；
2. 在连接页切换到 **「按应用分流」**（推荐），进入应用清单勾选需要受控访问的移动端 AI App（如 ChatGPT、Claude、Gemini、Chrome 等，可根据提示一键联动勾选伴随的 Google 基础服务）；

![Android 端按应用分流勾选列表](/assets/android-per-app-routing.png)

3. 回到主页点击一键连接（首次授权系统 `VpnService` 弹窗点击允许即可）；
4. 随时可在底部 **「用量与工单」** 页查看近 7 / 30 / 90 天脱敏 AI 用量汇总，遇到问题可直接从手机端发起工单。
