// @vitest-environment jsdom
/**
 * F11 面试准备界面行为测试（全部合成数据，内存 gateway/client stub）：
 * - fail-closed AI 门：无 Key 时告警 + AI 按钮禁用；
 * - 题库：掌握度循环（含 CAS 冲突 toast）、批量更新、API-09 候选
 *   勾选入库的诚实 X/Y；
 * - 自我介绍：pendingConfirmations 待确认展示 + 保存草稿提交编辑后内容；
 * - 模拟面试：刷新恢复出进行中的会话（当前问题可见）、部分报告徽标、
 *   信息不足展示、hiringProbabilityIncluded 漂移守卫。
 */
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type {
  InterviewReportResult,
  JD,
  MockInterviewSession,
  Question,
  Resume,
  SelfIntroGenerateResult,
} from "@jdlens/contract-client/generated";
import type { TaskStateRow } from "@jdlens/local-data";
import { appendSessionTurn, createMockInterviewSession, createManualQuestion } from "@jdlens/domain";

const NOW = "2026-09-04T08:00:00.000Z";

// ---------------------------------------------------------------------------
// next/navigation stub（URL 状态：可控 searchParams + replace 记录）
// ---------------------------------------------------------------------------

const navigation = vi.hoisted(() => ({
  search: "",
  replaced: [] as string[],
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    replace: (href: string) => {
      navigation.replaced.push(href);
      const query = href.split("?")[1] ?? "";
      navigation.search = query;
    },
    push: () => undefined,
  }),
  useSearchParams: () => new URLSearchParams(navigation.search),
  useParams: () => ({}),
}));

// ---------------------------------------------------------------------------
// 内存 gateway stub
// ---------------------------------------------------------------------------

const stubs = vi.hoisted(() => {
  const stores = new Map<string, Map<string, { meta: { id: string; revision: number } }>>();
  const tasks = new Map<string, TaskStateRow>();
  let stamp = 0;
  const nextStamp = () => `2026-09-04T08:10:${String((stamp += 1)).padStart(2, "0")}.000Z`;
  return {
    stores,
    tasks,
    failUpdateFor: new Set<string>(),
    reset() {
      stores.clear();
      tasks.clear();
      this.failUpdateFor.clear();
      stamp = 0;
    },
    put(collection: string, entity: { meta: { id: string; revision: number } }) {
      const store = stores.get(collection) ?? new Map();
      store.set(entity.meta.id, entity);
      stores.set(collection, store);
    },
    nextStamp,
  };
});

