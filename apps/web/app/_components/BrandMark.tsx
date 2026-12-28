/** The mark is decorative; the adjacent JDLens text names the product. */
export function BrandMark({ color }: { color?: string } = {}) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" color={color} className="jd-brand-mark" viewBox="0 0 64 64" width="26" height="26" aria-hidden="true" focusable="false">
      <path fill="currentColor" fillRule="evenodd" d="M36 8H56V36C56 49 47 56 32 56C19 56 9 50 8 40H24C24 44 27 46 32 46C35 46 36 44 36 40V8ZM46 18a6 6 0 1 0 0 12a6 6 0 0 0 0-12Z" />
    </svg>
  );
}
