## 变更说明

<!-- 这个 PR 做了什么、为什么？关联 Issue：# -->

## 门禁与测试

- [ ] `pnpm run check` 通过（lint → typecheck → test → test:contract → build）
- [ ] 若仓库级门禁因无关既有阻塞失败：已对改动 workspace 运行包级 lint / typecheck / test / test:contract / build，并在下方如实说明
- [ ] 新增/修改行为有对应测试；涉及密钥、隐私数据、删除/备份边界的改动有负向测试

实际执行过的验证（如实填写，不要写未执行的检查）：

```text
命令 / 环境 / 结果：
```

未执行的验证（如 Docker 冒烟、Firefox/Safari/Edge 实机、NVDA/VoiceOver、真实外部 AI Provider）：

```text
逐项列出，并说明计划由谁在何时执行：
```

## 契约检查

- [ ] 未修改 `packages/contracts/`（或附已批准的 CCR 编号：____）
- [ ] 共享 DTO 来自 `packages/contract-client/` 生成，未手写语义重复 DTO

## 隐私与安全检查

- [ ] 无 API Key、`.env*`、个人数据、缓存或构建产物进入提交
- [ ] 未新增遥测 / 分析脚本 / 隐式外发请求
- [ ] 涉及数据存储或发送行为的改动，已同步核对 `/privacy` 页数据矩阵与 SECURITY.md

## 提交纪律

- [ ] 提交信息符合 Conventional Commits
- [ ] 契约改动 / 前端 / 后端 / 集成修复分别成独立提交（本 PR 内如有多类改动已说明）
