import { clsx } from "clsx";

export const cx = clsx;

/** Classes dos botões, para usar em <button> e em <Link>. */
export const botao = {
  primario:
    "inline-flex items-center justify-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-on-brand shadow-sm transition hover:bg-brand-strong disabled:opacity-50",
  secundario:
    "inline-flex items-center justify-center gap-2 rounded-xl border border-line bg-surface px-4 py-2.5 text-sm font-semibold text-ink transition hover:border-line-strong hover:bg-surface-2 disabled:opacity-50",
  fantasma:
    "inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-ink-soft transition hover:bg-surface-2 hover:text-ink",
};

/** Classes de input e select. */
export const campo =
  "w-full rounded-xl border border-line bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-faint transition focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/25 aria-invalid:border-down aria-invalid:ring-down/20";
