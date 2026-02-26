# TOOLS.md - 环境信息

## 服务器

### UShudi（主力生产环境）
- Host: 38.55.133.19
- OS: Ubuntu, Linux 6.8.0
- RAM: 8GB
- Disk: 49GB
- User: root
- OpenClaw: 2026.2.19

### 相关服务器
- HKhudi: root@45.207.220.82（备用，待恢复）
- 阿里云: root@47.95.68.73
- HF Space: https://zhangyu0806-ziyu-openclaw-ai.hf.space（云端备用）

## API Keys

- Brave Search: BSA_hZA8YL1CBB6Qp4fSeeTTeXgG2dz（免费版2000次/月，每秒1次，search_lang用zh-hans）
- Notion: ntn_r45338679561azupiln06Z3gxyPM1GURgOSSUKrHEhCg24
- GitHub PAT: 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（Fine-grained，含Administration/Contents/Issues/Pages权限）

## 模型

- 主力: kiro/claude-opus-4-6-20260206（支持vision）
- Fallback 1: kiro/claude-sonnet-4-6
- Fallback 2: zai/glm-4.7（⚠️ 无vision能力，不要用它处理图片）

## 同步机制

- workspace 通过 git 自动同步到 GitHub（cron 每5分钟）
- 子宇在本地 Obsidian 实时看到更新
- 改了文件就会自动推送，不需要手动 push

## 备份规则

- 收到token/密钥 → 第一时间写入本文件 → 立刻 git push
- 重要工作完成后 → 确认 git commit + push
- 重启/config变更前 → 先备份重要文件

---

Add whatever helps you do your job. This is your cheat sheet.
