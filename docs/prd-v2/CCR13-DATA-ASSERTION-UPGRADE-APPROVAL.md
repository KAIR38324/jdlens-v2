# CCR-13 Task4：旧精确断言增量批准

日期：2026-10-11。裁决者：集成负责人 `/root`。状态：**有限修改授权，不是候选验收通过**。

依据已批准 CCR-13 的新集合、Dexie 版本和备份格式，root读取作者真实 `temp/ccr13-data/local-all-initial.log` / `.exit`：local-data 包测试 exit1，160项中149通过、11失败。八项失败来自合法版本或集合增长；三项原备份检查的错误语义及拒绝包 manifest 回归须修生产并保留原断言。本次不是全仓门禁结果。

仅批准下列六文件补强。旧测试不得删除、skip或降低精度；其他旧测试仍只读。修改后须给root完整六文件diff，核精确变更和SHA后进入候选独立审查。

| 文件 | 起点e1ce529文件SHA-256 | 精确允许范围 |
| --- | --- | --- |
| packages/local-data/src/__tests__/schema.test.ts | 971e77d2fe9ceb15866eb5f81ca957501e5ffe4084e6f16d9f7a98d673f34caf | 冻结V1字面量及首个恒等测试不变；live版本2、闭集旧13+custom，全部旧主键/索引逐项不变；新增custom独立精确索引期望id,parentResumeId,updatedAt,archivedAt,language，不用生产V2常量当oracle |
| packages/local-data/src/__tests__/migrations.test.ts | f0beb52933653c89ac08e4b2c621263c66c60db896bf3225e5f4203e6707bc5b | fresh/reopen latest版本2、v2 completed/from0；原次数与不重跑保持；原手工V1→V2 items迁移断言不变 |
| packages/local-data/src/__tests__/migration-recovery.test.ts | 02bf868ce8b4df6950ef235ef5d75ea902eaa04ba461b5acfad2c898d5e0050c | 只BusinessDatabase fresh阶段marker2及v2/from0 completed；旧手工V1失败回滚、可读failed checkpoint及retry不变 |
| packages/local-data/src/__tests__/search.test.ts | cad9e0b7a3bff5308eb001107b8b66c111eec718705cea299e50cddc0d92945b | 两个indexVersion期望2；旧查询/旧0重建保持，新增实际stale1触发重建 |
| packages/local-data/src/__tests__/validation.test.ts | b88baf2edbed079108f4b850e431b6b28603705bc9f45e1777a41fb39b453910 | 显式冻结旧10集合闭集仍全部逐项查旧SCHEMA_TITLES；Custom查正式current titles；新闭集明确旧10+custom共11 |
| packages/local-data/src/__tests__/pre-uat-api-privacy.test.ts | b0c4970484d473651989b05efc3ac1018f6bf9cb736f6087ce13d0d28a428957 | 当前export包版本2.1；新增旧各实体meta.schemaVersion仍2.0、custom空及文件存在；原图、正文、Key/task/runtime排除与闭集全部保持 |

现有迁移框架fresh只记录latest版本，不要求虚构fresh v1checkpoint。作者须在自有新测另证已写v1checkpoint的合法有数据V1升级：旧实体/ID/关系/index及checkpoint原字节保全，新v2/from1，以及失败可恢复。当前arbitrary-row存储保全测试不能替代合法旧业务图证明。

原2.0备份夹具、原始checksum和旧实体版本不升级、不重算；`backup.test.ts`及旧domain测试不在本次授权内。冻结契约、Task3模块、锁和apps仍只读。测试作者不得裁决生产修复，SPEC/QUALITY/root复审及实际主线门禁继续有效。

## 精确diff核对

root已完整读取六文件diff，原件SHA-256为 `f4c54397996167730d538693e96e19a2032ee23d4519aeaa0ab6a2b8a55e1383`，实际旧测试修改闭集恰为上述六文件，符合有限批准。新增stale1及合法V1关系/旧checkpoint证明仍待作者自有新测和独立复审，不借本表宣布通过。保护用实际工作文件SHA如下；后续变更必须重新给有限diff，不沿用本次授权。

| 文件 | 核对后SHA-256 |
| --- | --- |
| packages/local-data/src/__tests__/schema.test.ts | b9c6eec49d98af307ca4bff94c19829358effef05f34e0b3aace1b11738f355c |
| packages/local-data/src/__tests__/migrations.test.ts | 6cdc19928f120c6a9febccd131b1fe301d35c849beb59bd6603a734d26040e1b |
| packages/local-data/src/__tests__/migration-recovery.test.ts | 7f081bd728a78f00800d3db526b30be7ab0c52b0c14711e987af8ec19bdf006b |
| packages/local-data/src/__tests__/search.test.ts | 543e35f5a3e860d6e7395e186f2705d113452ccd72da94413de0d0013987674c |
| packages/local-data/src/__tests__/validation.test.ts | e9894167d90700c239a38a94de6d4a625218a52cc79f9fadeab040a082a906bc |
| packages/local-data/src/__tests__/pre-uat-api-privacy.test.ts | 0940cdc586273c675f99b0986a8c772379b422d0bee8e82045d173b2d7ed1636 |