function makeGateway() {
  return {
    list: async (collection: string) => [...(stubs.stores.get(collection)?.values() ?? [])],
    get: async (collection: string, id: string) => stubs.stores.get(collection)?.get(id),
    create: async (collection: string, entity: { meta: { id: string; revision: number } }) => {
      stubs.put(collection, entity);
      return { status: "created", entity };
    },
    update: async (
      collection: string,
      entity: { meta: { id: string; revision: number; updatedAt: string } },
      baseRevision: number,
    ) => {
      const store = stubs.stores.get(collection);
      const stored = store?.get(entity.meta.id) as
        | { meta: { id: string; revision: number; updatedAt: string } }
        | undefined;
      if (!stored) return { status: "not-found", entityId: entity.meta.id };
      if (stubs.failUpdateFor.has(entity.meta.id) || stored.meta.revision !== baseRevision) {
        return {
          status: "conflict",
          conflict: { expectedRevision: baseRevision, actualRevision: stored.meta.revision + 1 },
        };
      }
      const stamped = {
        ...entity,
        meta: { ...entity.meta, revision: baseRevision + 1, updatedAt: stubs.nextStamp() },
      };
      store!.set(entity.meta.id, stamped);
      return { status: "ok", entity: stamped, revision: baseRevision + 1 };
    },
    remove: async (collection: string, id: string) =>
      stubs.stores.get(collection)?.delete(id) ?? false,
    listTaskStates: async (kind?: string) =>
      [...stubs.tasks.values()].filter((row) => !kind || row.kind === kind),
    getTaskState: async (id: string) => stubs.tasks.get(id),
    saveTaskStateCAS: async (row: Omit<TaskStateRow, "updatedAt">, expected: string | null) => {
      const current = stubs.tasks.get(row.id)?.updatedAt ?? null;
      if (current !== expected) throw new Error("CAS conflict");
      const stampedRow = { ...row, updatedAt: stubs.nextStamp() };
      stubs.tasks.set(row.id, stampedRow);
      return stampedRow;
    },
    deleteTaskStateCAS: async (id: string) => stubs.tasks.delete(id),
    createEntityAndCommitTask: async (
      collection: string,
      entity: { meta: { id: string; revision: number } },
      task: { id: string },
      expected: string | null,
      status = "committed",
    ) => {
      const current = stubs.tasks.get(task.id)?.updatedAt ?? null;
      if (current !== expected) throw new Error("CAS conflict");
      stubs.put(collection, entity);
      stubs.tasks.set(task.id, {
        ...(stubs.tasks.get(task.id) as TaskStateRow),
        status,
        updatedAt: stubs.nextStamp(),
      });
      return { status: "created", entityId: entity.meta.id };
    },
    // M4-C3 单事务批量入库 stub：CAS 检查 + 批量写入 + 任务行携带新 payload。
    createEntitiesAndCommitTask: async (
      collection: string,
      inputs: { meta: { id: string; revision: number } }[],
      task: { id: string; kind: TaskStateRow["kind"]; payload: Record<string, unknown>; expiresAt: string | null },
      expected: string | null,
      status: TaskStateRow["status"] = "committed",
    ) => {
      const current = stubs.tasks.get(task.id)?.updatedAt ?? null;
      if (current !== expected) throw new Error("CAS conflict");
      for (const entity of inputs) stubs.put(collection, entity);
      stubs.tasks.set(task.id, {
        ...(stubs.tasks.get(task.id) as TaskStateRow),
        ...task,
        status,
        updatedAt: stubs.nextStamp(),
      });
      return { status: "created", entityIds: inputs.map((entity) => entity.meta.id) };
    },
  };
}

// ---------------------------------------------------------------------------
// 合成实体
// ---------------------------------------------------------------------------

function makeJd(): JD {
  return {
    meta: { id: "jd-1", schemaVersion: "2.0.0", revision: 1, createdAt: NOW, updatedAt: NOW, archivedAt: null },
    title: "后端工程师",
    company: "合成招聘方",
    rawText: "合成 JD 原文",
    responsibilities: ["服务端开发"],
    requirements: [],
    preferredQualifications: [],
    hardSkills: ["性能优化"],
    softSkills: [],
    education: [],
    experienceYears: null,
    languageRequirements: [],
    keywords: [],
    evidence: [],
    parseStatus: "analyzed",
    confidence: 1,
    warnings: [],
  } as unknown as JD;
}

function makeResume(): Resume {
  return {
    meta: { id: "resume-1", schemaVersion: "2.0.0", revision: 1, createdAt: NOW, updatedAt: NOW, archivedAt: null },
    name: "合成母版",
    language: "zh-CN",
    targetRoles: [],
    content: {
      basics: { fullName: "合成姓名", headline: "后端工程师", summary: "专注服务端工程。", links: [] },
      work: [],
      projects: [],
      education: [],
      skills: [],
    },
    presentation: { templateId: "classic", paper: "A4" },
  } as unknown as Resume;
}

function makeQuestion(id: string): Question {
  return createManualQuestion(
    { id, question: `合成题目 ${id}`, category: "behavioral", jdId: "jd-1" },
    NOW,
  ) satisfies Question;
}

