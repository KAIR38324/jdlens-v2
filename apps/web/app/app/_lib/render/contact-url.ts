/** An explicit contact link can open in a browser or be carried by a PDF URI action. */
export function contactWebUrl(value: string): string | undefined {
  const authority = /^https?:\/\/([^/?#]+)/iu.exec(value)?.[1];
  if (!authority || authority.includes("@") || /[\s\p{Cc}\\]/u.test(value)) return;
  try {
    return new URL(value).href;
  } catch {
    return undefined;
  }
}
