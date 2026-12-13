import { useEffect, useState, type FormEvent } from "react";
import {
  Plus,
  PackageOpen,
  MapPin,
  Pencil,
  X,
  LoaderCircle,
  RefreshCw,
  CheckCircle2,
  Ban,
  AlertCircle,
} from "lucide-react";
import { toast } from "sonner";

import {
  useResourceCategories,
  useMyListings,
  useCreateResource,
  useUpdateResource,
  useUpdateResourceStatus,
} from "../features/resources/hooks/use-resources";

import type {
  MyResourceListing,
  ResourcePayload,
  ResourceStatus,
} from "../features/resources/types/resource.types";

import { getApiErrorMessage } from "../lib/api-error";

const currencyFormatter = new Intl.NumberFormat("en-NG", {
  style: "currency",
  currency: "NGN",
  maximumFractionDigits: 2,
});

function formatPrice(priceInKobo: number) {
  if (priceInKobo === 0) return "Free to use";
  return `${currencyFormatter.format(priceInKobo / 100)} / day`;
}

const statusStyles: Record<ResourceStatus, string> = {
  ACTIVE: "bg-emerald-500/10 text-emerald-600",
  INACTIVE: "bg-stone text-muted",
  UNAVAILABLE: "bg-amber-500/10 text-amber-600",
};

const statusLabels: Record<ResourceStatus, string> = {
  ACTIVE: "Active",
  INACTIVE: "Inactive",
  UNAVAILABLE: "Unavailable",
};

type ListingFormProps = {
  listing: MyResourceListing | null;
  categories: { id: string; name: string }[];
  isSaving: boolean;
  onCancel: () => void;
  onSubmit: (payload: ResourcePayload) => Promise<void>;
};

