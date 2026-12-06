import type { Locator, Page } from "@playwright/test";

function activate(control: Locator, touch: boolean) {
  return touch ? control.tap() : control.click();
}

export async function openEditorDesign(page: Page, tab: "模板" | "样式", touch = false) {
  const option = page.getByRole("button", { name: tab, exact: true });
  if (!(await option.isVisible())) {
    await activate(page.getByRole("button", { name: "排版", exact: true }), touch);
  }
  await activate(option, touch);
}

export async function openEditorMenuAction(page: Page, menu: "简历操作" | "纸面视图设置", action: string, touch = false) {
  await activate(page.getByRole("button", { name: menu, exact: true }), touch);
  await activate(page.getByRole("button", { name: action, exact: true }), touch);
}
