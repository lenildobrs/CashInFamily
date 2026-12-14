export type ContinuationPath = "/" | "/household/accept";

export function getContinuationPath(value: FormDataEntryValue | string | undefined): ContinuationPath {
  return value === "/household/accept" ? "/household/accept" : "/";
}
