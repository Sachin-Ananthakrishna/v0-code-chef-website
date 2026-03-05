import { Anchor, Code, Trophy, Users, Waves as WavesIcon, Star, BookOpen } from "lucide-react"

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      {/* Hero */}
      <div className="mb-12 text-center">
        <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-primary/10 ring-2 ring-primary/30 animate-float">
          <Anchor className="h-10 w-10 text-primary" />
        </div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground md:text-4xl text-balance">
          {"Poseidon's Treasure"}
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-muted-foreground leading-relaxed">
          CODE CHEF is a programming challenge where teams dive deep into
          logical puzzles, algorithms, and hidden secrets to uncover
          {"Poseidon's Treasure"}.
        </p>
      </div>

      {/* Feature cards */}
      <div className="grid gap-6 sm:grid-cols-2">
        <div className="glass rounded-xl p-6">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
            <Code className="h-6 w-6 text-primary" />
          </div>
          <h3 className="mb-2 text-lg font-semibold text-foreground">
            30 MCQ Challenges
          </h3>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Test your knowledge across programming fundamentals, data
            structures, algorithms, pattern recognition, and debugging.
          </p>
        </div>

        <div className="glass rounded-xl p-6">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
            <Trophy className="h-6 w-6 text-primary" />
          </div>
          <h3 className="mb-2 text-lg font-semibold text-foreground">
            Hidden Easter Eggs
          </h3>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Discover secret challenges hidden throughout the platform. Each one
            awards bonus treasure points to boost your score.
          </p>
        </div>

        <div className="glass rounded-xl p-6">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
            <Users className="h-6 w-6 text-primary" />
          </div>
          <h3 className="mb-2 text-lg font-semibold text-foreground">
            Team Competition
          </h3>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Compete as a team against other participants. Collaborate, strategize,
            and climb the leaderboard together.
          </p>
        </div>

        <div className="glass rounded-xl p-6">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
            <WavesIcon className="h-6 w-6 text-primary" />
          </div>
          <h3 className="mb-2 text-lg font-semibold text-foreground">
            30-Minute Timer
          </h3>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Race against the clock. You have 30 minutes to answer all questions
            and find as many hidden treasures as possible.
          </p>
        </div>
      </div>

      {/* Rules */}
      <div className="mt-12 glass rounded-xl p-8">
        <h2 className="mb-4 text-xl font-bold text-foreground">
          How It Works
        </h2>
        <ol className="flex flex-col gap-4 text-sm text-muted-foreground leading-relaxed">
          <li className="flex gap-3">
            <span className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-primary/15 text-xs font-bold text-primary">
              1
            </span>
            Register your team with a team name, college name, and email address.
          </li>
          <li className="flex gap-3">
            <span className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-primary/15 text-xs font-bold text-primary">
              2
            </span>
            Answer 30 MCQ questions within the 30-minute time limit.
          </li>
          <li className="flex gap-3">
            <span className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-primary/15 text-xs font-bold text-primary">
              3
            </span>
            Explore the platform to discover hidden easter eggs for bonus points.
          </li>
          <li className="flex gap-3">
            <span className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-primary/15 text-xs font-bold text-primary">
              4
            </span>
            Submit your answers before time runs out. The team with the highest
            combined score wins!
          </li>
        </ol>
      </div>

      {/* About SENTIA */}
      <div className="mt-12 glass rounded-xl p-8">
        <div className="mb-6 flex items-center gap-4">
          <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-xl bg-primary/10">
            <Star className="h-6 w-6 text-primary" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-primary/70">
              The Festival
            </p>
            <h2 className="text-xl font-bold text-foreground">About SENTIA</h2>
          </div>
        </div>
        <div className="flex flex-col gap-4 text-sm text-muted-foreground leading-relaxed">
          <p>
            MITE is driven by its prominent objective of rendering talent and
            skills while promoting avid growth in students. SENTIA, a realistic
            rendition of these dreams, is an annual festival on the campus to
            encourage, inspire, and cultivate an unveiling of pure human talent.
            SENTIA, a word of French origin meaning{" "}
            <span className="text-foreground/80 font-medium">
              &ldquo;Rhythmic Lovely Expressions,&rdquo;
            </span>{" "}
            truly depicts the purpose of the event.
          </p>
          <p>
            SENTIA has been a trademark fest of MITE since the institute&apos;s
            inception. From 2010, SENTIA extended beyond the district and became
            a{" "}
            <span className="text-foreground/80 font-medium">
              state-level intercollegiate fest
            </span>{" "}
            where numerous students from various colleges across the state
            actively participate. SENTIA has always promoted a platform for
            passionate individuals while maintaining an atmosphere that is
            unique, exuberant, and enthralling. Join us as we engage in an
            exploration of grace across various forms of literary, cultural,
            arts, management, and offbeat events.
          </p>
        </div>
      </div>

      {/* About Zerone */}
      <div className="mt-8 glass rounded-xl p-8">
        <div className="mb-6 flex items-center gap-4">
          <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-xl bg-primary/10">
            <BookOpen className="h-6 w-6 text-primary" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-primary/70">
              The Organiser
            </p>
            <h2 className="text-xl font-bold text-foreground">About Zerone</h2>
          </div>
        </div>
        <div className="flex flex-col gap-4 text-sm text-muted-foreground leading-relaxed">
          <p>
            The{" "}
            <span className="text-foreground/80 font-medium">
              Department of Information Science &amp; Engineering
            </span>{" "}
            is one of the pioneer departments of MITE. The department focuses on
            delivering academic excellence, fostering innovation, and nurturing
            talent in the field of computer science and information technology.
          </p>
          <p>
            <span className="text-foreground/80 font-medium">Zerone</span> is
            the official student association of the Information Science and
            Engineering department. The association aims to create a
            collaborative environment where students can explore technical
            knowledge beyond the classroom. Zerone organizes workshops, coding
            competitions, technical talks, and innovation-driven events that
            encourage students to develop practical skills and stay updated with
            emerging technologies. Through these initiatives, Zerone plays an
            important role in strengthening technical culture and promoting
            creativity among aspiring engineers.
          </p>
        </div>
      </div>

      {/* Footer credits */}
      <div className="mt-12 text-center text-xs text-muted-foreground/50">
        {"Built for Poseidon's Treasure Technical Event · SENTIA · Zerone, MITE"}
      </div>
    </div>
  )
}
