import Image from "next/image";

export default function Home() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-50 font-sans dark:bg-black">
      <main className="flex flex-col items-center justify-center w-full max-w-2xl px-6 py-20 text-center">
        <Image
          className="mb-6 dark:invert"
          src="/next.svg"
          alt="Next.js logo"
          width={120}
          height={30}
          priority
        />
        <h1 className="text-5xl font-bold text-black dark:text-zinc-50 mb-4">
          PicNPoll is alive 🎉
        </h1>
        <p className="text-lg text-zinc-600 dark:text-zinc-400 mb-10">
          Your local Next.js setup is running perfectly. <br />
          Let’s start building your MVP — the “Snap → Poll” experience.
        </p>

        <div className="flex flex-col sm:flex-row gap-4">
          <a
            href="#"
            className="flex h-12 items-center justify-center rounded-full bg-black text-white px-6 hover:bg-zinc-800 dark:bg-white dark:text-black dark:hover:bg-zinc-200"
          >
            🚀 Build MVP
          </a>
          <a
            href="https://nextjs.org/docs"
            target="_blank"
            rel="noopener noreferrer"
            className="flex h-12 items-center justify-center rounded-full border border-zinc-300 px-6 text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            Next.js Docs
          </a>
        </div>
      </main>
    </div>
  );
}
