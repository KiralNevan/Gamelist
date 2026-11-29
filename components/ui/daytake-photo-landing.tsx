"use client";

/* The landing collage intentionally uses plain images with varied aspect ratios. */
/* eslint-disable @next/next/no-img-element */

import { useRef, useState } from "react";
import Link from "next/link";
import {
  Aperture,
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Compass,
  Focus,
  Gamepad2,
  Headphones,
  Heart,
  Image as ImageIcon,
  LibraryBig,
  Maximize,
  MessageCircle,
  Moon,
  Sparkles,
  Star,
  Sun,
  Users,
} from "lucide-react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { DrawSVGPlugin } from "gsap/DrawSVGPlugin";
import { MotionPathPlugin } from "gsap/MotionPathPlugin";
import { useGSAP } from "@gsap/react";
import "@fontsource-variable/manrope";
import { authClient } from "@/lib/auth-client";

gsap.registerPlugin(useGSAP, ScrollTrigger, DrawSVGPlugin, MotionPathPlugin);

type Theme = "dark" | "light";

export type LandingGame = {
  id: string;
  slug: string;
  name: string;
  coverUrl: string | null;
  releasedAt: string | null;
  rawgRating: number | null;
  genres: Array<{ name: string; slug: string }>;
};

function initials(name: string) {
  return name.trim().slice(0, 2).toUpperCase() || "GL";
}

function yearOf(value: string | null) {
  if (!value) return null;
  const year = new Date(value).getFullYear();
  return Number.isNaN(year) ? null : year;
}

function coverOrFallback(game: LandingGame, className?: string) {
  if (game.coverUrl) {
    return (
      <img src={game.coverUrl} alt={`${game.name} cover`} loading="lazy" className={className} />
    );
  }

  return <span className={`gl-cover-fallback ${className ?? ""}`}>{game.name.slice(0, 2)}</span>;
}

function GamePhoto({ game, copy = false }: { game: LandingGame; copy?: boolean }) {
  return (
    <Link
      href={`/games/${game.slug}`}
      className="gl-photo"
      tabIndex={copy ? -1 : undefined}
      aria-label={`Open ${game.name}`}
    >
      {coverOrFallback(game)}
      <span className="gl-photo-category" aria-hidden="true">
        <Gamepad2 />
      </span>
      <span className="gl-photo-play" aria-hidden="true">
        <ArrowUpRight />
      </span>
      <span className="gl-photo-caption">
        <span>{game.name}</span>
        <span>{game.genres[0]?.name ?? "Game"}</span>
      </span>
    </Link>
  );
}

