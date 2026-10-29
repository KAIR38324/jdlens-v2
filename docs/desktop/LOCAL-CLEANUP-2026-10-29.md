# 本机过程文件清理

2026-10-29，主持/root。用户要求清理JDLens无用过程文件；DOCX修复优先完成后接续，本次仅清理可重新生成的缓存。

## 实际清理

- 删除52个目录、5520个文件，逻辑大小 **29166888097字节（约29.17 GB）**。
- 只涉及V2主仓及干净、已合并工作树内的 `.turbo/cache`、`apps/web/.next/cache`；固定清单另允许 `node_modules/.cache`，实际52项以本机收据为准。
- C盘可用空间实测从130921603072增至160112300032字节，增加约29.19 GB；这是整盘同期变化，不能将每一个字节均归因于本次清理。
- 10个未合并或存在未提交改动的候选缓存目录全部跳过；85个工作树、分支和源码均保留。

每个删除目标均重新核对登记工作树、精确HEAD、clean、已合并、Git无跟踪文件且目标被忽略。绝对路径必须等于固定缓存位置；祖先及全部后代均无重解析点才使用PowerShell `Remove-Item -LiteralPath`。未使用git clean/reset/stash，也未跨Shell删除。

## 保留与核验

正式与测试资料、Key、安装包、发布签名材料、本地运行快照、验收原件、失败日志、截图及用户入门文档均保留；共享pnpm store不在本次范围。后续构建会重新生成所需缓存。

清理后逐一核85树HEAD/status：除主仓正在写入本次文档外，所有树与清理前一致，仍只有既有pre-uat-qa、rs3-review、uat-a01-review三树存在原改动。正式profile仍289文件/32522805字节，SHA256 `7a789f307d693c382a388b63ab2703b904ec8984f127995753b3028afca4f14e`。本地测试入口继续指向9bb57692，同一测试资料、updates=false。

本机清单、执行脚本和逐目录收据在Git外 `C:/Users/KAIR/.jdlens-local-test/`：`cleanup-cache-inventory.json`、`remove-reviewed-caches.ps1`、`cleanup-cache-result.json`、`cleanup-final-worktrees.json`。这些过程文件仅为本次操作审计，不提交Git。

同时将80481字节旧运营快照逐字归档为[完整历史](../prd-v2/INTEGRATION-STATE-ARCHIVE-2026-10-29-LOCAL-DEVELOPMENT.md)，SHA256 `0fbc32b789241ca0487521749e7b1ea97653caf9e4d297eba39c397fdbe28fcb`。仅对该归档设置Git `-text` 属性，确保存入仓库及以后检出时不会被全局换行归一化改变字节。新的运营入口只保留当前结论、责任、限制和下一步，避免恢复时反复读取全部历史。

本轮仅文档收尾，未改变已验收产品源码；没有为缓存删除重跑全仓构建。未推送或发布。
