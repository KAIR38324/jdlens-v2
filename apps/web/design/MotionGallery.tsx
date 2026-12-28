import { useRef, useState, type RefObject } from "react";
import { DeskIllustration } from "../app/_ui/DeskIllustration";
import { Action, ObjectMark, StatusTag } from "../app/_ui/Elements";
import { CollectionTabs } from "../app/app/_components/CollectionChrome";
import { Field, inputClassName } from "../app/app/_components/Field";
import { DateField } from "../app/app/_components/fields/DateField";
import { SelectField } from "../app/app/_components/fields/SelectField";
import { useToast } from "../app/app/_components/Toast";
import { useModalLayer } from "../app/app/_components/useModalLayer";
import { WorkIcon } from "../app/app/_components/WorkIcon";
import { useApplicationReflow } from "../app/app/applications/_components/useApplicationReflow";
import { useDrawerMotion } from "../app/app/applications/_components/useDrawerMotion";

const views = [
  { value: "table", label: "表格", icon: "list" },
  { value: "board", label: "看板", icon: "layout" },
] as const;
const stages = [
  { label: "已收藏", tone: "quiet" },
  { label: "已投递", tone: "brand" },
  { label: "面试中", tone: "ai" },
] as const;
const examples = [
  { company: "云途科技", title: "后端工程师", date: "2026-12-18", stage: stages[2], variant: "后端研发" },
  { company: "深蓝数据", title: "数据平台工程师", date: "2026-12-19", stage: stages[0], variant: "" },
  { company: "微风智能", title: "服务端研发", date: "2026-12-16", stage: stages[1], variant: "后端研发" },
  { company: "青禾云", title: "平台开发", date: "2026-12-21", stage: stages[2], variant: "数据平台" },
  { company: "星野网络", title: "基础架构工程师", date: "2026-12-22", stage: stages[1], variant: "基础架构" },
  { company: "向阳出行", title: "订单平台工程师", date: "2026-12-23", stage: stages[0], variant: "" },
];
type Example = (typeof examples)[number];

function ExampleDrawer({ item, origin, dismiss }: {
  item: Example;
  origin: RefObject<HTMLButtonElement | null>;
  dismiss: (saved?: Example) => void;
}) {
  const panel = useRef<HTMLDivElement>(null);
  const [draft, setDraft] = useState(item);
  const saved = useRef<Example | undefined>(undefined);
  const close = useDrawerMotion(panel, () => dismiss(saved.current), undefined, origin);
  const backdrop = useModalLayer({ open: true, panel, onClose: close });
  return <div className="desk-drawer-layer" {...backdrop}>
    <div ref={panel} role="dialog" aria-modal="true" aria-labelledby="demo-detail-name" tabIndex={-1}
      className="jd-application-drawer motion-example-drawer">
      <header className="jd-application-drawer__header">
        <ObjectMark label={item.company} />
        <div><h2 id="demo-detail-name">{item.company}</h2><p>{item.title}</p></div>
        <Action aria-label="关闭投递详情" icon="close" onClick={close} />
      </header>
      <div className="desk-drawer-content">
        <section className="motion-example-summary">
          <DeskIllustration name="applications" />
          <div><StatusTag tone={item.stage.tone}>{item.stage.label}</StatusTag>
            <p>保存后回到刚才的投递。</p>
          </div>
        </section>
        <section className="motion-example-fields">
          <Field label="使用简历变体">{props => <SelectField {...props} className={inputClassName}
            value={draft.variant} onChange={event => setDraft({ ...draft, variant: event.target.value })}>
            <option value="">不关联</option>
            {["后端研发", "数据平台", "基础架构"].map(name =>
              <option key={name} value={name}>林悦 · {name}</option>)}
          </SelectField>}</Field>
          <Field label="下次跟进">{props => <DateField {...props} className={inputClassName}
            value={draft.date} onChange={event => setDraft({ ...draft, date: event.target.value })} />}</Field>
        </section>
      </div>
      <footer className="desk-drawer-footer">
        <span>更改仅在本次演示中有效</span>
        <Action kind="primary" icon="check" onClick={() => { saved.current = draft; close(); }}>保存示例</Action>
      </footer>
    </div>
  </div>;
}

/** Local, synthetic records. Use the production hooks and controls so the
 * gallery exercises the same focus, interruption and reduced-motion paths. */
export function MotionGallery() {
  const [view, setView] = useState<(typeof views)[number]["value"]>("table");
  const capture = useApplicationReflow(view, "motion-example");
  const [rows, setRows] = useState(examples);
  const [current, setCurrent] = useState<Example | null>(null);
  const origin = useRef<HTMLButtonElement>(null);
  const toast = useToast();
  function row(item: Example) {
    return <button type="button" className="motion-example-record" key={item.company}
      data-application-open-id={item.company} aria-haspopup="dialog"
      onClick={event => { origin.current = event.currentTarget; setCurrent(item); }}>
      <ObjectMark label={item.company} />
      <span className="motion-example-name"><b>{item.company}</b><small>{item.title}</small></span>
      {view === "table" && <StatusTag tone={item.stage.tone}>{item.stage.label}</StatusTag>}
      <span className="motion-example-asset">{item.variant ? "林悦 · " + item.variant : "未关联简历"}</span>
      <span className="motion-example-date"><WorkIcon name="calendar" size={16} />{item.date || "未安排"}</span>
      <WorkIcon name="right" size={16} />
    </button>;
  }
  return <div className="motion-example">
    <div className="motion-example-intro">
      <DeskIllustration name="applications" />
      <div>
        <h2>投递进度</h2>
        <p>切到看板，点开一家公司，试着调整跟进日期。</p>
      </div>
      <CollectionTabs label="示例视图" active={view} options={views} panelId="motion-example"
        onChange={next => { capture(next); setView(next); }} />
    </div>
    <div id="motion-example" role="tabpanel" aria-labelledby={`motion-example-${view}`} data-view={view}>
      {view === "table" ? rows.map(row) : stages.map(stage => <section key={stage.label}>
        <h3><StatusTag tone={stage.tone}>{stage.label}</StatusTag></h3>
        {rows.filter(item => item.stage === stage).map(row)}
      </section>)}
    </div>
    {current && <ExampleDrawer item={current} origin={origin} dismiss={saved => {
      setCurrent(null);
      if (!saved) return;
      setRows(prev => prev.map(item => item.company === saved.company ? saved : item));
      toast({ message: "已更新「" + saved.company + "」的示例投递", tone: "success" });
    }} />}
  </div>;
}
