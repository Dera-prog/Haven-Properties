import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { HeroOptionA, HeroOptionB, HeroOptionC } from "../components/MarketingHeroes";

const options = {
  a: { label: "Option A", title: "Proof-led", body: "Centred, light, receipt as the hero visual. Calm and editorial." },
  b: { label: "Option B", title: "Board-led", body: "Dark split with the rent board in a phone frame. Product-forward." },
  c: {
    label: "Option C",
    title: "Board-led with the home",
    body: "The same dark split, with a structured apartment building behind the board.",
  },
} as const;

type OptionKey = keyof typeof options;

function useFrameHeight(frameId: string) {
  const [height, setHeight] = useState(760);

  useEffect(() => {
    function onMessage(event: MessageEvent) {
      const data = event.data as { type?: string; fid?: string; height?: number } | null;
      if (data?.type !== "hero-frame-height" || data.fid !== frameId || typeof data.height !== "number") return;
      setHeight(Math.min(Math.max(data.height, 480), 2000));
    }

    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [frameId]);

  return height;
}

function DesktopFrame({ option }: { option: OptionKey }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.46);
  const frameId = `desk-${option}`;
  const height = useFrameHeight(frameId);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const update = () => setScale(Math.min(1, el.clientWidth / 1280));
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={wrapRef}
      className="relative w-full overflow-hidden bg-white"
      style={{ height: Math.round(height * scale) }}
    >
      <iframe
        title={`${options[option].label} desktop view`}
        src={`/hero-lab?frame=1&option=${option}&fid=${frameId}`}
        className="absolute left-0 top-0 border-0"
        style={{ width: 1280, height, transform: `scale(${scale})`, transformOrigin: "top left" }}
      />
    </div>
  );
}

function PhoneFrame({ option }: { option: OptionKey }) {
  const frameId = `phone-${option}`;
  const height = useFrameHeight(frameId);

  return (
    <figure className="shrink-0">
      <div className="overflow-hidden rounded-[2.6rem] border-[7px] border-[#0B1F38] bg-white shadow-[0_30px_70px_-30px_rgba(3,12,24,0.55)]">
        <iframe
          title={`${options[option].label} phone view`}
          src={`/hero-lab?frame=1&option=${option}&fid=${frameId}`}
          className="block w-[390px] border-0"
          style={{ height }}
        />
      </div>
      <figcaption className="mt-3 text-center text-[12px] font-semibold text-muted">
        {options[option].label} · 390px
      </figcaption>
    </figure>
  );
}

export function HeroLabPage() {
  const [params] = useSearchParams();
  const isFrame = params.get("frame") === "1";
  const optionParam = params.get("option");
  const option = (optionParam === "b" || optionParam === "c" ? optionParam : "a") as OptionKey;
  const frameId = params.get("fid") ?? `frame-${option}`;

  useEffect(() => {
    if (!isFrame) return;

    const target = document.querySelector("section") ?? document.body;

    const send = () => {
      const height = Math.ceil(target.getBoundingClientRect().height);
      window.parent.postMessage({ type: "hero-frame-height", fid: frameId, height }, "*");
    };

    send();
    const timer = window.setTimeout(send, 300);
    const observer = new ResizeObserver(send);
    observer.observe(target);
    window.addEventListener("load", send);

    return () => {
      window.clearTimeout(timer);
      observer.disconnect();
      window.removeEventListener("load", send);
    };
  }, [isFrame, frameId]);

  if (isFrame) {
    if (option === "c") return <HeroOptionC />;
    return option === "b" ? <HeroOptionB /> : <HeroOptionA />;
  }

  return (
    <div className="min-h-dvh bg-[#EDEFEA] pb-16">
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-end justify-between gap-3 px-5 py-5">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">
              Haven · homepage hero
            </p>
            <h1 className="mt-1 font-display text-[24px] font-bold tracking-[-0.02em]">
              Pick a direction
            </h1>
          </div>
          <p className="text-[12px] leading-6 text-muted">
            Same product, same tokens, three different openings. Reply with <strong>A</strong>,{" "}
            <strong>B</strong> or <strong>C</strong>.
          </p>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-8 px-5 py-8">
        <section className="overflow-hidden rounded-2xl border border-line bg-white shadow-[0_1px_0_rgba(16,45,80,0.04)]">
          <DesktopFrame option="a" />
        </section>
        <section className="overflow-hidden rounded-2xl border border-line bg-white shadow-[0_1px_0_rgba(16,45,80,0.04)]">
          <DesktopFrame option="b" />
        </section>
        <section className="overflow-hidden rounded-2xl border border-line bg-white shadow-[0_1px_0_rgba(16,45,80,0.04)]">
          <DesktopFrame option="c" />
        </section>

        <section>
          <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">Mobile</p>
              <h2 className="mt-1 font-display text-[20px] font-bold tracking-[-0.02em]">
                All three at phone width
              </h2>
            </div>
            <p className="text-[12px] text-muted">390px, the width most visitors will use.</p>
          </div>
          <div className="flex flex-wrap items-start gap-8">
            <PhoneFrame option="a" />
            <PhoneFrame option="b" />
            <PhoneFrame option="c" />
          </div>
        </section>
      </main>
    </div>
  );
}
