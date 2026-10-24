import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const [, , moduleFile, repo, scenario] = process.argv;
assert.throws(() => new Function("return true"), EvalError);
const validators = await import(pathToFileURL(moduleFile).href);
const fixture = (version, name) => JSON.parse(fs.readFileSync(path.join(repo, "packages/contracts/fixtures", version, name + ".json"), "utf8"));
const resume = fixture("v2", "common/zh-tech-resume");
const now = "2026-10-19T00:00:00.000Z";
const draft = {
  taskId: "11000000-0000-4000-8000-000000000001", masterResumeName: "合成母版",
  language: "mixed", templateId: "template-ats", paper: "A4", currentStep: 6,
  content: resume.content, expiresAt: now, updatedAt: now,
};

if (scenario === "legacy") {
  assert.equal(validators.validateSchema("Resume", resume).valid, true);
  assert.equal(validators.validateSchema("Resume", { ...resume, injected: true }).valid, false);
  assert.equal(validators.validateSchema("PartialDate", { year: 2024, day: 2 }).valid, false);
  assert.equal(validators.validateSchema("PartialDate", { year: 2024, month: 2, day: 2 }).valid, true);
  assert.equal(validators.getValidator("constructor"), undefined);
} else if (scenario === "current") {
  const application = fixture("v2.1", "application-custom");
  assert.equal(validators.validateCurrentSchema("Application", application).valid, true);
  assert.equal(validators.validateSchema("Application", application).valid, false);
  assert.equal(validators.validateCurrentSchema("Application", application).valid, true);
  assert.equal(validators.validateCurrentSchema("CustomResume", fixture("v2.1", "custom-facts")).valid, true);
  const invalid = fixture("v2.1", "rewrite.request");
  invalid.input.allowedTargets[0].mapping.targetFieldPath = "/work/0/company";
  assert.equal(validators.validateCurrentSchema("ResumeComposeRequest", invalid).valid, false);
} else {
  if (scenario === "wizard") assert.equal(validators.validateWizardDraftStrict(draft).valid, true);
  draft.masterResumeName = "";
  draft.content.basics.fullName = "";
  draft.content.basics.email = "unfinished@";
  if (scenario === "wizard") {
    assert.equal(validators.decodeWizardFormState(validators.encodeWizardFormState(draft)).ok, true);
    assert.equal(validators.validateWizardDraftStrict(draft).valid, false);
    assert.equal(validators.decodeWizardFormState({ ...draft, currentStep: "3" }).ok, false);
    assert.equal(validators.decodeWizardFormState({ ...draft, expiresAt: "invalid-date" }).ok, false);
    assert.equal(validators.decodeWizardFormState({ ...draft, masterResumeName: "😀".repeat(201) }).ok, false);
  } else if (scenario === "import" || scenario === 'markdown') {
    const task = { taskId: draft.taskId, stage: "reviewing", progress: 1,
      parseResult: null, structureResult: null, reviewDraft: draft.content,
      unclassifiedFragmentDecisions: [], error: null, expiresAt: now, updatedAt: now };
    if (scenario === 'markdown') task.parseResult = { mediaType: 'text/markdown', sizeBytes: 20, pageCount: null, blocks: [{ blockId: draft.taskId, blockIndex: 0, pageNumber: null, text: '# CSP 合成 😀\r\n', styleHints: ['source:markdown'], confidence: 1, warnings: [] }], warnings: [] };
    const encode = (value) => validators.encodeImportTaskState(value, { fileName: "synthetic.pdf", resumeId: null, resumeName: "" });
    assert.equal(validators.decodeImportTaskState(encode(task)).ok, true);
    assert.equal(validators.validateSchema("ImportTask", task).valid, false);
    assert.equal(validators.decodeImportTaskState(encode({ ...task, progress: 2 })).ok, false);
    assert.equal(validators.decodeImportTaskState(encode({ ...task, unexpected: true })).ok, false);
    if (scenario === 'markdown') {
      assert.equal(validators.validateMarkdownParseResult(task.parseResult), true);
      assert.equal(validators.decodeImportTaskState(encode({ ...task, parseResult: { ...task.parseResult, mediaType: 'application/zip' } })).ok, false);
      assert.equal(validators.decodeImportTaskState(encode({ ...task, parseResult: { ...task.parseResult, blocks: [...task.parseResult.blocks, ...task.parseResult.blocks] } })).ok, false);
      assert.equal(validators.decodeImportTaskState(encode(task)).task.parseResult.blocks[0].text, '# CSP 合成 😀\r\n');
    }
  } else throw new Error("unknown scenario");
}
process.stdout.write(JSON.stringify({ scenario, passed: true }));
