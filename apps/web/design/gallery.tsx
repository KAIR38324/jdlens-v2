import { useState, type MouseEvent } from "react";
import { createRoot } from "react-dom/client";
import { glyphs, type IconName } from "@jdlens/ui/icons";
import { BrandMark } from "../app/_components/BrandMark";
import { Action, FilterToggle, ObjectMark, StatusTag, tones } from "../app/_ui/Elements";
import { DeskIllustration, illustrationNames, type IllustrationName } from "../app/_ui/DeskIllustration";
import { CollectionSearch, CollectionTabs } from "../app/app/_components/CollectionChrome";
import { DateField } from "../app/app/_components/fields/DateField";
import { SelectField } from "../app/app/_components/fields/SelectField";
import { SuggestionField } from "../app/app/_components/fields/SuggestionField";
import { Dialog } from "../app/app/_components/Dialog";
import { Field, inputClassName } from "../app/app/_components/Field";
import { ToastProvider, useToast } from "../app/app/_components/Toast";
import { WorkIcon } from "../app/app/_components/WorkIcon";
import { WorkMenu } from "../app/app/_components/WorkMenu";
import { MotionGallery } from "./MotionGallery";
import "./gallery.css";

const names = Object.keys(glyphs) as IconName[];
const iconLabels: Record<IconName, string> = {
  overview: "总览", document: "简历", job: "岗位", match: "匹配", applications: "投递", interview: "面试",
  settings: "设置", archive: "归档", help: "帮助", paper: "纸张", folder: "文件夹", proof: "校样",
  outline: "目录", layout: "看板", list: "表格", calendar: "日历", chart: "统计", bell: "提醒",
  clock: "时间", device: "设备", edit: "编辑", filter: "筛选", trash: "删除", copy: "复制",
  person: "个人", book: "题库", lock: "锁定", shield: "隐私", flag: "标记", star: "收藏",
  ai: "智能", info: "信息", warning: "警告", success: "成功", send: "发送",
  play: "开始", pause: "暂停", stop: "停止", sidebar: "侧栏", collapse: "收起侧栏",
  density: "密度", sliders: "调整", search: "搜索", target: "定位", arrow: "前往", back: "返回",
  left: "向左", right: "向右", up: "向上", down: "向下", plus: "新增", minus: "减少", close: "关闭",
  check: "勾选", more: "更多", grip: "拖动", download: "下载", upload: "上传", undo: "撤销", redo: "重做",
  history: "历史", reset: "重置", external: "外部链接", expand: "展开", eye: "显示", eyeOff: "隐藏",
  sort: "排序", move: "移动", link: "链接", offline: "离线",
};
const label: Record<IllustrationName, string> = {
  desk: "工作台", resume: "母版简历", job: "目标岗位", match: "岗位匹配",
  applications: "跟进日程", interview: "面试准备", search: "查找材料", backup: "本地备份",
};
const menu = [
  { value: "components", label: "组件", icon: "layout" },
  { value: "motion", label: "动效", icon: "play" },
  { value: "icons", label: "图标", icon: "star" },
  { value: "art", label: "插画", icon: "edit" },
  { value: "tokens", label: "基础样式", icon: "sliders" },
] as const;
const colors = [
  ["朱砂", "accent"], ["深朱砂", "accent-ink"], ["墨", "ink"], ["次级墨", "ink-soft"],
  ["黛绿", "ai"], ["松绿", "success"], ["赭黄", "warning"], ["危险", "danger"], ["信息", "info"],
  ["纸面", "paper"], ["白纸", "surface"], ["工作台", "desk-canvas"], ["杏色", "desk-apricot"],
  ["薄荷", "desk-mint"], ["浅灰", "desk-well"], ["选中面", "desk-selected"],
  ["工具面", "desk-soft"], ["信息底", "desk-sky"], ["消息底", "desk-toast"], ["警告底", "desk-honey"],
] as const;

