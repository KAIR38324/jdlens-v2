import Link from "next/link";
import { CollectionHeader } from "../_components/CollectionChrome";
import { DesktopExtensionPanel } from "./_components/DesktopExtensionPanel";
import { BrandMark } from "../../_components/BrandMark";
import { WorkIcon } from "../_components/WorkIcon";
import { DeskIllustration } from "../../_ui/DeskIllustration";
import { ObjectMark } from "../../_ui/Elements";

export default function HelpPage() {
  return (
    <div className="jd-collection jd-help">
      <CollectionHeader title="帮助 / 隐私 / 版本" detail="指南、扩展连接和数据隐私说明。" />
      <div className="desk-help-content">
        <section aria-labelledby="help-guide" className="desk-guide">
          <div className="desk-guide-copy">
            <h2 id="help-guide">新手入门</h2>
            <p>从安装到备份的逐步图文指南，可离线阅读。</p>
            <a className="jd-btn jd-btn--primary" href="/guide/index.html">
              <WorkIcon name="book" />打开入门指南
            </a>
          </div>
          <DeskIllustration name="desk" />
        </section>
        <DesktopExtensionPanel />
        <section aria-labelledby="help-resources" className="desk-help-resources">
          <h2 id="help-resources">使用与隐私</h2>
          <ul>
            <li>
              <Link href="/docs"><ObjectMark icon="paper" tone="info" />
                <span>使用与自托管文档</span><WorkIcon name="right" />
              </Link>
            </li>
            <li>
              <Link href="/privacy"><ObjectMark icon="shield" tone="ai" />
                <span>隐私说明（数据存储与发送矩阵）</span><WorkIcon name="right" />
              </Link>
            </li>
          </ul>
        </section>
        <p className="jd-help-brand"><BrandMark />JDLens · 2.0.0 · MIT 开源</p>
      </div>
    </div>
  );
}
