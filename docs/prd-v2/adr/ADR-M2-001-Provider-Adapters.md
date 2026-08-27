# ADR-M2-001：五类 Provider 的统一适配边界

- 状态：Accepted
- 日期：2026-08-27

## 决策

Kimi、DeepSeek、Qwen、GLM 与 Custom 共用一个 OpenAI-compatible adapter port，port 必须提供连接探测、JSON 生成、JSON 流、错误分类、能力查询和取消。官方 Provider 的默认 Base URL 是只读元数据；每次调用仍由冻结 `ProviderInvocation` 提供 providerId、任意 model ID、可选 baseUrl 和受限参数。

Key 只作为 request-scoped immutable value 进入 adapter。endpoint 必须在发送 Authorization 前完成 HTTPS、authority、DNS 全量地址和 IP pinning 验证；Provider 重定向一律拒绝。参数采用 allowlist，调用方不能覆盖 model/messages/stream/response_format/tools 等控制字段。native JSON 只对声明支持的 Provider 启用；Custom 使用 Markdown 可剥离的约束 JSON 降级。

## 原因与后果

该边界把供应商差异限制在 adapter 内，不改变冻结产品错误语义，也不把 model 变成业务枚举。直接使用厂商 SDK 会引入不可控重试、重定向、日志或 DNS 行为，因此不采用。代价是需要维护少量 SSE/OpenAI-compatible 差异元数据；测试以本地 mock 覆盖五类 Provider，不依赖真实 Key。
