import {
  type ComponentProps,
  type KeyboardEvent,
  type ReactNode,
  useId,
} from "react";

type Props = ComponentProps<"dialog"> & {
  title: string;
  /** The buttons below the text. They stay visible while it scrolls. */
  actions: ReactNode;
};

/** Tab goes round inside the card. On its own, a dialog lets it leave the page. */
function keepFocus(event: KeyboardEvent<HTMLDialogElement>) {
  if (event.key !== "Tab") return;
  const stops = event.currentTarget.querySelectorAll<HTMLElement>(
    "a, button, [tabindex='0']",
  );
  const [first, last] = [stops[0], stops[stops.length - 1]];
  if (event.target !== (event.shiftKey ? first : last)) return;
  event.preventDefault();
  (event.shiftKey ? last : first).focus();
}

/** The card over the game. Open it with `showModal` on the ref. */
export function Sheet({ title, actions, children, className, ...props }: Props) {
  const titleId = useId();
  return (
    <dialog
      aria-labelledby={titleId}
      onKeyDown={keepFocus}
      className={`${className ?? "bg-cream text-ink"} m-auto max-h-[calc(100dvh-32px)] w-[min(620px,calc(100vw-32px))] max-w-none flex-col overflow-hidden rounded-[22px] backdrop:bg-[rgb(43_18_48/.62)] open:flex`}
      {...props}
    >
      <div
        tabIndex={0}
        role="region"
        aria-labelledby={titleId}
        className="grid min-h-0 gap-4 overflow-y-auto px-[clamp(22px,4vw,36px)] pt-[clamp(22px,4vw,36px)] pb-4 -outline-offset-4 focus-visible:outline-current"
      >
        <h2
          id={titleId}
          className="font-display text-[clamp(25px,5vw,34px)] leading-[1.1] font-extrabold text-balance"
        >
          {title}
        </h2>
        {children}
      </div>
      <div className="flex shrink-0 flex-wrap gap-2.5 px-[clamp(22px,4vw,36px)] pt-3 pb-[clamp(18px,3vw,28px)]">
        {actions}
      </div>
    </dialog>
  );
}
