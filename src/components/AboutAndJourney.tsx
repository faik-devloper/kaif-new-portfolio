import { JOURNEY_STEPS, PERSONAL_PROFILE } from '../data/portfolioData';

export function AboutAndJourney() {
  return (
    <div className="relative z-10 max-w-6xl mx-auto px-5 sm:px-8 space-y-24 py-16">
      {/* 01. About Me */}
      <section id="about" className="scroll-mt-24 border-t border-white/10 pt-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
          <div className="lg:col-span-4">
            <p className="text-xs font-mono tracking-[0.2em] uppercase text-red-500">01. Identity</p>
            <h2 className="mt-3 font-[family-name:var(--font-display)] text-3xl sm:text-4xl font-bold tracking-tight text-white [text-wrap:balance]">
              About Me
            </h2>
            <p className="mt-4 text-sm text-zinc-400">
              English · Hindi · Urdu
            </p>
          </div>

          <div className="lg:col-span-8 space-y-6">
            <p className="text-lg sm:text-xl text-zinc-100 leading-relaxed font-medium">
              {PERSONAL_PROFILE.intro}
            </p>
            <p className="text-base text-zinc-400 leading-relaxed">
              I am currently an evolving, experimental developer who pairs foundational manual
              coding with modern AI-assisted workflows to bring ambitious concepts to life. Rather
              than waiting until I master every tool, I learn by shipping — building playable
              games, interactive utilities, hackathon prototypes, and 3D web experiences.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-4 border-t border-white/10">
              <div>
                <h3 className="font-[family-name:var(--font-display)] text-base font-semibold text-white">
                  What Drives My Builds
                </h3>
                <p className="mt-2 text-sm text-zinc-400 leading-relaxed">
                  Games, practical web applications, real-world digital solutions, and creative
                  experimentation across 3D environments and interface design.
                </p>
              </div>
              <div>
                <h3 className="font-[family-name:var(--font-display)] text-base font-semibold text-white">
                  Long-Term Studio Vision
                </h3>
                <p className="mt-2 text-sm text-zinc-400 leading-relaxed">
                  {PERSONAL_PROFILE.vision}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 02. My Journey / Education Timeline */}
      <section id="journey" className="scroll-mt-24 border-t border-white/10 pt-14">
        <div className="max-w-2xl mb-12">
          <p className="text-xs font-mono tracking-[0.2em] uppercase text-red-500">02. Timeline</p>
          <h2 className="mt-3 font-[family-name:var(--font-display)] text-3xl sm:text-4xl font-bold tracking-tight text-white [text-wrap:balance]">
            My Journey &amp; Education
          </h2>
          <p className="mt-3 text-sm sm:text-base text-zinc-400">
            From Patna to Andhra Pradesh — pivoting toward hands-on computer engineering and
            interactive creation.
          </p>
        </div>

        <ol className="relative space-y-8 before:content-[''] before:absolute before:left-[7px] before:top-2 before:bottom-2 before:w-px before:bg-white/15">
          {JOURNEY_STEPS.map((step, index) => (
            <li key={step.id} className="relative pl-9 sm:pl-12">
              <span
                aria-hidden="true"
                className={`absolute left-0 top-1.5 w-[15px] h-[15px] border ${
                  step.current
                    ? 'bg-red-600 border-red-400'
                    : 'bg-[#090A0D] border-zinc-500'
                }`}
              />
              <div className="bg-[#0B0C10]/90 border border-white/10 p-6 sm:p-7">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="font-mono text-xs text-red-400 tabular-nums">
                    0{index + 1} · {step.period}
                  </span>
                  <span className="text-xs text-zinc-400">{step.location}</span>
                </div>
                <h3 className="mt-2 font-[family-name:var(--font-display)] text-xl font-bold text-white">
                  {step.title}
                </h3>
                <p className="mt-1 text-sm font-medium text-zinc-300">{step.institution}</p>
                <p className="mt-3 text-sm text-zinc-400 leading-relaxed max-w-3xl">
                  {step.description}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