function makeSessionWithTurn(): MockInterviewSession {
  let session = createMockInterviewSession(
    {
      id: "session-1",
      jdId: "jd-1",
      resumeId: "resume-1",
      interviewType: "综合",
      difficulty: "medium",
      plannedQuestionCount: 5,
    },
    NOW,
  );
  session = appendSessionTurn(session, { question: "请介绍一个你主导的项目", turnId: "turn-1" }, NOW);
  return session;
}

function makeReport(overrides: Partial<InterviewReportResult> = {}): InterviewReportResult {
  const score = {
    dimension: "relevance" as const,
    score: null,
    insufficientInformation: true,
    evidenceRefs: [],
    action: "补充信息",
  };
  return {
    partial: false,
    insufficientInformation: false,
    overallScores: [score, score, score, score, score, score],
    perTurn: [{ turnId: "turn-1", scores: [score], quotedAnswerExcerpt: null, actions: [] }],
    strengths: [],
    risks: [],
    actions: ["合成建议"],
    recommendedQuestions: ["合成推荐题"],
    hiringProbabilityIncluded: false,
    ...overrides,
  } as unknown as InterviewReportResult;
}

// ---------------------------------------------------------------------------
// 测试
// ---------------------------------------------------------------------------

import { InterviewClient } from "../_components/InterviewClient";
import { MockSessionRunner } from "../_components/MockSessionRunner";
import { MockInterviewPanel } from "../_components/MockInterviewPanel";
import { ToastProvider } from "../../_components/Toast";

const aiAvailable = () =>
  Promise.resolve({
    configId: "cfg-1",
    invocation: { providerId: "kimi", model: "k2-test" } as never,
  });

function renderClient(client?: unknown) {
  return render(
    <ToastProvider>
      <InterviewClient
        gateway={makeGateway() as never}
        client={(client ?? {}) as never}
        checkAiProvider={aiAvailable}
      />
    </ToastProvider>,
  );
}

beforeEach(() => {
  stubs.reset();
  navigation.search = "";
  navigation.replaced = [];
  window.history.replaceState(null, "", "/app/interview");
  stubs.put("jds", makeJd());
  stubs.put("resumes", makeResume());
});

afterEach(() => {
  cleanup();
});

describe("InterviewClient 上下文与 AI 门", () => {
  it("fail-closed：无 AI Key 时展示告警且 AI 生成按钮禁用", async () => {
    render(
      <ToastProvider>
        <InterviewClient
          gateway={makeGateway() as never}
          client={{} as never}
          checkAiProvider={() => Promise.resolve(null)}
        />
      </ToastProvider>,
    );
    expect(await screen.findByText("AI 未配置")).toBeTruthy();
    const generateButton = await screen.findByRole("button", { name: "AI 生成题目" });
    expect((generateButton as HTMLButtonElement).disabled).toBe(true);
  });

  it("选择上下文只改 URL，不发网络请求；刷新可恢复 tab", async () => {
    renderClient();
    const jdSelect = await screen.findByLabelText(/目标 JD/);
    fireEvent.change(jdSelect, { target: { value: "jd-1" } });
    expect(window.location.search).toContain("jd=jd-1");
    // tab 恢复
    navigation.search = "jd=jd-1&tab=mock";
    cleanup();
    renderClient();
    expect(await screen.findByText(/还没有模拟面试/)).toBeTruthy();
  });

  it("快速切换岗位、简历和标签时合并最新 URL", async () => {
    renderClient();
    fireEvent.change(await screen.findByLabelText(/目标 JD/), { target: { value: "jd-1" } });
    fireEvent.change(screen.getByLabelText(/简历（自我介绍/), { target: { value: "resume-1" } });
    fireEvent.click(screen.getByRole("tab", { name: "模拟面试" }));
    expect(window.location.search).toContain("jd=jd-1");
    expect(window.location.search).toContain("resume=resume-1");
    expect(window.location.search).toContain("tab=mock");
  });
});