function ListingForm({
  listing,
  categories,
  isSaving,
  onCancel,
  onSubmit,
}: ListingFormProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState("");
  const [price, setPrice] = useState("");
  const [categoryId, setCategoryId] = useState("");

  useEffect(() => {
    setTitle(listing?.title ?? "");
    setDescription(listing?.description ?? "");
    setLocation(listing?.location ?? "");
    setPrice(
      listing ? String(listing.pricePerDayKobo / 100) : "",
    );
    setCategoryId(listing?.categoryId ?? "");
  }, [listing]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const numericPrice = Number(price);

    if (!Number.isFinite(numericPrice) || numericPrice < 0) {
      toast.error("Enter a valid daily price.");
      return;
    }

    if (!Number.isInteger(numericPrice * 100)) {
      toast.error("Price can have a maximum of two decimal places.");
      return;
    }

    await onSubmit({
      title: title.trim(),
      description: description.trim(),
      location: location.trim(),
      pricePerDayKobo: Math.round(numericPrice * 100),
      categoryId,
    });
  }

  const inputClass =
    "mt-2 w-full rounded-xl border border-border bg-page px-4 py-3 text-sm text-ink outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/10";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4 backdrop-blur-sm">
      <div className="my-auto w-full max-w-2xl overflow-hidden rounded-3xl border border-border bg-surface shadow-2xl">
        <div className="flex items-center justify-between border-b border-border px-6 py-5 sm:px-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand">
              Resource management
            </p>
            <h2 className="mt-1 font-display text-xl font-bold text-ink">
              {listing ? "Edit resource" : "List a resource"}
            </h2>
          </div>

          <button
            type="button"
            onClick={onCancel}
            disabled={isSaving}
            className="rounded-xl border border-border p-2 text-muted transition hover:bg-page hover:text-ink"
            aria-label="Close form"
          >
            <X size={19} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-6 sm:p-8">
          <div>
            <label className="text-sm font-semibold text-ink">
              Resource title
            </label>
            <input
              required
              minLength={3}
              maxLength={120}
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="e.g. Epson Projector"
              className={inputClass}
            />
            <p className="mt-1 hidden text-xs text-muted sm:block">
              3–120 characters.
            </p>
          </div>

          <div>
            <label className="text-sm font-semibold text-ink">
              Description
            </label>
            <textarea
              required
              minLength={10}
              maxLength={2000}
              rows={4}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Describe the resource, its condition and what it can be used for..."
              className={`${inputClass} resize-y`}
            />
            <p className="mt-1 hidden text-xs text-muted sm:block">
              10–2,000 characters.
            </p>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label className="text-sm font-semibold text-ink">
                Category
              </label>
              <select
                required
                value={categoryId}
                onChange={(event) => setCategoryId(event.target.value)}
                className={inputClass}
              >
                <option value="">Select a category</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-sm font-semibold text-ink">
                Location
              </label>
              <input
                required
                minLength={2}
                maxLength={150}
                value={location}
                onChange={(event) => setLocation(event.target.value)}
                placeholder="e.g. OAU, Computer Science"
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <label className="text-sm font-semibold text-ink">
              Daily usage fee (₦)
            </label>
            <div className="relative mt-2">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm font-semibold text-muted">
                ₦
              </span>
              <input
                required
                type="number"
                min="0"
                step="0.01"
                value={price}
                onChange={(event) => setPrice(event.target.value)}
                placeholder="1500"
                className="w-full rounded-xl border border-border bg-page py-3 pl-9 pr-4 text-sm text-ink outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/10"
              />
            </div>
            <p className="mt-1 hidden text-xs text-muted sm:block">
              Enter 0 if the resource is free to use.
            </p>
          </div>

          <div className="flex flex-col-reverse gap-3 border-t border-border pt-5 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onCancel}
              disabled={isSaving}
              className="rounded-xl border border-border px-5 py-3 text-sm font-semibold text-muted transition hover:bg-page"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={isSaving || categories.length === 0}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-solid px-6 py-3 text-sm font-semibold text-white transition hover:bg-brand-solid-hover disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSaving ? (
                <LoaderCircle size={17} className="animate-spin" />
              ) : (
                <CheckCircle2 size={17} />
              )}
              {isSaving
                ? "Saving..."
                : listing
                  ? "Save changes"
                  : "Publish resource"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function ListingCard({
  listing,
  isUpdating,
  onEdit,
  onStatusChange,
}: {
  listing: MyResourceListing;
  isUpdating: boolean;
  onEdit: () => void;
  onStatusChange: (status: ResourceStatus) => void;
}) {
  return (
    <article className="overflow-hidden rounded-2xl border border-border bg-surface transition-all duration-200 hover:border-brand/40 hover:shadow-lg hover:shadow-ink/5">
      <div className="relative flex min-h-24 items-start justify-between overflow-hidden bg-stone p-4 sm:min-h-32 sm:p-5">
        <div className="absolute -right-8 -top-10 h-36 w-36 rounded-full border border-ink/10" />
        <div className="absolute -right-2 -top-4 h-24 w-24 rounded-full border border-ink/10" />

        <div className="relative z-10 flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-surface text-brand sm:h-11 sm:w-11">
          <PackageOpen size={21} />
        </div>

        <span className="relative z-10 rounded-full border border-border bg-surface px-3 py-1.5 text-[11px] font-semibold text-muted">
          {listing.category.name}
        </span>
      </div>

      <div className="space-y-3 p-4 sm:space-y-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="font-display text-base font-bold leading-snug text-ink sm:text-lg">
              {listing.title}
            </h3>
            <p className="mt-1 line-clamp-2 text-sm leading-6 text-muted">
              {listing.description}
            </p>
          </div>

          <span
            className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold ${statusStyles[listing.status]}`}
          >
            {statusLabels[listing.status]}
          </span>
        </div>

        <div className="flex items-center gap-2 text-xs text-muted">
          <MapPin size={14} className="shrink-0 text-brand" />
          <span className="truncate">{listing.location}</span>
        </div>

        <div className="border-t border-border pt-4">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-muted">
            Daily usage fee
          </p>
          <p className="mt-1 text-base font-bold text-ink">
            {formatPrice(listing.pricePerDayKobo)}
          </p>
        </div>

        <div className="flex flex-col gap-3 border-t border-border pt-3 sm:pt-4">
          <div>
            <label className="text-xs font-semibold text-muted">
              Listing status
            </label>
            <select
              value={listing.status}
              disabled={isUpdating}
              onChange={(event) =>
                onStatusChange(event.target.value as ResourceStatus)
              }
              className="mt-2 min-h-11 w-full rounded-xl border border-border bg-page px-3 py-2.5 text-xs font-semibold text-ink outline-none focus:border-brand disabled:opacity-60"
            >
              <option value="ACTIVE">Active — visible in Explore</option>
              <option value="INACTIVE">Inactive — hidden</option>
              <option value="UNAVAILABLE">Unavailable</option>
            </select>
          </div>

          <button
            type="button"
            onClick={onEdit}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-ink transition hover:border-brand hover:bg-brand-light hover:text-brand"
          >
            <Pencil size={15} />
            Edit listing
          </button>
        </div>
      </div>
    </article>
  );
}

export function MyListingsPage() {
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingListing, setEditingListing] =
    useState<MyResourceListing | null>(null);

  const {
    data: listings = [],
    isPending,
    isError,
    error,
    refetch,
    isFetching,
  } = useMyListings();

  const {
    data: categories = [],
    isPending: categoriesLoading,
    isError: categoriesError,
  } = useResourceCategories();

  const createMutation = useCreateResource();
  const updateMutation = useUpdateResource();
  const statusMutation = useUpdateResourceStatus();

  const isSaving = createMutation.isPending || updateMutation.isPending;

  const activeCount = listings.filter(
    (item) => item.status === "ACTIVE",
  ).length;

  const unavailableCount = listings.filter(
    (item) => item.status === "UNAVAILABLE",
  ).length;

  function openCreateForm() {
    setEditingListing(null);
    setIsFormOpen(true);
  }

  function openEditForm(listing: MyResourceListing) {
    setEditingListing(listing);
    setIsFormOpen(true);
  }

  async function handleSubmit(payload: ResourcePayload) {
    try {
      if (editingListing) {
        await updateMutation.mutateAsync({
          id: editingListing.id,
          payload,
        });
        toast.success("Resource updated successfully.");
      } else {
        await createMutation.mutateAsync(payload);
        toast.success("Resource published successfully.");
      }

      setIsFormOpen(false);
      setEditingListing(null);
    } catch (submissionError) {
      toast.error(
        getApiErrorMessage(
          submissionError,
          "We couldn't save this resource.",
        ),
      );
    }
  }

  async function handleStatusChange(
    id: string,
    status: ResourceStatus,
  ) {
    try {
      await statusMutation.mutateAsync({ id, status });
      toast.success(`Listing marked as ${statusLabels[status].toLowerCase()}.`);
    } catch (statusError) {
      toast.error(
        getApiErrorMessage(
          statusError,
          "We couldn't update the listing status.",
        ),
      );
    }
  }

  const formUnavailable = categoriesLoading || categoriesError;

  return (
    <section className="mx-auto w-full max-w-7xl space-y-8">
      <div className="relative overflow-hidden rounded-[1.6rem] bg-[#252D39] px-5 py-6 text-white sm:rounded-3xl sm:px-10 sm:py-10">
        <div className="absolute -right-16 -top-28 h-80 w-80 rounded-full border border-white/10" />
        <div className="absolute -right-2 -top-14 h-56 w-56 rounded-full border border-white/10" />

        <div className="relative z-10 flex flex-col justify-between gap-5 sm:flex-row sm:items-end sm:gap-6">
          <div className="max-w-xl">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#E58A70]">
              Your resources
            </p>
            <h2 className="mt-3 font-display text-[2rem] font-bold leading-tight tracking-tight sm:text-4xl">
              My listings
            </h2>
            <p className="mt-3 max-w-sm text-sm leading-6 text-white/70 sm:leading-7">
              Manage the equipment, materials and resources you share
              with your campus community.
            </p>
          </div>

          <button
            type="button"
            onClick={openCreateForm}
            disabled={formUnavailable}
            className="relative z-10 inline-flex min-h-12 w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-[#E16B4A] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#ca593b] disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
          >
            <Plus size={18} />
            Add a resource
          </button>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2 sm:gap-4">
        <div className="min-w-0 rounded-2xl border border-border bg-surface p-3 sm:p-5">
          <div className="flex items-center justify-between">
            <p className="text-[9px] font-bold uppercase leading-tight tracking-wider text-muted sm:text-xs">
              Total listings
            </p>
            <PackageOpen size={19} className="text-brand" />
          </div>
          <p className="mt-3 font-display text-2xl font-bold text-ink sm:text-3xl">
            {isPending ? "—" : listings.length}
          </p>
          <p className="mt-1 hidden text-xs text-muted sm:block">Resources you have listed</p>
        </div>

        <div className="min-w-0 rounded-2xl border border-border bg-surface p-3 sm:p-5">
          <div className="flex items-center justify-between">
            <p className="text-[9px] font-bold uppercase leading-tight tracking-wider text-muted sm:text-xs">
              Active listings
            </p>
            <CheckCircle2 size={19} className="text-emerald-600" />
          </div>
          <p className="mt-3 font-display text-2xl font-bold text-ink sm:text-3xl">
            {isPending ? "—" : activeCount}
          </p>
          <p className="mt-1 hidden text-xs text-muted sm:block">Visible in Explore</p>
        </div>

        <div className="min-w-0 rounded-2xl border border-border bg-surface p-3 sm:p-5">
          <div className="flex items-center justify-between">
            <p className="text-[9px] font-bold uppercase leading-tight tracking-wider text-muted sm:text-xs">
              Unavailable
            </p>
            <Ban size={19} className="text-amber-600" />
          </div>
          <p className="mt-3 font-display text-2xl font-bold text-ink sm:text-3xl">
            {isPending ? "—" : unavailableCount}
          </p>
          <p className="mt-1 hidden text-xs text-muted sm:block">Temporarily unavailable</p>
        </div>
      </div>

      <div className="space-y-4 sm:space-y-5">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand">
              Resource management
            </p>
            <h3 className="mt-2 font-display text-2xl font-bold text-ink">
              Your collection
            </h3>
            <p className="mt-1 text-sm text-muted">
              Update details and control the availability of your resources.
            </p>
          </div>

          {!isPending && !isError && (
            <button
              type="button"
              onClick={() => refetch()}
              disabled={isFetching}
              className="inline-flex items-center gap-2 self-start rounded-xl border border-border bg-surface px-4 py-2.5 text-xs font-semibold text-muted transition hover:border-brand hover:text-brand disabled:opacity-50 sm:self-auto"
            >
              <RefreshCw
                size={14}
                className={isFetching ? "animate-spin" : ""}
              />
              Refresh
            </button>
          )}
        </div>

        {isPending ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 xl:grid-cols-3">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="overflow-hidden rounded-2xl border border-border bg-surface"
              >
                <div className="h-32 animate-pulse bg-stone" />
                <div className="space-y-3 p-4 sm:space-y-4 sm:p-5">
                  <div className="h-5 w-3/4 animate-pulse rounded bg-stone" />
                  <div className="h-4 w-full animate-pulse rounded bg-stone" />
                  <div className="h-10 animate-pulse rounded bg-stone" />
                </div>
              </div>
            ))}
          </div>
        ) : isError ? (
          <div className="rounded-2xl border border-border bg-surface px-6 py-12 text-center">
            <AlertCircle size={32} className="mx-auto text-muted" />
            <h3 className="mt-4 font-display text-lg font-bold text-ink">
              We couldn't load your listings
            </h3>
            <p className="mt-2 text-sm text-muted">
              {error instanceof Error
                ? error.message
                : "Something went wrong while fetching your resources."}
            </p>
            <button
              type="button"
              onClick={() => refetch()}
              className="mt-5 rounded-xl bg-brand-solid px-5 py-3 text-sm font-semibold text-white hover:bg-brand-solid-hover"
            >
              Try again
            </button>
          </div>
        ) : listings.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-surface px-6 py-14 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-stone text-brand">
              <PackageOpen size={25} />
            </div>
            <h3 className="mt-4 font-display text-lg font-bold text-ink">
              Your collection starts here
            </h3>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted">
              You haven't listed any resources yet. Add equipment,
              materials or other useful items for your campus community.
            </p>
            <button
              type="button"
              onClick={openCreateForm}
              disabled={formUnavailable}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-brand-solid px-5 py-3 text-sm font-semibold text-white hover:bg-brand-solid-hover disabled:opacity-50"
            >
              <Plus size={16} />
              List your first resource
            </button>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between">
              <p className="text-xs text-muted">
                {listings.length} {listings.length === 1 ? "listing" : "listings"}
              </p>
              {isFetching && (
                <span className="text-xs text-muted">Updating...</span>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 xl:grid-cols-3">
              {listings.map((listing) => (
                <ListingCard
                  key={listing.id}
                  listing={listing}
                  isUpdating={
                    statusMutation.isPending &&
                    statusMutation.variables?.id === listing.id
                  }
                  onEdit={() => openEditForm(listing)}
                  onStatusChange={(status) =>
                    handleStatusChange(listing.id, status)
                  }
                />
              ))}
            </div>
          </>
        )}
      </div>

      {isFormOpen && (
        <ListingForm
          listing={editingListing}
          categories={categories}
          isSaving={isSaving}
          onCancel={() => {
            if (!isSaving) {
              setIsFormOpen(false);
              setEditingListing(null);
            }
          }}
          onSubmit={handleSubmit}
        />
      )}
    </section>
  );
}



