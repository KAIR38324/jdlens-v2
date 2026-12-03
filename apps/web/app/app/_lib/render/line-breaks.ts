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

/** Keep the English spelling of a mixed name together whenever it fits. */
export function splitMixedName(name: string) {
  const tail = /(\(?[\p{Script=Latin}][\p{Script=Latin}\p{M}\p{Pd}.'’]*(?:[ \t]+[\p{Script=Latin}][\p{Script=Latin}\p{M}\p{Pd}.'’]*)+\)?)(\s*)$/u.exec(name);
  if (!tail) return null;
  const leading = name.slice(0, tail.index);
  if (!/\p{Script=Han}/u.test(leading)) return null;
  return { leading, english: tail[1]!, trailing: tail[2]! };
}
