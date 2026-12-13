import { useDeferredValue, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  MapPin,
  PackageOpen,
  Search,
  X,
} from "lucide-react";

import {
  useResourceCategories,
  useResources,
} from "../features/resources/hooks/use-resources";
import type { Resource } from "../features/resources/types/resource.types";

const PAGE_SIZE = 12;

const currencyFormatter = new Intl.NumberFormat("en-NG", {
  style: "currency",
  currency: "NGN",
  maximumFractionDigits: 0,
});

function formatDailyPrice(priceInKobo: number) {
  if (priceInKobo === 0) return "Free to use";

  return `${currencyFormatter.format(priceInKobo / 100)} / day`;
}

function ResourceCard({ resource }: { resource: Resource }) {
  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-surface transition-all duration-200 hover:-translate-y-1 hover:border-brand/40 hover:shadow-lg hover:shadow-ink/5">
      <div className="relative flex min-h-28 items-start justify-between overflow-hidden bg-stone p-4 sm:min-h-36 sm:p-5">
        <div className="absolute -right-8 -top-10 h-36 w-36 rounded-full border border-ink/10" />
        <div className="absolute -right-2 -top-4 h-24 w-24 rounded-full border border-ink/10" />

        <div className="relative z-10 flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-surface text-brand">
          <PackageOpen size={21} strokeWidth={1.7} />
        </div>

        <span className="relative z-10 rounded-full border border-border bg-surface px-3 py-1.5 text-[11px] font-semibold text-muted">
          {resource.category.name}
        </span>

        <div className="absolute bottom-4 left-5 right-5">
          <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted">
            Campus resource
          </span>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <div className="flex-1">
          <h3 className="font-display text-lg font-bold leading-snug text-ink transition-colors group-hover:text-brand">
            {resource.title}
          </h3>

          <p className="mt-2 line-clamp-2 text-sm leading-6 text-muted">
            {resource.description}
          </p>

          <div className="mt-4 flex items-center gap-2 text-xs text-muted">
            <MapPin size={14} className="shrink-0 text-brand" />
            <span className="truncate">{resource.location}</span>
          </div>
        </div>

        <div className="mt-5 flex flex-col items-stretch gap-3 border-t border-border pt-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-muted">
              Usage fee
            </p>
            <p className="mt-1 text-sm font-bold text-ink">
              {formatDailyPrice(resource.pricePerDayKobo)}
            </p>
          </div>

          <Link
            to={`/resources/${resource.id}`}
            className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg bg-brand-solid px-3 py-2 text-xs font-semibold !text-white transition-colors hover:bg-brand-solid-hover"
          >
            View details
            <ArrowRight size={14} />
          </Link>
        </div>

        <p className="mt-4 text-xs text-muted">
          Shared by{" "}
          <span className="font-semibold text-ink">
            {resource.owner.fullName}
          </span>
        </p>
      </div>
    </article>
  );
}

function ResourceCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-surface">
      <div className="h-36 animate-pulse bg-stone" />
      <div className="space-y-4 p-5">
        <div className="h-5 w-3/4 animate-pulse rounded bg-stone" />
        <div className="h-4 w-full animate-pulse rounded bg-stone" />
        <div className="h-4 w-2/3 animate-pulse rounded bg-stone" />
        <div className="mt-6 h-10 animate-pulse rounded bg-stone" />
      </div>
    </div>
  );
}