export function EditorialLanding({
  games,
  totalGames,
}: {
  games: LandingGame[];
  totalGames: number;
}) {
  const [theme, setTheme] = useState<Theme>("dark");
  const { data } = authClient.useSession();
  const user = data?.user;
  const username = user?.username ?? user?.name ?? "";
  const root = useRef<HTMLDivElement>(null);
  const counter = useRef<HTMLSpanElement>(null);

  const catalogue = games.filter((game) => game.coverUrl);
  const pool = catalogue.length >= 12 ? catalogue : games;
  const at = (index: number) => pool[index % pool.length] ?? games[0];

  const heroGames = Array.from({ length: 9 }, (_, index) => at(index));
  const galleryGames = Array.from({ length: 12 }, (_, index) => at(index + 2));
  const featured = at(0);
  const nextUp = at(11);
  const queue = at(7);
  const worlds = Array.from({ length: 4 }, (_, index) => at(index + 3));

  const galleryRows = [galleryGames.slice(0, 6), galleryGames.slice(6, 12)];

  const features = [
    {
      title: "Every game, one place.",
      description:
        "PC, console, and handheld in the same library. Stop keeping five wishlists and start keeping one story.",
      icon: Focus,
    },
    {
      title: "Rate it your way.",
      description:
        "A 1–10 score, hours played, and private notes. Status tells the story; the rating is yours.",
      icon: Sparkles,
    },
    {
      title: "See your taste take shape.",
      description: "Public stats, reviews, and a profile that says more than a backlog ever could.",
      icon: Headphones,
    },
  ] as const;

  useGSAP(
    () => {
      const media = gsap.matchMedia();

      media.add("(prefers-reduced-motion: reduce)", () => {
        if (counter.current) {
          counter.current.textContent = totalGames.toLocaleString("en-US");
        }
      });

      media.add("(prefers-reduced-motion: no-preference)", () => {
        const counterValue = {
          value: Math.max(0, totalGames - Math.min(42, totalGames)),
        };

        const intro = gsap.timeline({
          defaults: { ease: "power2.out" },
        });

        intro
          .from(
            ".gl-hero .gl-kicker, .gl-hero h1, .gl-hero p, .gl-hero-actions, .gl-counter",
            {
              y: 24,
              autoAlpha: 0,
              stagger: 0.08,
              duration: 0.7,
            },
            0,
          )
          .to(
            counterValue,
            {
              value: totalGames,
              duration: 2.2,
              ease: "power2.out",
              onUpdate: () => {
                if (counter.current) {
                  counter.current.textContent = Math.round(counterValue.value).toLocaleString(
                    "en-US",
                  );
                }
              },
            },
            0.15,
          );

        gsap.fromTo(
          ".gl-mosaic-inner",
          {
            rotationX: 18,
            rotationY: -24,
            rotationZ: -11,
            z: -150,
          },
          {
            rotationX: 4,
            rotationY: -4,
            rotationZ: -5,
            z: 0,
            ease: "none",
            scrollTrigger: {
              trigger: ".gl-hero",
              start: "top top",
              end: "bottom top",
              scrub: 0.7,
            },
          },
        );

        gsap.from(".gl-feature", {
          y: 30,
          stagger: 0.14,
          duration: 0.65,
          ease: "power3.out",
          scrollTrigger: {
            trigger: ".gl-features",
            start: "top 82%",
            once: true,
          },
        });

        gsap.from(".gl-feature-icon", {
          scale: 0.55,
          duration: 0.55,
          stagger: 0.14,
          ease: "back.out(1.5)",
          scrollTrigger: {
            trigger: ".gl-features",
            start: "top 82%",
            once: true,
          },
        });

        gsap.from(".gl-editorial-media", {
          scale: 0.78,
          yPercent: 8,
          ease: "none",
          scrollTrigger: {
            trigger: ".gl-editorial",
            start: "top 82%",
            end: "center 55%",
            scrub: 0.5,
          },
        });

        gsap
          .timeline({
            defaults: { ease: "power2.out" },
            scrollTrigger: {
              trigger: ".gl-editorial",
              start: "top 74%",
              once: true,
            },
          })
          .from(".gl-editorial-toolbar", {
            x: -45,
            duration: 0.45,
          })
          .from(".gl-editorial-status", { y: 28, duration: 0.45 }, "-=0.2")
          .from(".gl-editorial-question", { y: 18, scale: 0.85, duration: 0.4 }, "-=0.2")
          .from(".gl-editorial-result", { scale: 0.85, duration: 0.35 }, "-=0.1")
          .from(".gl-editorial-connector path", { drawSVG: "0%", duration: 0.55 }, "-=0.2");

        gsap.from(".gl-world-arrival", {
          y: 40,
          stagger: 0.12,
          duration: 0.7,
          ease: "power2.out",
          scrollTrigger: {
            trigger: ".gl-worlds",
            start: "top 80%",
            once: true,
          },
        });

        document.fonts.ready.then(() => ScrollTrigger.refresh());
      });

      return () => media.revert();
    },
    { scope: root, dependencies: [totalGames] },
  );

  return (
    <div className="gl-outer" data-theme={theme} ref={root}>
      <div className="gl-page" id="top">
        <a className="gl-skip" href="#catalog">
          Skip to catalog
        </a>

        <div className="gl-window-bar" aria-hidden="true">
          <span>
            <i />
            <i />
            <i />
          </span>
          <span>gamelist.app</span>
          <Maximize />
        </div>

        <header className="gl-header gl-wrap">
          <Link className="gl-logo" href="/">
            <span className="gl-logo-mark">GL</span>
            GameList
          </Link>

          <nav aria-label="Main navigation">
            <a href="#about">Our idea</a>
            <Link href="/games">Catalog</Link>
            <a href="#worlds">Worlds</a>
          </nav>

          <div className="gl-header-actions">
            {user ? (
              <Link href="/library" className="gl-account">
                <span className="gl-avatar">{initials(username)}</span>
                <span>{username}</span>
              </Link>
            ) : (
              <>
                <Link href="/login" className="gl-text-link">
                  Log in
                </Link>
                <Link href="/register" className="gl-pill gl-pill-sm">
                  Join free
                  <ArrowUpRight aria-hidden="true" />
                </Link>
              </>
            )}

            <button
              type="button"
              className="gl-icon-button"
              aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
              onClick={() => setTheme((current) => (current === "dark" ? "light" : "dark"))}
            >
              {theme === "dark" ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}
            </button>
          </div>
        </header>

        <main>
          <section className="gl-hero" aria-labelledby="gl-title">
            <div className="gl-mosaic" aria-hidden="true">
              <div className="gl-mosaic-inner">
                {[0, 1, 2].map((column) => (
                  <div className="gl-mosaic-col" key={column}>
                    {heroGames.slice(column * 3, column * 3 + 3).map((game, index) => (
                      <div className="gl-mosaic-tile" key={game.id}>
                        {game.coverUrl ? (
                          <img
                            src={game.coverUrl}
                            alt=""
                            loading={column === 1 && index === 0 ? "eager" : "lazy"}
                          />
                        ) : (
                          <span className="gl-cover-fallback">{game.name.slice(0, 2)}</span>
                        )}
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </div>

            <div className="gl-wrap gl-hero-content">
              <p className="gl-kicker">One library · every platform</p>
              <h1 id="gl-title">
                Good games.
                <br />
                <span>Better backlog.</span>
              </h1>
              <p>
                Track what you play, rate what you finish, and keep the reviews you want to share. A
                calmer home for the games you care about.
              </p>

              <div className="gl-hero-actions">
                <Link href="/games" className="gl-pill">
                  Explore the catalog
                  <ArrowRight aria-hidden="true" />
                </Link>
                <Link href="/register" className="gl-text-link">
                  Create a free account
                  <ArrowUpRight aria-hidden="true" />
                </Link>
              </div>

              <div className="gl-counter">
                <span className="gl-counter-icon">
                  <Users aria-hidden="true" />
                </span>
                <span>
                  <small>Frames of possibility</small>
                  <strong aria-label={`${totalGames} games in the catalog`}>
                    <span ref={counter} aria-hidden="true">
                      {totalGames.toLocaleString("en-US")}
                    </span>
                  </strong>
                </span>
              </div>
            </div>

            <div className="gl-hero-foot gl-wrap">
              <span>Find something worth keeping.</span>
              <a href="#about">
                Take a look
                <ArrowDown aria-hidden="true" />
              </a>
            </div>
          </section>

          <section className="gl-features gl-wrap" id="about" aria-label="How GameList works">
            <div className="gl-feature-grid">
              {features.map(({ title, description, icon: Icon }) => (
                <article className="gl-feature" key={title}>
                  <span className="gl-feature-icon">
                    <Icon aria-hidden="true" />
                  </span>
                  <h2>{title}</h2>
                  <p>{description}</p>
                </article>
              ))}
            </div>
          </section>

          <section className="gl-library" id="catalog" aria-labelledby="gl-library-title">
            <div className="gl-library-heading gl-wrap">
              <h2 id="gl-library-title">
                Find your next <span>favorite.</span>
              </h2>
              <p>A growing shelf of worlds to get lost in.</p>
            </div>

            <div className="gl-gallery">
              <div className="gl-gallery-tilt">
                {galleryRows.map((row, index) => (
                  <div
                    className="gl-lane"
                    key={index}
                    aria-label={index === 0 ? "First game row" : "Second game row"}
                  >
                    <div className={`gl-track ${index === 1 ? "gl-track-reverse" : ""}`}>
                      {[0, 1].map((copy) => (
                        <div
                          className="gl-group"
                          key={copy}
                          aria-hidden={copy ? "true" : undefined}
                        >
                          {row.map((game) => (
                            <GamePhoto game={game} key={`${game.id}-${copy}`} copy={copy === 1} />
                          ))}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="gl-gallery-footer gl-wrap">
              <span>A fresh perspective, in every frame.</span>
              <Link href="/games">
                Browse all games
                <ArrowRight aria-hidden="true" />
              </Link>
            </div>
          </section>

          <section className="gl-editorial gl-wrap" aria-labelledby="gl-editorial-title">
            <figure className="gl-editorial-figure">
              <div className="gl-editorial-stage">
                <div className="gl-editorial-media">
                  <Link
                    className="gl-editorial-photo"
                    href={`/games/${featured.slug}`}
                    aria-label={`Open ${featured.name}`}
                  >
                    {coverOrFallback(featured)}
                  </Link>
                  <Link
                    className="gl-editorial-open"
                    href={`/games/${featured.slug}`}
                    aria-label={`Open ${featured.name}`}
                  >
                    <ArrowUpRight aria-hidden="true" />
                  </Link>
                </div>

                <div className="gl-editorial-toolbar" role="group" aria-label="Featured game tools">
                  <Link href={`/games/${featured.slug}`} aria-label="Open featured game">
                    <ImageIcon aria-hidden="true" />
                  </Link>
                  <Link href="/library" aria-label="Open your library">
                    <Heart aria-hidden="true" />
                  </Link>
                  <Link href="/games" aria-label="Browse the catalog">
                    <LibraryBig aria-hidden="true" />
                  </Link>
                  <Link href="/users/demo_player" aria-label="View a profile">
                    <MessageCircle aria-hidden="true" />
                  </Link>
                </div>

                <div className="gl-editorial-status">
                  <span className="gl-status-avatar">GL</span>
                  <span className="gl-status-copy">
                    <small>Next in your backlog</small>
                    <strong>{featured.name}</strong>
                  </span>
                  <span className="gl-status-value">
                    <Star aria-hidden="true" />
                    {featured.rawgRating?.toFixed(1) ?? "—"}
                  </span>
                </div>

                <svg
                  className="gl-editorial-connector"
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <path d="M 86 61 H 94 Q 97 61 97 64 V 84 Q 97 87 94 87 H 79" />
                </svg>

                <Link
                  className="gl-editorial-card gl-editorial-question"
                  href={`/games/${queue.slug}`}
                  aria-label={`Preview ${queue.name}`}
                >
                  {coverOrFallback(queue)}
                  <strong>{queue.name}</strong>
                  <small>Where will it take you?</small>
                </Link>

                <Link
                  className="gl-editorial-card gl-editorial-result"
                  href={`/games/${nextUp.slug}`}
                  aria-label={`Preview ${nextUp.name}`}
                >
                  {coverOrFallback(nextUp)}
                  <strong>A new direction.</strong>
                </Link>
              </div>
              <figcaption>In the making. A little space to play.</figcaption>
            </figure>

            <div className="gl-editorial-content">
              <h2 id="gl-editorial-title">
                Make room for
                <br />
                your next <span>run.</span>
              </h2>
              <p>
                A different game can change everything. Follow a genre, a feeling, a spark. Give
                your next favorite somewhere to begin.
              </p>
              <div className="gl-editorial-actions">
                <Link href="/games" className="gl-pill">
                  Get started
                  <ArrowRight aria-hidden="true" />
                </Link>
                <Link href="/register" className="gl-text-link">
                  Keep your own list
                  <ArrowUpRight aria-hidden="true" />
                </Link>
              </div>
              <div className="gl-trust">
                <div className="gl-trust-item">
                  <Aperture aria-hidden="true" />
                  <span>
                    500+ games
                    <br />
                    at launch
                  </span>
                </div>
                <div className="gl-trust-item">
                  <BadgeCheck aria-hidden="true" />
                  <span>
                    RAWG metadata
                    <br />
                    imported locally
                  </span>
                </div>
                <div className="gl-trust-item">
                  <Compass aria-hidden="true" />
                  <span>
                    Your taste
                    <br />
                    your call
                  </span>
                </div>
              </div>
            </div>
          </section>

          <section className="gl-worlds" id="worlds" aria-labelledby="gl-worlds-title">
            <div className="gl-wrap">
              <h2 id="gl-worlds-title">
                The worlds
                <br />
                in the <span>frame.</span>
              </h2>
              <p>Different worlds. Endless sessions.</p>
            </div>

            <div className="gl-world-field">
              <svg viewBox="0 0 1120 390" preserveAspectRatio="none" aria-hidden="true">
                <path d="M -20 190 C 60 190 66 134 140 134 S 300 234 420 234 S 582 114 700 114 S 864 214 980 214 S 1080 170 1140 170" />
              </svg>
              <ul className="gl-worlds-list">
                {worlds.map((game, index) => (
                  <li className="gl-world-arrival" key={game.id}>
                    <Link
                      className="gl-world"
                      href={`/games/${game.slug}`}
                      aria-label={`View ${game.name}`}
                    >
                      <span
                        className="gl-world-plate"
                        style={
                          { "--tilt": `${index % 2 === 0 ? -7 : 7}deg` } as React.CSSProperties
                        }
                      >
                        <span className="gl-world-backplate" aria-hidden="true" />
                        <span className="gl-world-body">{coverOrFallback(game)}</span>
                        <span className="gl-world-caption">
                          <strong>{game.name}</strong>
                          <span>{game.genres[0]?.name ?? "World"}</span>
                        </span>
                      </span>
                      <span className="gl-world-specialty">
                        {yearOf(game.releasedAt) ?? "A world to explore"}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <Link className="gl-text-link" href="/games">
              Meet your next inspiration
              <ArrowUpRight aria-hidden="true" />
            </Link>
          </section>
        </main>

        <footer className="gl-footer gl-wrap">
          <div>
            <Link className="gl-logo" href="/">
              <span className="gl-logo-mark">GL</span>
              GameList
            </Link>
            <p>A fresh way to keep your games.</p>
          </div>
          <nav aria-label="Footer navigation">
            <a href="#about">Our idea</a>
            <Link href="/games">Catalog</Link>
            <Link href="/library">Library</Link>
          </nav>
          <small className="gl-demo-note">
            Game metadata comes from RAWG. Catalog counts and ratings are real data from the local
            GameList database.
          </small>
        </footer>
      </div>
    </div>
  );
}