describe("题库标签页", () => {
  it("掌握度循环：未开始 -> 学习中（CAS 更新）", async () => {
    stubs.put("questions", makeQuestion("q1"));
    navigation.search = "jd=jd-1";
    renderClient();
    const button = await screen.findByRole("button", { name: /未开始 → 学习中/ });
    fireEvent.click(button);
    await waitFor(() => {
      const stored = stubs.stores.get("questions")?.get("q1") as Question;
      expect(stored.mastery).toBe("learning");
    });
  });

  it("CAS 冲突：toast 提示刷新后重试", async () => {
    stubs.put("questions", makeQuestion("q1"));
    stubs.failUpdateFor.add("q1");
    navigation.search = "jd=jd-1";
    renderClient();
    const button = await screen.findByRole("button", { name: /未开始 → 学习中/ });
    fireEvent.click(button);
    expect(await screen.findByText(/操作冲突/)).toBeTruthy();
  });

  it("批量掌握度更新：如实报告 X/Y", async () => {
    stubs.put("questions", makeQuestion("q1"));
    stubs.put("questions", makeQuestion("q2"));
    stubs.failUpdateFor.add("q2");
    navigation.search = "jd=jd-1";
    renderClient();
    await screen.findByText("合成题目 q1");
    fireEvent.click(screen.getByLabelText(/选择题目：合成题目 q1/));
    fireEvent.click(screen.getByLabelText(/选择题目：合成题目 q2/));
    fireEvent.click(screen.getByRole("button", { name: "标记为已掌握" }));
    expect(await screen.findByText(/已更新 1\/2 题/)).toBeTruthy();
  });

  it("API-09：候选入审核区，勾选后入库并如实报告", async () => {
    const candidates = [
      { candidateId: "c1", question: "候选题一", rationale: "理由一", category: "behavioral", difficulty: "medium", evidenceRefs: [] },
      { candidateId: "c2", question: "候选题二", rationale: "理由二", category: "technical", difficulty: "hard", evidenceRefs: [] },
    ];
    const client = {
      generateQuestions: async (
        _body: unknown,
        opts: { callbacks?: { onCompleted?: (d: unknown, e: unknown) => void } },
      ) => {
        const result = { candidates };
        opts.callbacks?.onCompleted?.(result, { sequence: 1 });
        return result;
      },
    };
    navigation.search = "jd=jd-1";
    renderClient(client);
    fireEvent.click(await screen.findByRole("button", { name: "AI 生成题目" }));
    fireEvent.click(await screen.findByRole("button", { name: "开始生成" }));
    // 审核区出现（AI 候选标记）
    expect(await screen.findByText(/AI 候选题（2）/)).toBeTruthy();
    // 只勾选第一题入库
    fireEvent.click(screen.getByLabelText(/选择候选题：候选题一/));
    fireEvent.click(screen.getByRole("button", { name: /入库所选（1）/ }));
    expect(await screen.findByText("已入库 1/1 题")).toBeTruthy();
    await waitFor(() => {
      const stored = [...(stubs.stores.get("questions")?.values() ?? [])] as Question[];
      expect(stored).toHaveLength(1);
      expect(stored[0]?.question).toBe("候选题一");
      expect(stored[0]?.source).toBe("ai");
    });
    // 未勾选的一题仍保留在审核区
    expect(screen.getByText("候选题二")).toBeTruthy();
  });
});

