// Minimal local typings for busboy (CJS, no bundled types). Keeps the package
// free of an extra @types/busboy devDependency.
declare module "busboy" {
  import type { Readable, Writable } from "node:stream";

  interface BusboyFileInfo {
    filename: string;
    encoding: string;
    mimeType: string;
  }

  interface BusboyFieldInfo {
    nameTruncated: boolean;
    valueTruncated: boolean;
    encoding: string;
    mimeType: string;
  }

  interface BusboyLimits {
    fieldNameSize?: number;
    fieldSize?: number;
    fields?: number;
    fileSize?: number;
    files?: number;
    parts?: number;
    headerPairs?: number;
  }

  interface BusboyConfig {
    headers: { [key: string]: string | string[] | undefined };
    highWaterMark?: number;
    fileHwm?: number;
    defParamCharset?: string;
    defCharset?: string;
    preservePath?: boolean;
    limits?: BusboyLimits;
  }

  interface Busboy extends Writable {
    on(event: "file", listener: (name: string, stream: Readable, info: BusboyFileInfo) => void): this;
    on(event: "field", listener: (name: string, value: string, info: BusboyFieldInfo) => void): this;
    on(event: "finish", listener: () => void): this;
    on(event: "error", listener: (err: Error) => void): this;
  }

  function Busboy(config: BusboyConfig): Busboy;
  export = Busboy;
}
