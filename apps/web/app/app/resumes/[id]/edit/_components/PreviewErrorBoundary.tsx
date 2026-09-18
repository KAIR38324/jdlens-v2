"use client";

import { Component, type ErrorInfo, type ReactNode } from "react";

interface Props {
  children: ReactNode;
  resetKey: string;
}

interface State {
  error: Error | null;
}

/** Keeps a preview-only renderer exception from taking the editor draft down. */
export class PreviewErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidUpdate(previous: Props) {
    if (previous.resetKey !== this.props.resetKey && this.state.error) {
      this.setState({ error: null });
    }
  }

  componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Rendering is entirely local. The fallback explains this without logging
    // resume text or sending it anywhere.
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="rs2-preview-error" role="alert">
        <p className="font-semibold">预览暂时无法渲染</p>
        <p className="mt-1 text-xs leading-relaxed">
          编辑草稿仍安全地保留在本页内存中，没有上传任何内容。请重试预览；必要时可继续编辑后再导出。
        </p>
        <p className="mt-2 font-mono text-[10px] text-ink-soft">requestId: local-preview-render</p>
        <button
          type="button"
          className="jd-btn jd-btn--secondary mt-3 px-2 py-1 text-xs"
          onClick={() => this.setState({ error: null })}
        >
          重试预览
        </button>
      </div>
    );
  }
}