describe("自我介绍标签页", () => {
  it("待确认项如实展示；保存草稿写入编辑后内容", async () => {
    const result: SelfIntroGenerateResult = {
      draft: "AI 合成草稿。",
      estimatedDurationSec: 58,
      evidenceRefs: [
        {
          entityType: "resume",
          entityId: "resume-1",
          fieldPath: "/basics/summary",
          quote: "专注服务端工程。",
          itemId: null,
          range: null,
        },
      ],
      pendingConfirmations: ["合成待确认：具体数字"],
    } as unknown as SelfIntroGenerateResult;
    const client = {
      generateSelfIntro: async (
        _body: unknown,
        opts: { callbacks?: { onCompleted?: (d: unknown, e: unknown) => void } },
      ) => {
        opts.callbacks?.onCompleted?.(result, { sequence: 1 });
        return result;
      },
    };
    navigation.search = "jd=jd-1&resume=resume-1&tab=intro";
    renderClient(client);
    fireEvent.click(await screen.findByRole("button", { name: "生成自我介绍" }));
    // 待确认区
    expect(await screen.findByText(/待确认（1）/)).toBeTruthy();
    expect(screen.getByText("合成待确认：具体数字")).toBeTruthy();
    // 编辑候选稿后保存
    const textarea = screen.getByLabelText("自我介绍候选稿");
    fireEvent.change(textarea, { target: { value: "编辑后的自我介绍。" } });
    fireEvent.click(screen.getByRole("button", { name: "保存为草稿" }));
    expect(await screen.findByText("已保存为草稿")).toBeTruthy();
    await waitFor(() => {
      const stored = [...(stubs.stores.get("selfIntroDrafts")?.values() ?? [])] as unknown as {
        content: string;
      }[];
      expect(stored).toHaveLength(1);
      expect(stored[0]?.content).toBe("编辑后的自我介绍。");
    });
    // 任务行已提交
    const committed = [...stubs.tasks.values()].filter((row) => row.status === "committed");
    expect(committed).toHaveLength(1);
  });
});

