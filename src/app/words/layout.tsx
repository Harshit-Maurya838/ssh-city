import Link from "next/link";

export default function WordsLayout({ children }: LayoutProps<"/words">) {
  return (
    <div className="min-h-dvh bg-cream px-5 pt-3 pb-12">
      <div className="mx-auto max-w-[620px]">
        <nav aria-label="Site" className="mb-6 flex justify-between">
          <Link
            href="/"
            className="flex min-h-11 items-center font-display text-[17px] font-extrabold focus-visible:outline-ink"
          >
            SSH City
          </Link>
          <Link
            href="/words"
            className="flex min-h-11 items-center px-2 font-semibold underline underline-offset-4 focus-visible:outline-ink"
          >
            Words
          </Link>
        </nav>
        {children}
      </div>
    </div>
  );
}
