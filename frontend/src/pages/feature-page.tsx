import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

type FeaturePageProps = {
  title: string;
  description: string;
  nextPath?: string;
  nextLabel?: string;
};

export function FeaturePage({
  title,
  description,
  nextPath = "/",
  nextLabel = "Back to overview",
}: FeaturePageProps) {
  return (
    <section className="rounded-2xl border border-border bg-surface p-7 sm:p-10">
      <p className="text-xs font-semibold uppercase tracking-widest text-brand">
        Campus Commons
      </p>

      <h2 className="mt-3 text-2xl font-bold tracking-tight text-ink">
        {title}
      </h2>

      <p className="mt-3 max-w-xl text-sm leading-7 text-muted">
        {description}
      </p>

      <Link
        to={nextPath}
        className="mt-7 inline-flex items-center gap-2 rounded-xl bg-brand-solid px-4 py-3 text-sm font-semibold !text-white transition-colors hover:bg-brand-solid-hover"
      >
        <ArrowLeft size={16} />
        {nextLabel}
      </Link>
    </section>
  );
}




