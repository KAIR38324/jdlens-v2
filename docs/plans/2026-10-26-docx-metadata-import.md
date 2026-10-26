# DOCX 普通元数据及超链接误拦截修复

主持/实现：root。用户要求本机修复，不用CU、不推送发布；先暂停过程文件清理，尚未删除任何文件。

## 已复现与范围

- main361c82e clean，84树仍原3历史dirty。新第85树 `C:/Users/KAIR/.codex/worktrees/docx-metadata-import/JDLENS-V2` / `codex/docx-metadata-import`，root独占；main只写运营记录。
- 用户指定DOCX仅本机只读检查；52016字节、26条目、展开165324字节、最高压缩比10.79，无宏/嵌入程序/ActiveX。`customXml/item1.xml` 是WPS自定义元数据。原实际生产parser返回SECURITY_MALICIOUS_DOCUMENT；正文不记录、不上传、无AI或业务写入。
- 第一确定缺陷：ZIP检查把任意customXml目录视为恶意，即使该部分根本不被正文解析器读取。
- 第二确定缺陷：document关系XML用整串两个正则组合判定，普通External超链接和独立Internal图片可相互误配；先用合成DOCX复现，再最小修复。

## 有限实现与验收

1. 只在功能树写API parser、合成DOCX测具和回归。契约、版本、锁、前端、数据库、DNS/更新器不动。
2. 先红后绿：普通WPS元数据不参与正文提取；自定义XML即使不是可解析XML也不读取/执行；正文文字/顺序不变。
3. 关系按单条XML元素的Type与TargetMode判断；超链接只保留可见文字、不访问目标，Internal图片与外部超链接并存正常。真正External图片/OLE/包/模板仍拒绝；关系XML/正文DTD拒绝。
4. 原宏、embeddings、ActiveX、ZIP路径/重复/加密/大小/压缩比、取消等保护保留；增加有限直接负控与本机HTTP canary零请求断言。
5. API定向、lint/typecheck/test/contract/build与完整根check；一个技能要求的只读独立复核仅审该批，主持核报告/源码绑定及实际文件解析，真实API03/Schema只输出计数，不输出正文。
6. 通过后本地合main、主线门禁，更新同一普通测试profile和已审TCP DNS入口，正常重启供用户自行AI导入。无自动付费调用、个人文档/Key入Git、推送、安装包或OSS。

完成后停止本批修复，再接续已授权的过程文件清理；只清可再生成、无在用引用的内容，保护用户资料、密钥、发布制品及证据。
