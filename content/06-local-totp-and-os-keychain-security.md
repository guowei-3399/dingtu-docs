---
slug: local-totp-and-os-keychain-security
title: AI 多账号凭据安全：OS 原生密钥库、原子切号与本地加密 2FA TOTP
description: 全面拆解定途（Dingtu）客户端如何将 AI 账号 Token、Refresh Token 与 RFC 6238 TOTP 密钥存入 Windows Credential Manager / macOS Keychain / Linux Secret Service / Android Keystore，并实现受限 IPC 隔离。
keywords: OS Keychain 密钥库, 本地 TOTP 验证器, AI 账号安全存储, Ed25519 验签, OAuth2 PKCE, 定途 Dingtu
category: 安全与存储
date: 2026-12-03
ogImage: /assets/desktop-overview.png
faqs:
  - q: 定途会把导入的 AI 账号 Token 或 2FA TOTP 密钥上传到云端吗？
    a: 不会。本地导入的第三方 AI 账号凭据与 RFC 6238 TOTP 密钥只写入操作系统原生安全存储（Windows Credential Manager / macOS Keychain / Linux Secret Service / Android Keystore），不以明文暴露给前端页面，更不会上传远端服务器。
  - q: 什么是客户端配置信封的 Ed25519 公钥验签？
    a: 服务端签发的连接配置必须附带 Ed25519 数字签名。客户端内置公开验证公钥（不含任何私钥），在启动隧道前本地离线核验签名与有效期，并校验无非法直连回退规则后才允许生效。
  - q: 为什么工作台要支持直接扫描 2FA TOTP 迁移二维码？
    a: 许多 AI 服务启用了两步验证。定途本地加密存储 TOTP 密钥并支持迁移二维码导入，切号或重新授权时无需反复切回手机找动态验证码。
---

> **核心结论**：多账号管理工具的核心生命线是凭据安全。定途（Dingtu）采用 **「操作系统原生钥匙串落盘 + 受限 IPC 隔离（渲染层零明文） + 切号前快照校验 + 本地 RFC 6238 加密 TOTP」** 四重安全架构，并在 GitHub 开源核心代码接受公开审计。

## 一、普通多号管理方式的安全盲区

很多开发者为了图省事，习惯把多个账号的 API Token、Session Cookie 或两步验证（2FA）恢复码直接保存为桌面上的明文 `.json` / `.txt` 文件，甚至上传到非加密网盘。这种做法存在明显隐患：

1. **任意本机脚本可读**：明文文件一旦存在用户目录下，任何第三方插件或恶意进程都能轻松扫走；
2. **渲染层漏洞扩大攻击面**：如果桌面软件把 Token 直接传给前端网页渲染，一旦发生脚本注入即可泄露所有凭据；
3. **手动切号极易破坏登录态**：直接覆写配置文件如果中途中断，原账号和目标账号可能同时失效。

## 二、定途的五道本地与链路安全防线

### 1. OS 原生安全存储（全平台覆盖）

定途桌面端（`desktop/native/`）与移动端分别对接各操作系统的原生安全存储，不自造弱加密文本：

| 平台 | 底层安全存储机制 | 保护对象 |
| --- | --- | --- |
| **Windows** | Windows Credential Manager（凭据管理器） | 登录授权 Token、AI 账号凭据、本地 TOTP 密钥 |
| **macOS** | macOS Keychain（钥匙串访问） | 登录授权 Token、AI 账号凭据、本地 TOTP 密钥 |
| **Linux** | Secret Service / 系统密钥环 | 登录授权 Token、AI 账号凭据、本地 TOTP 密钥 |
| **Android** | Android Keystore 系统硬件/系统密钥库 | PKCE Access / Refresh Token |

### 2. 受限 IPC 边界（`desktop-ipc.mjs`）

在 Electron 架构下，负责呈现 UI 的渲染进程与负责系统调用的主进程严格隔离：
- 所有凭据导入（一键扫描本机、OAuth、Token、JSON 批量导入）、切号写入与 TOTP 生成全部在 **主进程** 完成；
- 渲染层只能调用受限 IPC 动作，获取经过脱敏的账号显示名称、分级标签和剩余配额数据，**永远拿不到明文 Refresh Token 或私钥**。

### 3. 切号前备份快照与自愈读回确认

执行原子切号时，主进程先将旧凭据做备份快照，再完成目标写入并立即读回比对身份元数据（如 `authMeta` 核验）。一旦发现写入异常，立刻自动恢复快照，防止并发冲突导致账号状态损坏。

### 4. 本地加密 2FA TOTP 与迁移二维码支持

工作台内置符合 **RFC 6238** 标准的本地 TOTP 生成器（`totp-qr.js`）：
- 支持直接扫描标准 `otpauth://` 二维码或迁移二维码批量导入；
- 密钥加密保存在 OS 原生存储内，在安全上下文中实时生成 6 位动态验证码，省去频繁掏手机查验的繁琐步骤。

### 5. OAuth2 PKCE + Ed25519 签名配置验签

客户端与控制面交互采用无固定密钥的 **OAuth2 PKCE** 授权流；生产配置信封内置 **Ed25519 公钥离线验签**（`production-trust.json` 仅含公钥不含私钥 `d`）以及单调时钟平滑续租机制，确保只执行经过合法签发的受控连接配置。
