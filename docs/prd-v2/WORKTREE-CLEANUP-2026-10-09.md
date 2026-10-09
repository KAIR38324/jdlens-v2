# 桌面过程工作树清理记录（2026-10-09）

用户授权：删除桌面上已经无用的JDLens过程目录。清理前主仓 `main@95f31a223514be244f6b3e7947997313accbfa2f` 干净；35棵登记树逐一核对。

## 清理结果

- 移除23个桌面V2历史开发/修复/复审目录，全部无未提交改动、无活跃作者/占用进程。
- 保留最新 `C:/Users/KAIR/Desktop/JDLENS-V2`，旧项目 `JDLENS` 与 `JDLENS项目` 未动。
- 仍登记12棵树：主仓+`.codex/worktrees` 内11棵；原三个dirty历史证据树原样保留。
- 所有本地branch/tag refs与清理前逐项一致；未删除未合入main的独立测试/复审提交。
- 564份ignored日志/截图/trace等共112.44MiB已复制并逐文件SHA256验证；额外Git bundle62.14MiB通过验证。
- 可再生成的node_modules、构建产物与缓存随过程目录删除。未修改生产源码、测试或冻结契约。

## 归档与恢复

归档位置：`C:/Users/KAIR/Desktop/JDLENS-V2/temp/worktree-cleanup-20261009/`（ignored，未提交）。

包含before/after工作树快照、before/after refs、精确移除计划、证据manifest、history.bundle、Git移除日志和逐目录结果；每棵树的证据按原目录名保存。

恢复原历史源码时，在主仓运行 `git worktree add <新的绝对目录> <原分支>`，再按需复制对应归档证据、安装冻结依赖。今后过程工作树优先使用 `.codex/worktrees`，避免堆积桌面。

## 移除清单

“已在main”只表示该精确HEAD是main祖先；否的行含独立测试/复审组合，原分支和bundle均保留，不当作废弃代码删除。

| 原桌面目录 | 原分支 | 原HEAD | 精确HEAD已在main |
|---|---|---|---|
| `JDLENS-V2-frontend-m4` | `codex/frontend-m4` | `6a3af076cea197e2284824290beb8501dc088a40` | 是 |
| `JDLENS-V2-frontend-m5` | `codex/frontend-m5` | `2adf937e8a3934f76b6e4368700d7e5364fd899a` | 是 |
| `JDLENS-V2-qa-architecture` | `codex/full-qa-architecture` | `1e20ff699cff4b81f51cb8e773f3ce15c96bb8b8` | 否；历史分支保留 |
| `JDLENS-V2-qa-graph-roundtrip` | `codex/full-qa-graph-roundtrip` | `eb446ca56cec981d4a0279bcd3b72a00e4550d3c` | 是 |
| `JDLENS-V2-qa-import-url` | `codex/full-qa-real-import-url` | `97cfd2a803f956a04fd62bc26ed97e07de58dfdd` | 否；历史分支保留 |
| `JDLENS-V2-qa-match-decisions` | `codex/full-qa-match-decisions` | `d184af0f942a0b5f1d9b5cfe728ae8550cdfbb8a` | 否；历史分支保留 |
| `JDLENS-V2-qa-offline-restore` | `codex/full-qa-offline-restore` | `6927eda3631e13b748216fabe5469ffbfe9e9cb4` | 是 |
| `JDLENS-V2-qa1-a05` | `codex/qa1-a05-clear-confirmation` | `ceb55afc80c63f22cf6aea1878822aded8e07cbd` | 是 |
| `JDLENS-V2-qa1-a06` | `codex/qa1-a06-report-facts` | `a1fc6384455992c73deeab1bf2d57ac67c2d9428` | 是 |
| `JDLENS-V2-qa1-a07` | `codex/qa1-a07-offline-import` | `c8be1aae47d5524b5b6eaec87dd4e64bf7852aae` | 是 |
| `JDLENS-V2-qa1-a08` | `codex/qa1-a08-extension-expiry` | `664bf1a2d60e8d8b66c89dc4afb3a3daf31caca9` | 是 |
| `JDLENS-V2-qa1-a09` | `codex/qa1-a09-rewrite-completion` | `1162a8b0ef95ee8778d10ba178d4bee7ed8d1149` | 否；历史分支保留 |
| `JDLENS-V2-qa1-a10` | `codex/qa1-a10-security-patches` | `420fdd5bb0e0ec39a7e85268bf13024eb25a7b66` | 否；历史分支保留 |
| `JDLENS-V2-qa1-b01` | `codex/qa1-b01-target-size` | `c5e1b1997ea9f0223e7016df1c2301a138a99254` | 否；历史分支保留 |
| `JDLENS-V2-qa1-b02` | `codex/qa1-b02-offline-jd` | `341bd4ae0008ddbf1b5482383fc425aed527bb45` | 是 |
| `JDLENS-V2-resume-studio-design` | `codex/resume-studio-design` | `dabae9b0d7da43cf0e11597e176b6028faed21ff` | 是 |
| `JDLENS-V2-resume-studio-rs1` | `codex/resume-studio-rs1` | `7b3b8d380fc543ec0da3402b344ea9f68b89a007` | 是 |
| `JDLENS-V2-resume-studio-rs2` | `codex/resume-studio-rs2` | `7ad5002be967002974a5479d97ad6d002b9217cd` | 是 |
| `JDLENS-V2-resume-studio-rs3` | `codex/resume-studio-rs3` | `341dac080d2168ba86b542904827719c5a9ae87c` | 是 |
| `JDLENS-V2-review-m5` | `codex/review-frontend-m5` | `2adf937e8a3934f76b6e4368700d7e5364fd899a` | 是 |
| `JDLENS-V2-review-rs1` | `codex/review-resume-studio-rs1` | `dbb819839d50f8b2e89ce15af790043722582c04` | 否；历史分支保留 |
| `JDLENS-V2-review-rs2` | `codex/review-resume-studio-rs2` | `6c4570fec976e879b959b2b8af4cbebc414456c2` | 否；历史分支保留 |
| `JDLENS-V2-review-rs2-ux` | `codex/review-resume-studio-rs2-ux` | `7ad5002be967002974a5479d97ad6d002b9217cd` | 是 |

## 验证边界

Git在部分目录报告Directory not empty或Filename too long。确认登记已移除且目录无.git后，精确校验桌面目标边界；使用原生PowerShell先删除依赖链接本身，再递归清理残余。没有使用force覆盖dirty树，没有跨shell删除或沿依赖链接删除外部目录。

清理后逐树身份与原快照对比、refs逐项对比、主仓diff/status检查通过。仅集成文档变化，不重复已经完成的全仓QA，也不把目录清理称为新的功能测试。未push、部署、发布。
