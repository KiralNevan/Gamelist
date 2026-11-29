import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";

export type PortfolioProject = {
  title: string;
  description: string;
  meta?: string;
  bgColor: string;
  image: string;
  imageAlt: string;
  href: string;
  isWide: boolean;
};

export default function Portfolio9({
  projects,
  title = "Creative solutions to improve your backlog",
  description = "Only those who risk going too far can possibly find out how far one can go.",
  actionHref = "/games?sort=popular",
  actionLabel = "Explore the catalog",
}: {
  projects: PortfolioProject[];
  title?: string;
  description?: string;
  actionHref?: string;
  actionLabel?: string;
}) {
  if (projects.length === 0) return null;

  return (
    <section className="bg-background py-16 sm:py-24" id="collections">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-10 flex flex-col items-start justify-between gap-6 md:flex-row md:items-end lg:mb-14">
          <div className="max-w-2xl">
            <p className="text-muted-foreground mb-3 text-[0.68rem] font-medium tracking-[0.2em] uppercase">
              Curated shelves
            </p>
            <h2 className="font-heading text-foreground text-3xl font-semibold tracking-[-0.04em] text-balance sm:text-4xl lg:text-5xl">
              {title}
            </h2>
            <p className="text-muted-foreground mt-4 max-w-xl text-base leading-7 sm:text-lg">
              {description}
            </p>
          </div>
          <Button
            asChild
            size="lg"
            className="rounded-full hover:-translate-y-0.5 hover:opacity-90"
          >
            <Link href={actionHref}>
              {actionLabel}
              <ArrowUpRight />
            </Link>
          </Button>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-12 lg:gap-6">
          {projects.map((project) => (
            <Link
              key={project.href}
              href={project.href}
              className={`group relative flex h-[380px] flex-col justify-between overflow-hidden rounded-[2rem] ${project.bgColor} ${
                project.isWide ? "md:col-span-7" : "md:col-span-5"
              } transition-all duration-300 hover:-translate-y-1 hover:shadow-xl sm:h-[430px] lg:h-[470px]`}
            >
              <div className="absolute inset-x-7 top-7 z-20 flex flex-col gap-2 sm:inset-x-9 sm:top-9">
                <p className="text-[0.62rem] font-bold tracking-[0.18em] text-white/65 uppercase">
                  {project.meta ?? "From the catalog"}
                </p>
                <h3 className="line-clamp-2 pr-12 text-2xl font-bold tracking-[-0.03em] text-white sm:text-3xl">
                  {project.title}
                </h3>
                <p className="line-clamp-2 max-w-md text-sm leading-relaxed text-white/85 sm:text-[0.95rem]">
                  {project.description}
                </p>
              </div>

              <span className="absolute top-7 right-6 z-20 grid size-9 place-items-center rounded-full border border-white/25 bg-white/10 text-white transition-colors group-hover:bg-white group-hover:text-black sm:top-8 sm:right-8">
                <ArrowUpRight className="size-4" />
              </span>

              <div className="relative mt-auto h-[54%] w-full overflow-hidden">
                <div className="absolute inset-x-7 top-0 bottom-0 overflow-hidden rounded-t-[1.4rem] border border-white/20 bg-black/10 shadow-2xl shadow-black/25 sm:inset-x-9">
                  <Image
                    src={project.image}
                    alt={project.imageAlt}
                    fill
                    loading="eager"
                    sizes="(max-width: 768px) 100vw, 60vw"
                    className="object-cover object-top transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