describe("模拟面试", () => {
  const baseProps = () => ({
    gateway: makeGateway() as never,
    client: {} as never,
    ai: null,
    jd: makeJd(),
    resume: makeResume(),
    onClose: () => undefined,
    onChanged: () => Promise.resolve(),
  });

  it("打开的会话始终使用保存的岗位和简历，切换准备资料不会改变请求来源", async () => {
    const jdA = makeJd();
    const resumeA = makeResume();
    const jdB = { ...makeJd(), meta: { ...makeJd().meta, id: "jd-2" }, title: "另一岗位", rawText: "另一岗位资料" };
    const resumeB = { ...makeResume(), meta: { ...makeResume().meta, id: "resume-2" }, name: "另一简历", content: { ...makeResume().content, basics: { ...makeResume().content.basics, summary: "另一份简历事实" } } };
    const session = createMockInterviewSession({ id: "session-source", jdId: "jd-1", resumeId: "resume-1", interviewType: "综合", difficulty: "medium", plannedQuestionCount: 5 }, NOW);
    stubs.put("mockInterviewSessions", session);
    const nextInterviewTurn = vi.fn(async (_request: unknown) => null);
    const props = { gateway: makeGateway() as never, client: { nextInterviewTurn } as never, ai: await aiAvailable(), jd: jdA, resume: resumeA, application: null, questions: [], drafts: [], sessions: [session], taskRows: [], reload: async () => undefined, contextJds: [jdA, jdB], contextResumes: [resumeA, resumeB] };
    const onOpenSession = vi.fn();
    const view = render(<ToastProvider><MockInterviewPanel {...props} resume={resumeB} onOpenSession={onOpenSession} /></ToastProvider>);
    fireEvent.click(screen.getByRole("button", { name: "开始" }));
    expect(onOpenSession).toHaveBeenCalledWith(session);
    expect(screen.queryByRole("button", { name: "开始面试" })).toBeNull();
    view.rerender(<ToastProvider><MockInterviewPanel {...props} /></ToastProvider>);
    expect(await screen.findByRole("heading", { name: /后端工程师/ })).toBeTruthy();
    view.rerender(<ToastProvider><MockInterviewPanel {...props} jd={jdB} resume={resumeB} /></ToastProvider>);
    expect(screen.queryByRole("button", { name: "开始面试" })).toBeNull();
    expect(nextInterviewTurn).not.toHaveBeenCalled();
    view.rerender(<ToastProvider><MockInterviewPanel {...props} /></ToastProvider>);
    fireEvent.click(screen.getByRole("button", { name: "开始面试" }));
    await waitFor(() => expect(nextInterviewTurn).toHaveBeenCalledOnce());
    const request = nextInterviewTurn.mock.calls[0]![0] as unknown as { input: { jd: { title: string }; resumeFacts: string } };
    expect(request.input.jd.title).toBe(jdA.title);
    expect(request.input.resumeFacts).toContain("专注服务端工程");
    expect(request.input.resumeFacts).not.toContain("另一份简历事实");
  });

  it("传入不属于会话的来源时不允许发起请求", async () => {
    const session = makeSessionWithTurn();
    stubs.put("mockInterviewSessions", session);
    const client = { nextInterviewTurn: vi.fn() };
    const otherJd = { ...makeJd(), meta: { ...makeJd().meta, id: "jd-2" } };
    render(<ToastProvider><MockSessionRunner {...baseProps()} client={client as never} jd={otherJd} session={session} /></ToastProvider>);
    expect(await screen.findByText("准备资料与会话不匹配")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "提交回答" })).toBeNull();
    expect(client.nextInterviewTurn).not.toHaveBeenCalled();
  });

  it("关闭会话后返回原触发按钮；记录被筛掉时返回列表标题", async () => {
    const session = makeSessionWithTurn();
    stubs.put("mockInterviewSessions", session);
    const jd = makeJd();
    const other = { ...jd, meta: { ...jd.meta, id: "jd-2" } };
    const resume = makeResume();
    const props = { gateway: makeGateway() as never, client: {} as never, ai: null, jd, resume, application: null, questions: [], drafts: [], sessions: [session], taskRows: [], reload: async () => undefined, contextJds: [jd, other], contextResumes: [resume] };
    const view = render(<ToastProvider><MockInterviewPanel {...props} /></ToastProvider>);
    fireEvent.click(screen.getByRole("button", { name: "继续" }));
    fireEvent.click(screen.getByRole("button", { name: "返回会话列表" }));
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("button", { name: "继续" })));
    fireEvent.click(screen.getByRole("button", { name: "继续" }));
    view.rerender(<ToastProvider><MockInterviewPanel {...props} jd={other} /></ToastProvider>);
    fireEvent.click(screen.getByRole("button", { name: "返回会话列表" }));
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("heading", { name: "模拟面试" })));
  });

  it("延迟写入失败时保护回答，重试成功后允许离开并可恢复", async () => {
    const session = makeSessionWithTurn();
    stubs.put("mockInterviewSessions", session);
    navigation.search = "jd=jd-1&resume=resume-1&tab=mock";
    window.history.replaceState(null, "", "/app/interview?" + navigation.search);
    const gateway = makeGateway();
    let rejectWrite!: (reason: Error) => void;
    const save = vi.spyOn(gateway, "saveTaskStateCAS").mockImplementationOnce(
      () => new Promise((_, reject) => { rejectWrite = reject; }),
    );
    const navigate = vi.fn((event: React.MouseEvent) => event.preventDefault());
    render(
      <ToastProvider>
        <a href="/app/resumes" onClick={navigate}>其他页面</a>
        <InterviewClient gateway={gateway as never} client={{} as never} checkAiProvider={aiAvailable} />
      </ToastProvider>,
    );
    fireEvent.click(await screen.findByRole("button", { name: "继续" }));
    const input = () => screen.getByLabelText("你的回答") as HTMLTextAreaElement;
    await waitFor(() => expect(input().disabled).toBe(false));
    fireEvent.change(input(), { target: { value: "不能丢失的回答" } });
    await waitFor(() => expect(save).toHaveBeenCalledOnce());
    const checkGuards = () => {
      fireEvent.click(screen.getByRole("button", { name: "返回会话列表" }));
      fireEvent.click(screen.getByRole("tab", { name: "题库" }));
      fireEvent.change(screen.getByLabelText(/简历（自我介绍/), { target: { value: "" } });
      fireEvent.click(screen.getByRole("link", { name: "其他页面" }));
      expect(navigate).not.toHaveBeenCalled();
      expect(window.location.search).toBe("?" + navigation.search);
      expect(input().value).toBe("不能丢失的回答");
      expect(window.dispatchEvent(new Event("beforeunload", { cancelable: true }))).toBe(false);
    };
    checkGuards();
    rejectWrite(new Error("quota"));
    const retry = await screen.findByRole("button", { name: "重试保存" });
    checkGuards();
    fireEvent.click(retry);
    await screen.findByText("草稿已保存到本地");
    expect(window.dispatchEvent(new Event("beforeunload", { cancelable: true }))).toBe(true);
    fireEvent.click(screen.getByRole("link", { name: "其他页面" }));
    expect(navigate).toHaveBeenCalledOnce();
    fireEvent.click(screen.getByRole("button", { name: "返回会话列表" }));
    fireEvent.click(await screen.findByRole("button", { name: "继续" }));
    await waitFor(() => expect(input().value).toBe("不能丢失的回答"));
  });

  it.each(["提交回答", "跳过本题"])("本地回答按会话隔离、重开恢复，并在%s后清理", async (action) => {
    const session = makeSessionWithTurn();
    const other = { ...session, meta: { ...session.meta, id: "session-2" } };
    stubs.put("mockInterviewSessions", session);
    stubs.put("mockInterviewSessions", other);
    const props = { ...baseProps(), ai: await aiAvailable(), client: { nextInterviewTurn: vi.fn(async () => null) } as never };
    const open = (entry: MockInterviewSession) =>
      render(<ToastProvider><MockSessionRunner {...props} session={entry} /></ToastProvider>);
    const input = () => screen.getByLabelText("你的回答") as HTMLTextAreaElement;
    const view = open(session);
    await waitFor(() => expect(input().disabled).toBe(false));
    fireEvent.change(input(), { target: { value: "第一版" } });
    fireEvent.change(input(), { target: { value: "仅第一场的回答" } });
    view.unmount();
    const another = open(other);
    await waitFor(() => expect(input().disabled).toBe(false));
    expect(input().value).toBe("");
    another.unmount();
    open(session);
    await waitFor(() => expect(input().value).toBe("仅第一场的回答"));
    fireEvent.click(screen.getByRole("button", { name: action }));
    await waitFor(() => expect([...stubs.tasks.values()].some(row => row.payload.answer)).toBe(false));
    expect(screen.queryByLabelText("你的回答")).toBeNull();
  });

  it("刷新恢复：进行中的会话从 IndexedDB 重读并停在前一轮", async () => {
    const session = makeSessionWithTurn();
    stubs.put("mockInterviewSessions", session);
    render(
      <ToastProvider>
        <MockSessionRunner {...baseProps()} session={session} />
      </ToastProvider>,
    );
    // 当前问题可见（无服务端会话，纯本地恢复）
    expect(await screen.findByText(/当前问题：请介绍一个你主导的项目/)).toBeTruthy();
    expect(screen.getByLabelText("你的回答")).toBeTruthy();
    // 无 AI Key 时作答按钮禁用（fail-closed）
    expect((screen.getByRole("button", { name: "提交回答" }) as HTMLButtonElement).disabled).toBe(true);
  });

  it("六维评分按本次回答定位短引用及 Unicode 范围，逐条提示无效证据", async () => {
    const session = makeSessionWithTurn();
    session.turns[0]!.answer = "🚀主导上线";
    session.turns.push({ ...session.turns[0]!, turnId: "turn-2", answer: null });
    const ref = {
      entityType: "interviewTurn", entityId: "turn-1", itemId: null,
      fieldPath: "/answer", quote: "主导", range: null,
    } as const;
    const range = { start: 1, end: 3, unit: "unicodeCodePoint" } as const;
    const report = makeReport();
    const dimensions = ["relevance", "structure", "factualCredibility", "evidenceSufficiency", "jobFit", "clarity"] as const;
    for (const [index, dimension] of dimensions.entries()) {
      report.overallScores[index] = {
        dimension, score: 4, insufficientInformation: false, evidenceRefs: [ref], action: "补充信息",
      };
    }
    report.overallScores[0]!.evidenceRefs.push(
      { ...ref, range }, { ...ref, quote: null, range },
      { ...ref, entityId: "missing" }, { ...ref, entityId: "turn-2" },
      { ...ref, entityType: "resume" }, { ...ref, itemId: "item" },
      { ...ref, fieldPath: "/question" }, { ...ref, quote: "虚构证据" },
      { ...ref, quote: null }, { ...ref, range: { ...range, start: 0 } },
      { ...ref, quote: null, range: { ...range, end: 99 } },
    );
    session.status = "completed";
    session.report = report;
    stubs.put("mockInterviewSessions", session);
    render(
      <ToastProvider>
        <MockSessionRunner {...baseProps()} session={session} />
      </ToastProvider>,
    );
    expect(await screen.findAllByText("第 1 轮回答")).toHaveLength(8);
    expect(screen.getAllByText(/无法定位/)).toHaveLength(9);
    expect(screen.queryByText(/虚构证据/)).toBeNull();
  });

  it("六维评分按独立轨道显示 0 到 100 分，信息不足时不绘制分数", async () => {
    const session = makeSessionWithTurn();
    const report = makeReport();
    const values = [0, 90, 99.95, 88.123456789, 100];
    const displayed = ["0", "90", "99.95", "88.12", "100"];
    for (const [index, score] of values.entries()) {
      report.overallScores[index] = { ...report.overallScores[index]!, score, insufficientInformation: false };
    }
    session.status = "completed";
    session.report = report;
    stubs.put("mockInterviewSessions", session);
    render(
      <ToastProvider>
        <MockSessionRunner {...baseProps()} session={session} />
      </ToastProvider>,
    );
    const meters = await screen.findAllByRole("meter");
    expect(meters).toHaveLength(values.length);
    for (const [index, score] of values.entries()) {
      const meter = meters[index]!;
      expect(meter.getAttribute("aria-valuenow")).toBe(String(score));
      expect((meter.firstElementChild as HTMLElement).style.width).toBe(`${score}%`);
      expect(meter.nextElementSibling?.textContent).toBe(displayed[index]);
      expect(meter.nextElementSibling?.getAttribute("title")).toBe(String(score));
      expect(meter.nextElementSibling?.classList.contains("whitespace-nowrap")).toBe(true);
    }
    expect(screen.getAllByText("信息不足，不足以判断").length).toBeGreaterThan(0);
  });

  it("部分报告徽标 + 信息不足展示", async () => {
    const session: MockInterviewSession = {
      ...makeSessionWithTurn(),
      status: "completed",
      report: makeReport({ partial: true, insufficientInformation: true }),
    };
    stubs.put("mockInterviewSessions", session);
    render(
      <ToastProvider>
        <MockSessionRunner {...baseProps()} session={session} />
      </ToastProvider>,
    );
    expect(await screen.findByText("部分报告")).toBeTruthy();
    expect(screen.getByText(/本次面试信息不足，不足以做出可靠判断/)).toBeTruthy();
    // 六维 score=null -> 信息不足，不足以判断
    expect(screen.getAllByText("信息不足，不足以判断").length).toBeGreaterThan(0);
    // 推荐复习题待确认
    expect(screen.getByText(/推荐复习题（1）/)).toBeTruthy();
  });

  it("hiringProbabilityIncluded 漂移 -> 拒绝渲染报告", async () => {
    const session: MockInterviewSession = {
      ...makeSessionWithTurn(),
      status: "completed",
      report: makeReport({ hiringProbabilityIncluded: true } as unknown as Partial<InterviewReportResult>),
    };
    stubs.put("mockInterviewSessions", session);
    render(
      <ToastProvider>
        <MockSessionRunner {...baseProps()} session={session} />
      </ToastProvider>,
    );
    expect(await screen.findByText("报告数据异常")).toBeTruthy();
    expect(screen.queryByText("总体评分（六维）")).toBeNull();
  });
});
