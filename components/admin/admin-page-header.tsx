export function AdminPageHeader({
  kicker,
  title,
  description,
  actions,
}: {
  kicker?: string;
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div>
        {kicker ? (
          <p className="text-muted-foreground text-[0.68rem] font-medium tracking-[0.2em] uppercase">
            {kicker}
          </p>
        ) : null}
        <h1 className="font-heading mt-2 text-3xl font-semibold tracking-[-0.04em]">{title}</h1>
        {description ? (
          <p className="text-muted-foreground mt-2 max-w-2xl text-sm leading-6">{description}</p>
        ) : null}
      </div>
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
    </div>
  );
}