export function ExplorePage() {
  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [page, setPage] = useState(1);

  const deferredSearch = useDeferredValue(search.trim());

  const {
    data: categories = [],
    isPending: categoriesLoading,
  } = useResourceCategories();

  const {
    data,
    isPending,
    isError,
    error,
    refetch,
    isFetching,
  } = useResources({
    page,
    limit: PAGE_SIZE,
    ...(deferredSearch ? { search: deferredSearch } : {}),
    ...(categoryId ? { categoryId } : {}),
  });

  const resources = data?.resources ?? [];
  const pagination = data?.pagination;

  const hasFilters = Boolean(search || categoryId);

  function clearFilters() {
    setSearch("");
    setCategoryId("");
    setPage(1);
  }

  return (
    <section className="mx-auto w-full max-w-7xl space-y-6 sm:space-y-8">
      <div className="space-y-5 lg:hidden">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-brand">
            Campus Commons marketplace
          </p>
          <h1 className="mt-2 max-w-sm font-display text-3xl font-bold leading-tight tracking-tight text-ink">
            Find what you need.
            <span className="block text-brand">Right on campus.</span>
          </h1>
          <p className="mt-2 text-sm leading-6 text-muted">
            Discover equipment, materials and useful resources shared by your campus community.
          </p>
        </div>

        <div className="flex min-h-14 items-center gap-3 rounded-2xl border border-border bg-surface px-4 shadow-sm">
          <Search size={19} className="shrink-0 text-brand" />
          <input
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            placeholder="What are you looking for?"
            className="min-w-0 flex-1 bg-transparent py-3 text-sm text-ink outline-none placeholder:text-muted"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label="Clear search"
              className="rounded-lg p-2 text-muted hover:bg-page"
            >
              <X size={16} />
            </button>
          )}
        </div>
      </div>
      <div className="relative hidden overflow-hidden rounded-3xl bg-[#252D39] px-6 py-9 text-white sm:px-10 sm:py-12">
        <div className="absolute -right-16 -top-28 h-80 w-80 rounded-full border border-white/10" />
        <div className="absolute -right-2 -top-14 h-56 w-56 rounded-full border border-white/10" />

        <div className="relative z-10 max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#E58A70]">
            Discover what's available
          </p>

          <h1 className="mt-4 font-display text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
            Find what you need.
            <br />
            <span className="text-[#E58A70]">Share what you have.</span>
          </h1>

          <p className="mt-4 max-w-lg text-sm leading-7 text-white/70">
            Explore useful equipment, academic materials and resources
            made available by members of your campus community.
          </p>
        </div>

        <div className="relative z-10 mt-8 flex max-w-2xl items-center gap-3 rounded-xl border border-white/10 bg-white px-4 py-2 shadow-xl sm:py-3">
          <Search size={19} className="shrink-0 text-[#718397]" />

          <input
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            placeholder="Search equipment, materials, locations..."
            className="min-w-0 flex-1 bg-transparent text-sm text-[#252D39] outline-none placeholder:text-[#8B929A]"
          />

          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label="Clear search"
              className="rounded-md p-1 text-[#718397] hover:bg-[#EDEAE2]"
            >
              <X size={16} />
            </button>
          )}
        </div>
      </div>

      <div className="space-y-5">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand">
              The community collection
            </p>
            <h2 className="mt-2 font-display text-2xl font-bold text-ink">
              Explore resources
            </h2>
            <p className="mt-1 text-sm text-muted">
              Find something useful for your next project or activity.
            </p>
          </div>

          {pagination && (
            <p className="text-sm text-muted">
              <span className="font-semibold text-ink">
                {pagination.total}
              </span>{" "}
              {pagination.total === 1 ? "resource" : "resources"} available
            </p>
          )}
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-hide">
          <button
            type="button"
            onClick={() => {
              setCategoryId("");
              setPage(1);
            }}
            className={`shrink-0 whitespace-nowrap rounded-full border px-4 py-2.5 text-xs font-semibold transition-colors ${
              !categoryId
                ? "border-brand bg-brand-light text-brand"
                : "border-border bg-surface text-muted hover:border-brand/50 hover:text-ink"
            }`}
          >
            All resources
          </button>

          {categoriesLoading ? (
            <span className="px-3 py-2 text-xs text-muted">
              Loading categories...
            </span>
          ) : (
            categories.map((category) => (
              <button
                key={category.id}
                type="button"
                onClick={() => {
                  setCategoryId(category.id);
                  setPage(1);
                }}
                className={`shrink-0 whitespace-nowrap rounded-full border px-4 py-2.5 text-xs font-semibold transition-colors ${
                  categoryId === category.id
                    ? "border-brand bg-brand-light text-brand"
                    : "border-border bg-surface text-muted hover:border-brand/50 hover:text-ink"
                }`}
              >
                {category.name}
              </button>
            ))
          )}
        </div>
      </div>

      {isPending ? (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <ResourceCardSkeleton key={index} />
          ))}
        </div>
      ) : isError ? (
        <div className="rounded-2xl border border-border bg-surface px-6 py-12 text-center">
          <PackageOpen className="mx-auto text-muted" size={32} />
          <h3 className="mt-4 font-display text-lg font-bold text-ink">
            We couldn't load the resources
          </h3>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted">
            {error instanceof Error
              ? error.message
              : "Something went wrong while fetching resources."}
          </p>
          <button
            type="button"
            onClick={() => refetch()}
            className="mt-5 rounded-xl bg-brand-solid px-5 py-3 text-sm font-semibold !text-white hover:bg-brand-solid-hover"
          >
            Try again
          </button>
        </div>
      ) : resources.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-surface px-6 py-14 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-stone text-brand">
            <PackageOpen size={25} />
          </div>
          <h3 className="mt-4 font-display text-lg font-bold text-ink">
            {hasFilters ? "No matching resources" : "Nothing here yet"}
          </h3>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted">
            {hasFilters
              ? "Try a different search or category to find what you're looking for."
              : "There are no active resources available at the moment. Check back soon."}
          </p>
          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="mt-5 text-sm font-semibold text-brand hover:underline"
            >
              Clear filters
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="flex items-center justify-between">
            <p className="text-xs text-muted">
              Showing{" "}
              <span className="font-semibold text-ink">
                {resources.length}
              </span>{" "}
              results
            </p>

            {isFetching && (
              <span className="text-xs text-muted">Updating results...</span>
            )}
          </div>

          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {resources.map((resource) => (
              <ResourceCard key={resource.id} resource={resource} />
            ))}
          </div>

          {pagination && pagination.totalPages > 1 && (
            <div className="flex flex-col items-center justify-between gap-4 border-t border-border pt-6 sm:flex-row">
              <p className="text-xs text-muted">
                Page {pagination.page} of {pagination.totalPages}
              </p>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((current) => current - 1)}
                  className="inline-flex items-center gap-2 rounded-lg border border-border bg-surface px-4 py-2.5 text-xs font-semibold text-ink transition-colors hover:border-brand disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronLeft size={15} />
                  Previous
                </button>

                <button
                  type="button"
                  disabled={page >= pagination.totalPages}
                  onClick={() => setPage((current) => current + 1)}
                  className="inline-flex items-center gap-2 rounded-lg border border-border bg-surface px-4 py-2.5 text-xs font-semibold text-ink transition-colors hover:border-brand disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Next
                  <ChevronRight size={15} />
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
}


