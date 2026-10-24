// @vitest-environment jsdom
import { useState } from "react";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import type { FileParseResult, ResumeContent } from "@jdlens/contract-client/generated";
import { emptyResumeContent } from "@jdlens/domain";
import { ReviewScreen, type ReviewScreenProps } from "../app/resumes/import/_components/ReviewScreen";

const blockId = "33333333-3333-4333-8333-333333333333";
const parseResult: FileParseResult = {
  mediaType: "application/pdf", sizeBytes: 200, pageCount: 1, warnings: [],
  blocks: [{ blockId, blockIndex: 0, pageNumber: 1, text: "林示例 后端工程师", confidence: 0.98, warnings: [] }],
};
const onDecide = vi.fn();

function Harness({ disabled = false, hasStructureResult = true }: Partial<ReviewScreenProps>) {
  const [draft, setDraft] = useState<ResumeContent>({ ...emptyResumeContent(), basics: { fullName: "林示例", summary: "后端工程师" } });
  return <ReviewScreen draft={draft} parseResult={parseResult}
    structureEvidence={[{ entityType: "sourceText", entityId: blockId, itemId: blockId, fieldPath: "/basics/summary", quote: "后端工程师" }]}
    fragments={[{ fragmentId: "44444444-4444-4444-8444-444444444444", text: "待补充的一段", sourceBlockIds: [blockId] }]}
    decisions={[]} resumeName="我的母版" aiAvailable={true} hasStructureResult={hasStructureResult} disabled={disabled}
    onNameChange={vi.fn()} onPatchDraft={setDraft} onDecide={onDecide} onCommit={vi.fn()} onCancel={vi.fn()} onStructure={vi.fn()} />;
}

afterEach(() => { cleanup(); vi.clearAllMocks(); });

it("AI结果直接填入母版，原文与补充内容按需查看，编辑不丢失", async () => {
  render(<Harness />);
  expect(screen.getByRole("heading", { name: "完善母版" })).toBeTruthy();
  const source = screen.getByText("查看原文").closest("details")!;
  expect(source.open).toBe(false);
  expect(screen.queryByText(/块 #|置信度|\/basics\/summary/)).toBeNull();
  expect((screen.getByLabelText(/姓名/) as HTMLInputElement).value).toBe("林示例");
  fireEvent.change(screen.getByLabelText(/个人总结/), { target: { value: "我补充的说明" } });
  fireEvent.click(screen.getByText("查看原文"));
  await waitFor(() => expect(source.open).toBe(true));
  expect(screen.getByRole("region", { name: "解析原文" }).textContent).toContain("林示例 后端工程师");
  expect(screen.getByText("第 1 页")).toBeTruthy();
  expect(screen.queryByText(/块 #|置信度|\/basics\/summary/)).toBeNull();
  fireEvent.click(screen.getByText("查看原文"));
  await waitFor(() => expect(source.open).toBe(false));
  expect((screen.getByLabelText(/个人总结/) as HTMLTextAreaElement).value).toBe("我补充的说明");
  expect(screen.getByText(/未处理的内容.*保留/)).toBeTruthy();
});

it("查看字段出处仍可定位并高亮原文，展示业务名称", async () => {
  const scroll = vi.fn();
  HTMLElement.prototype.scrollIntoView = scroll;
  render(<Harness />);
  fireEvent.click(screen.getByText("查看原文"));
  await screen.findByRole("region", { name: "解析原文" });
  const evidence = screen.getByRole("region", { name: "字段出处" });
  expect(evidence.textContent).toContain("个人总结");
  expect(evidence.textContent).not.toContain("/basics/summary");
  fireEvent.click(within(evidence).getByRole("button", { name: /定位原文/ }));
  await waitFor(() => expect(scroll).toHaveBeenCalled());
  expect(document.querySelector("mark")?.textContent).toBe("后端工程师");
});

it("人工归类保持展开并沿用原决策，不会因收纳丢弃内容", () => {
  render(<Harness hasStructureResult={false} />);
  const pending = screen.getByRole("region", { name: "待归类片段" });
  expect(pending.querySelector("details")?.open).toBe(true);
  fireEvent.click(within(pending).getByRole("button", { name: "并入附加信息" }));
  expect(onDecide).toHaveBeenCalledWith(expect.objectContaining({ text: "待补充的一段" }), "included", null);
  fireEvent.click(within(pending).getByRole("button", { name: "排除" }));
  expect(onDecide).toHaveBeenLastCalledWith(expect.anything(), "excluded", null);
});