// Chrome treats sibling file: URLs as different origins and may ignore download.
// Serialize the rendered asset to a same-document URL for offline use.
function downloadAsset(event: MouseEvent<HTMLAnchorElement>) {
  const svg = event.currentTarget.querySelector("svg");
  if (!svg || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  const source = new XMLSerializer().serializeToString(svg);
  const file = new Blob([source], { type: "image/svg+xml" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(file);
  link.download = event.currentTarget.download;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(link.href), 1500);
}

function Elements() {
  const [mode, setMode] = useState<"list" | "calendar" | "chart">("list");
  const [error, setError] = useState(false);
  const [open, setOpen] = useState(false);
  const [removed, setRemoved] = useState(false);
  const [text, setText] = useState("");
  const [date, setDate] = useState("");
  const [status, setStatus] = useState("interview");
  const [tone, setTone] = useState<"info" | "success" | "warning" | "danger">("info");
  const toast = useToast();
  return <div className="samples">
    <section>
      <h2>操作与反馈</h2>
      <div className="examples">
        <Action kind="primary" icon="plus" onClick={() => setOpen(true)}>新建记录</Action>
        <Action icon="bell" onClick={() => toast({ message: "这是一条示例通知", tone: "success" })}>显示通知</Action>
        <WorkMenu label="更多操作"><button onClick={() => setError(true)}>显示校验错误</button>
          <button onClick={() => setError(false)}>清除错误</button></WorkMenu>
      </div>
      <div className="examples">
        <Action disabled>暂不可用</Action><Action pending>正在保存</Action>
      </div>
      <div className="examples example-record">
        <ObjectMark icon={removed ? "archive" : "document"} tone={removed ? "quiet" : "brand"} />
        <span>{removed ? "记录已移除" : "示例记录"}</span>
        {removed ? <Action icon="undo" onClick={() => setRemoved(false)}>恢复</Action>
          : <Action kind="danger" icon="trash" onClick={() => {
            setRemoved(true);
            toast({ message: "已移除示例记录", action: { label: "撤销", onClick: () => setRemoved(false) } });
          }}>移除</Action>}
      </div>
    </section>
    <section>
      <h2>表单与校验</h2>
      <Field label="公司名称" required error={error ? "请填写公司名称后继续。" : undefined}>
        {props => <input {...props} className={inputClassName} placeholder="输入名称" value={text}
          onChange={event => { setText(event.target.value); setError(false); }} />}
      </Field>
      <div className="library-pickers">
        <Field label="投递状态">{props => <SelectField {...props} className={inputClassName} data-status={status}
          value={status} onChange={event => setStatus(event.target.value)}>
          <option value="saved">已收藏</option><option value="applied">已投递</option>
          <option value="interview">面试中</option><option value="offer">已获录用</option>
          <option value="rejected">未通过</option><option disabled value="archived">已归档</option>
        </SelectField>}</Field>
        <Field label="投递日期">{props => <DateField {...props} className={inputClassName} value={date}
          onChange={event => setDate(event.target.value)} />}</Field>
        <Field label="关联岗位">{props => <SelectField {...props} className={inputClassName}>
          <option value="">不关联</option>
          {["前端工程师", "产品设计师", "产品经理", "数据分析师", "平台研发", "移动端开发", "设计工程师", "交互设计师"].map(role =>
            <option key={role}>{role}</option>)}
        </SelectField>}</Field>
        <Field label="工作地点">{props => <SuggestionField {...props} className={inputClassName} placeholder="输入或选择"
          suggestions={["北京", "上海", "深圳", "杭州", "远程"]} />}</Field>
      </div>
      <div className="examples">
        <label className="desk-checkzone"><input type="radio" name="density-example" defaultChecked />标准</label>
        <label className="desk-checkzone"><input type="radio" name="density-example" />紧凑</label>
        <FilterToggle>显示已归档</FilterToggle>
        <FilterToggle defaultChecked>显示全部岗位</FilterToggle>
        <label className="desk-checkzone"><input type="checkbox" defaultChecked />选中记录</label>
      </div>
      <div className="examples"><Action kind="primary" icon="check" onClick={() => {
        setError(!text.trim());
        if (text.trim()) toast({ message: "校验通过，未写入本地数据", tone: "success" });
      }}>检查输入</Action><Action kind="quiet" onClick={() => { setText(""); setError(false); }}>重置</Action></div>
    </section>
    <section>
      <h2>视图切换</h2>
      <CollectionTabs label="视图示例" active={mode} onChange={setMode} panelId="view-example" options={[
        { value: "list", label: "表格", icon: "list" }, { value: "calendar", label: "日历", icon: "calendar" },
        { value: "chart", label: "统计", icon: "chart" },
      ]} />
      <div className="examples" id="view-example" role="tabpanel" aria-labelledby={`view-example-${mode}`}>
        <ObjectMark icon={mode} tone="brand" />{mode === "list" ? "逐条管理投递" : mode === "calendar" ? "查看下一步安排" : "了解各阶段进展"}
      </div>
    </section>
    <section>
      <h2>对象和状态</h2>
      <div className="examples">{tones.map((tone, index) =>
        <StatusTag key={tone} tone={tone}>{["草稿", "已投递", "面试中", "AI 候选", "已保存", "待跟进", "失败"][index]}</StatusTag>)}</div>
      <div className="examples">
        {(["document", "job", "applications", "interview"] as const).map((icon, index) =>
          <ObjectMark key={icon} icon={icon} tone={tones[index + 1]} />)}
        {["云", "山", "森", "北"].map(item => <ObjectMark key={item} label={item} />)}
      </div>
    </section>
    <section className="wide">
      <div className="feedback-options">
        <h2>消息与提示</h2>
        <div className="jd-collection-segments" role="group" aria-label="提示类型">
          {(["info", "success", "warning", "danger"] as const).map((item, i) =>
            <button key={item} className="jd-collection-segment" aria-pressed={tone === item} onClick={() => setTone(item)}>
              <i className="jd-selection-mark" aria-hidden="true" />
              {["信息", "成功", "提醒", "错误"][i]}
            </button>)}
        </div>
      </div>
      <div className="jd-alert" data-tone={tone} role="status">
        <WorkIcon name={tone === "danger" ? "warning" : tone} />
        {{info: "预览中的数据不会写入工作台。", success: "草稿已保存到本机。", warning: "当前离线，可以继续编辑。", danger: "保存失败，输入已保留，请重试。"}[tone]}
      </div>
    </section>
    <Dialog title="新建记录" open={open} onClose={() => setOpen(false)} footer={<>
      <Action onClick={() => setOpen(false)}>取消</Action>
      <Action kind="primary" onClick={() => { setOpen(false); toast({ message: "演示完成，未写入数据" }); }}>完成演示</Action>
    </>}>
      <p>这是实际的对话框组件。可以用 Tab 移动焦点，按 Esc 关闭。</p>
    </Dialog>
  </div>;
}

function Gallery() {
  const [tab, setTab] = useState<(typeof menu)[number]["value"]>(() => window.location.hash === "#motion" ? "motion" : "components");
  const [search, setSearch] = useState("");
  const [density, setDensity] = useState("standard");
  const query = search.trim().toLowerCase();
  const shown = names.filter(name => name.toLowerCase().includes(query) || iconLabels[name].includes(query));
  return <div className="jd-workspace jd-app-shell library" data-density={density}>
    <header className="library-heading"><BrandMark /><b>JDLens</b>
      <span>设计系统</span>
      <WorkMenu label="工作台布局" icon="density" caption="工作台布局">
        {(["compact", "standard", "roomy"] as const).map((value, i) =>
          <button key={value} aria-pressed={density === value} onClick={() => setDensity(value)}>
            {["紧凑", "标准", "宽松"][i]}
          </button>)}
      </WorkMenu>
    </header>
    <main>
      <div className="library-toolbar">
        <h1>组件与素材</h1>
        <CollectionTabs label="素材目录" options={menu} active={tab} onChange={setTab} panelId="library-pane" />
      </div>
      <div role="tabpanel" className="jd-app-main" id="library-pane" aria-labelledby={`library-pane-${tab}`}>
        {tab === "components" && <Elements />}
        {tab === "motion" && <MotionGallery />}
        {tab === "icons" && <>
          <div className="examples">
            <CollectionSearch label="搜索图标" placeholder="搜索中文或英文名称" value={search} onChange={setSearch} />
            <span role="status">{shown.length} 枚 · 选择图标下载 SVG</span>
          </div>
          <div className="swatches icons">{shown.map(name =>
            <a key={name} href={`./icons/${name}.svg`} download={name + ".svg"} onClick={downloadAsset}><WorkIcon name={name} size={24} />{iconLabels[name]}<code>{name}</code></a>)}</div>
          {!shown.length && <p>未找到对应图标，试试“简历”或“job”。</p>}
        </>}
        {tab === "art" && <div className="swatches art">{illustrationNames.map(name =>
          <a key={name} href={`./illustrations/${name}.svg`} download={name + ".svg"} onClick={downloadAsset} title="下载 SVG">
            <DeskIllustration name={name} />{label[name]}
          </a>)}</div>}
        {tab === "tokens" && <>
          <div className="samples">
            <section>
              <h2>标志和字级</h2>
              <a className="brand-download" href="./brand/jdlens.svg" download="jdlens.svg" onClick={downloadAsset}>
                <BrandMark color="#bc3f24" />下载 JDLens 标志
              </a>
              <div className="type-scale">
                <strong>投递管理</strong>
                <b>下一步安排</b>
                <span>周四下午三点，线上面试</span>
                <small>这台设备 · 已保存</small>
              </div>
            </section>
            <section>
              <h2>圆角与反馈</h2>
              <div className="shapes">
                {(["tag", "control", "group", "panel"] as const).map((key, i) =>
                  <div key={key} style={{ borderRadius: `var(--desk-r-${key})` }}>
                    {["标签", "按钮", "分组", "面板"][i]}<small>{[7, 11, 14, 18][i]} px</small>
                  </div>)}
              </div>
              <p>悬停 120 ms　按下 80 ms　释放 180 ms</p>
              <p>分段切换 200 ms　导航选中 240 ms</p>
              <p>系统开启减少动态效果时，直接显示最终状态。</p>
            </section>
          </div>
          <div className="swatches colors">{colors.map(([title, token]) =>
          <div key={token}><span style={{ background: `var(--${token})` }} />{title}<code>--{token}</code></div>)}</div></>}
      </div>
    </main>
  </div>;
}

createRoot(document.getElementById("root")!).render(<ToastProvider defaultDuration={3300}><Gallery /></ToastProvider>);
