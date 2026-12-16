// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Page = any;

export interface Ctx {
  page: Page;
  base: string;
  check(ok: boolean, msg: string): void;
  shot(file: string): Promise<void>;
}

export type Journey = (ctx: Ctx) => Promise<void>;
