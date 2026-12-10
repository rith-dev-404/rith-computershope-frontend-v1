/** Small class-name helper so components can compose classes cleanly. */
export function cn(...values: Array<string | false | null | undefined>): string {
  return values.filter(Boolean).join(' ');
}
