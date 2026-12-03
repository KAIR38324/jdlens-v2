/** Keep the original characters so the same breaks can serve preview and PDF. */
export function splitWebAddresses(text: string) {
  return text.split(/(https?:\/\/[^\s]+)/iu).flatMap((value, index) =>
    value ? [{ value, address: index % 2 === 1 }] : [],
  );
}

export function webAddressParts(address: string): string[] {
  const authority = /^https?:\/\/[^/?#]+[/?#]?/iu.exec(address)?.[0];
  if (!authority || authority.length === address.length) return [address];
  const pathAndQuery = address.slice(authority.length);
  return [authority, ...pathAndQuery.split(/(?<=[/?&#_-])(?=[^/?&#_-])/u)];
}

/** Identify the name groups without dropping the user's original spaces. */
export function splitMixedName(name: string) {
  const tail = /(\(?[\p{Script=Latin}][\p{Script=Latin}\p{M}\p{Pd}.'’]*(?:[ \t]+[\p{Script=Latin}][\p{Script=Latin}\p{M}\p{Pd}.'’]*)+\)?)(\s*)$/u.exec(name);
  if (!tail) return null;
  const leading = name.slice(0, tail.index);
  if (!/\p{Script=Han}/u.test(leading)) return null;
  const han = /^([ \t\u3000]*)(\p{Script=Han}+(?:[·・]\p{Script=Han}+)*)([ \t\u3000]*)$/u.exec(leading);
  return {
    leading,
    english: tail[1]!,
    trailing: tail[2]!,
    ...(han ? { han: { prefix: han[1]!, text: han[2]!, suffix: han[3]! } } : {}),
  };
}
