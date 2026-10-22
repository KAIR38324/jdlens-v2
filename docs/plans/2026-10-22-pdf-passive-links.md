# PDF 普通链接误报修复

用户实机导入 PDF 被 SECURITY_MALICIOUS_DOCUMENT 阻断。只读对象图及合成最小复现确认：普通 Link / URI 批注被 `annotation:action` 无条件拒绝。

范围：仅修正 API 共用解析器的普通链接判定；桌面复用同一解析器。不执行或访问链接，不改冻结契约、资源上限、OpenAction/AA、附件、脚本及启动动作防护。真实简历只在本机内存验证，不进入 Git 或 AI 调用。

1. 在独立 worktree 写合成链接回归，观察旧规则失败。
2. 仅允许结构明确、没有后续动作的 Link / URI 批注，协议为 HTTP/HTTPS/mailto/tel；其他动作保持拒绝。
3. 验证危险协议、链式动作、JavaScript/Launch/附件等反例；运行 API 门禁和根 check。
4. 依据 requesting-code-review 技能请求一次有限独立复审，关闭必要问题后本地合入 main，运行合后门禁。
5. 用用户指定 PDF 在本机调用正式解析入口，记录页数/块数及非正文结果。推送、安装覆盖和正式发布另待确认。

实现 owner 为 root，分支 codex/pdf-passive-links，工作树 C:/Users/KAIR/.codex/worktrees/pdf-passive-links/JDLENS-V2。main 仅运营记录；其他历史树不动。
