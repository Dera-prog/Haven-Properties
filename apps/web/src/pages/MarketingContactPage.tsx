import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, BookOpen, Clock, Headset, Mail, MapPin } from "lucide-react";
import { clsx } from "clsx";
import { usePageMeta } from "../lib/seo";

const topics = ["Getting started", "Pricing & billing", "Payments & receipts", "Tenant portal", "Something else"];

export function MarketingContactPage() {
  usePageMeta({
    title: "Contact — Haven",
    description:
      "Questions about onboarding, billing or moving an existing portfolio to Haven? Email support@haven.ng — a person reads every message.",
    path: "/contact",
  });

  const [form, setForm] = useState({ name: "", email: "", topic: topics[0], message: "" });
  const [sent, setSent] = useState(false);

  function submit(event: React.FormEvent) {
    event.preventDefault();
    const subject = encodeURIComponent(`[Haven] ${form.topic} — ${form.name || "Website enquiry"}`);
    const body = encodeURIComponent(`Name: ${form.name}\nEmail: ${form.email}\nTopic: ${form.topic}\n\n${form.message}`);
    window.location.href = `mailto:support@haven.ng?subject=${subject}&body=${body}`;
    setSent(true);
  }

  return (
    <>
      <section className="border-b border-line/70 bg-white">
        <div className="mx-auto max-w-6xl px-5 py-14 sm:py-20">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">Contact</p>
          <h1 className="mt-2 max-w-2xl font-display text-[34px] font-bold leading-tight tracking-[-0.03em] sm:text-[44px]">
            A person reads every message.
          </h1>
          <p className="mt-4 max-w-xl text-[15px] leading-7 text-muted">
            Questions about onboarding, billing or moving an existing portfolio to Haven? Send a note and we will reply
            from a real inbox — usually within one working day.
          </p>
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-6 px-5 py-14 sm:py-16 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="card p-6 sm:p-8">
          <h2 className="font-display text-[20px] font-bold tracking-[-0.02em]">Send us a message</h2>
          <p className="mt-1 text-[13px] text-muted">This opens your email app with the details filled in.</p>

          <form className="mt-6 space-y-4" onSubmit={submit}>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="label">Your name</span>
                <input
                  className="field"
                  value={form.name}
                  onChange={(event) => setForm({ ...form, name: event.target.value })}
                  placeholder="Ngozi Okafor"
                  required
                />
              </label>
              <label className="block">
                <span className="label">Email address</span>
                <input
                  type="email"
                  className="field"
                  value={form.email}
                  onChange={(event) => setForm({ ...form, email: event.target.value })}
                  placeholder="you@example.com"
                  required
                />
              </label>
            </div>

            <div>
              <span className="label">What is it about?</span>
              <div className="mt-1.5 flex flex-wrap gap-2">
                {topics.map((topic) => (
                  <button
                    key={topic}
                    type="button"
                    onClick={() => setForm({ ...form, topic })}
                    className={clsx(
                      "rounded-full border px-3 py-1.5 text-[12px] font-semibold transition",
                      form.topic === topic
                        ? "border-brand bg-brand text-white"
                        : "border-line bg-white text-muted hover:border-brand/30 hover:text-brand",
                    )}
                  >
                    {topic}
                  </button>
                ))}
              </div>
            </div>

            <label className="block">
              <span className="label">Message</span>
              <textarea
                className="field min-h-[140px] resize-y"
                value={form.message}
                onChange={(event) => setForm({ ...form, message: event.target.value })}
                placeholder="Tell us a little about your portfolio or the question you have."
                required
              />
            </label>

            <div className="flex flex-wrap items-center gap-3">
              <button type="submit" className="btn-primary h-11 px-5 text-[13px]">
                <Mail size={15} /> Open email draft
              </button>
              {sent ? (
                <p className="text-[12px] text-forest">
                  Your email app should have opened — send the draft and we will reply.
                </p>
              ) : null}
            </div>
          </form>
        </div>

        <div className="space-y-4">
          <div className="card p-6">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E7EEF7] text-[#174F8F]">
              <Headset size={18} />
            </span>
            <h3 className="mt-4 font-display text-[15px] font-semibold">Support</h3>
            <p className="mt-1 text-[13px] leading-6 text-muted">
              Accounts, payments, receipts and the tenant portal.
            </p>
            <a href="mailto:support@haven.ng" className="mt-3 inline-flex items-center gap-1 text-[13px] font-semibold text-brand hover:underline">
              support@haven.ng <ArrowRight size={14} />
            </a>
          </div>

          <div className="card p-6">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E7F2EC] text-forest">
              <Clock size={18} />
            </span>
            <h3 className="mt-4 font-display text-[15px] font-semibold">Response times</h3>
            <p className="mt-1 text-[13px] leading-6 text-muted">
              Monday to Friday, 9am–6pm WAT. Messages sent over the weekend are answered first thing Monday.
            </p>
          </div>

          <div className="card p-6">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FBEFDD] text-[#A65F00]">
              <MapPin size={18} />
            </span>
            <h3 className="mt-4 font-display text-[15px] font-semibold">Where we work</h3>
            <p className="mt-1 text-[13px] leading-6 text-muted">
              Lagos, Nigeria — with landlords and agents across Abuja, Ibadan and Port Harcourt.
            </p>
          </div>

          <div className="rounded-2xl bg-navy p-6 text-white">
            <BookOpen size={18} className="text-lime" />
            <p className="mt-3 font-display text-[15px] font-semibold">Looking for answers first?</p>
            <p className="mt-1 text-[12px] leading-5 text-white/60">
              Pricing and billing questions are covered on the pricing page, and the homepage answers the things
              landlords ask first.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link to="/pricing#billing-faq" className="rounded-lg bg-white/10 px-3 py-1.5 text-[12px] font-semibold text-white transition hover:bg-white/15">
                Billing FAQ
              </Link>
              <Link to="/#faq" className="rounded-lg bg-white/10 px-3 py-1.5 text-[12px] font-semibold text-white transition hover:bg-white/15">
                Homepage FAQ
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}