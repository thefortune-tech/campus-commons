import { useEffect, useState, type FormEvent } from "react";
import {
  UserRound,
  Mail,
  Phone,
  FileText,
  Camera,
  ShieldCheck,
  CalendarDays,
  Package,
  ClipboardList,
  LoaderCircle,
  Save,
  Pencil,
  RefreshCw,
} from "lucide-react";
import { toast } from "sonner";

import {
  useMyProfile,
  useUpdateMyProfile,
} from "../features/profiles/hooks/use-profile";

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-NG", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(value));
}

function getInitials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function ProfilePage() {
  const { data: profile, isLoading, isError, refetch } = useMyProfile();
  const updateProfile = useUpdateMyProfile();

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [bio, setBio] = useState("");
  const [profileImageUrl, setProfileImageUrl] = useState("");
  const [isEditing, setIsEditing] = useState(false);

  useEffect(() => {
    if (!profile) return;

    setFullName(profile.fullName);
    setPhone(profile.phone ?? "");
    setBio(profile.bio ?? "");
    setProfileImageUrl(profile.profileImageUrl ?? "");
  }, [profile]);

  function handleCancel() {
    if (!profile) return;

    setFullName(profile.fullName);
    setPhone(profile.phone ?? "");
    setBio(profile.bio ?? "");
    setProfileImageUrl(profile.profileImageUrl ?? "");
    setIsEditing(false);
  }
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (fullName.trim().length < 2) {
      toast.error("Full name must contain at least 2 characters.");
      return;
    }

    const imageUrl = profileImageUrl.trim();

    if (imageUrl && !/^https:\/\/.+/i.test(imageUrl)) {
      toast.error("Profile image URL must start with https://");
      return;
    }

    try {
      await updateProfile.mutateAsync({
        fullName: fullName.trim(),
        phone: phone.trim() || null,
        bio: bio.trim() || null,
        profileImageUrl: imageUrl || null,
      });

      toast.success("Your profile has been updated.");
      setIsEditing(false);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Unable to update your profile.";

      toast.error(message);
    }
  }

  if (isLoading) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center text-muted">
        <LoaderCircle size={30} className="animate-spin text-brand" />
        <p className="mt-3 text-sm">Loading your profile...</p>
      </div>
    );
  }

  if (isError || !profile) {
    return (
      <section className="rounded-2xl border border-border bg-surface px-6 py-14 text-center">
        <UserRound size={32} className="mx-auto text-muted" />
        <h2 className="mt-4 text-lg font-semibold text-ink">
          We couldn't load your profile
        </h2>
        <p className="mt-2 text-sm text-muted">
          Check your connection and try again.
        </p>
        <button
          type="button"
          onClick={() => void refetch()}
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-brand-solid px-4 py-2.5 text-sm font-semibold text-white"
        >
          <RefreshCw size={15} />
          Try again
        </button>
      </section>
    );
  }

  const isVerified = Boolean(profile.emailVerifiedAt);

  return (
    <div className="mx-auto max-w-5xl space-y-5 sm:space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand">
          Account
        </p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-ink sm:text-3xl">
          My profile
        </h1>
        <p className="mt-2 text-sm leading-6 text-muted">
          Manage your personal information and how you appear in Campus Commons.
        </p>
      </div>

      <section className="overflow-hidden rounded-2xl border border-border bg-surface shadow-sm">
        <div className="h-20 bg-brand-light sm:h-32" />

        <div className="px-4 pb-5 sm:px-8 sm:pb-6">
          <div className="-mt-9 flex flex-col gap-3 sm:-mt-12 sm:flex-row sm:items-end sm:gap-4">
            {profileImageUrl.trim() ? (
              <img
                src={profileImageUrl}
                alt={fullName || "Profile"}
                className="h-20 w-20 rounded-2xl border-4 border-surface bg-page object-cover sm:h-28 sm:w-28"
                onError={(event) => {
                  event.currentTarget.style.display = "none";
                }}
              />
            ) : (
              <div className="flex h-20 w-20 items-center justify-center rounded-2xl border-4 border-surface bg-brand-solid text-2xl font-bold text-white sm:h-28 sm:w-28">
                {getInitials(profile.fullName) || <UserRound size={30} />}
              </div>
            )}

            <div className="min-w-0 flex-1 pb-1">
              <h2 className="truncate text-xl font-bold text-ink">
                {profile.fullName}
              </h2>
              <p className="mt-1 text-sm text-muted">{profile.email}</p>
            </div>

            <div className="flex flex-wrap gap-2 pb-1">
              <span className="rounded-full bg-brand-light px-3 py-1.5 text-xs font-semibold capitalize text-brand">
                {profile.role.toLowerCase().replaceAll("_", " ")}
              </span>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${
                  isVerified
                    ? "bg-emerald-100 text-emerald-800 dark:bg-[#A8C5A0] dark:text-[#252D39]"
                    : "bg-amber-100 text-amber-800 dark:bg-[#E8C98B] dark:text-[#252D39]"
                }`}
              >
                <ShieldCheck size={13} />
                {isVerified ? "Verified" : "Unverified"}
              </span>
            </div>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-3 gap-2 sm:gap-4">
        <div className="rounded-xl border border-border bg-surface p-3 sm:rounded-2xl sm:p-5">
          <div className="flex flex-col items-start gap-2 sm:flex-row sm:items-center sm:gap-3">
            <div className="rounded-lg bg-brand-light p-2 text-brand sm:rounded-xl sm:p-2.5">
              <Package size={19} />
            </div>
            <div>
              <p className="text-xs text-muted">My resources</p>
              <p className="text-lg font-bold text-ink sm:text-xl">
                {profile._count.resources}
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-border bg-surface p-3 sm:rounded-2xl sm:p-5">
          <div className="flex flex-col items-start gap-2 sm:flex-row sm:items-center sm:gap-3">
            <div className="rounded-lg bg-brand-light p-2 text-brand sm:rounded-xl sm:p-2.5">
              <ClipboardList size={19} />
            </div>
            <div>
              <p className="text-xs text-muted">Reservations</p>
              <p className="text-lg font-bold text-ink sm:text-xl">
                {profile._count.reservations}
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-border bg-surface p-3 sm:rounded-2xl sm:p-5">
          <div className="flex flex-col items-start gap-2 sm:flex-row sm:items-center sm:gap-3">
            <div className="rounded-lg bg-brand-light p-2 text-brand sm:rounded-xl sm:p-2.5">
              <CalendarDays size={19} />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] leading-tight text-muted sm:text-xs">Member since</p>
              <p className="break-words text-xs font-bold leading-tight text-ink sm:text-sm">
                {formatDate(profile.createdAt)}
              </p>
            </div>
          </div>
        </div>
      </div>

      {isEditing ? (
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-8"
      >
        <div className="flex flex-col gap-2 border-b border-border pb-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-bold text-ink">
              Personal information
            </h2>
            <p className="mt-1 text-sm text-muted">
              Update the information associated with your profile.
            </p>
          </div>
          <span className="text-xs text-muted">* Required fields</span>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:mt-6 sm:grid-cols-2 sm:gap-5">
          <label className="block">
            <span className="mb-2 flex items-center gap-2 text-sm font-semibold text-ink">
              <UserRound size={15} className="text-muted" />
              Full name *
            </span>
            <input
              required
              minLength={2}
              maxLength={100}
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
              placeholder="Your full name"
              className="min-h-12 w-full rounded-xl border border-border bg-page px-4 py-3 text-sm text-ink outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/10"
            />
          </label>

          <label className="block">
            <span className="mb-2 flex items-center gap-2 text-sm font-semibold text-ink">
              <Mail size={15} className="text-muted" />
              Email address
            </span>
            <input
              value={profile.email}
              readOnly
              className="w-full cursor-not-allowed rounded-xl border border-border bg-page/70 px-4 py-3 text-sm text-muted"
            />
            <span className="mt-1.5 block text-xs text-muted">
              Email address cannot be changed here.
            </span>
          </label>

          <label className="block">
            <span className="mb-2 flex items-center gap-2 text-sm font-semibold text-ink">
              <Phone size={15} className="text-muted" />
              Phone number
            </span>
            <input
              type="tel"
              maxLength={20}
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              placeholder="Add your phone number"
              className="min-h-12 w-full rounded-xl border border-border bg-page px-4 py-3 text-sm text-ink outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/10"
            />
          </label>

          <label className="block">
            <span className="mb-2 flex items-center gap-2 text-sm font-semibold text-ink">
              <Camera size={15} className="text-muted" />
              Profile image URL
            </span>
            <input
              type="url"
              value={profileImageUrl}
              onChange={(event) => setProfileImageUrl(event.target.value)}
              placeholder="https://example.com/image.jpg"
              className="min-h-12 w-full rounded-xl border border-border bg-page px-4 py-3 text-sm text-ink outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/10"
            />
            <span className="mt-1.5 block text-xs text-muted">
              Use a secure HTTPS image URL.
            </span>
          </label>

          <label className="block sm:col-span-2">
            <span className="mb-2 flex items-center gap-2 text-sm font-semibold text-ink">
              <FileText size={15} className="text-muted" />
              About me
            </span>
            <textarea
              rows={4}
              maxLength={300}
              value={bio}
              onChange={(event) => setBio(event.target.value)}
              placeholder="Tell the Campus Commons community a little about yourself..."
              className="w-full resize-y rounded-xl border border-border bg-page px-4 py-3 text-sm leading-6 text-ink outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/10"
            />
            <span className="mt-1.5 block text-right text-xs text-muted">
              {bio.length}/300 characters
            </span>
          </label>
        </div>

        <div className="mt-6 flex flex-col-reverse gap-3 border-t border-border pt-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-muted">
            Your public profile displays your name, bio and profile image.
          </p>
          <button
            type="button"
            onClick={handleCancel}
            disabled={updateProfile.isPending}
            className="min-h-12 w-full rounded-xl border border-border px-5 py-3 text-sm font-semibold text-ink transition hover:bg-page disabled:opacity-60 sm:w-auto"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={updateProfile.isPending}
            className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand-solid px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-solid-hover disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
          >
            {updateProfile.isPending ? (
              <LoaderCircle size={16} className="animate-spin" />
            ) : (
              <Save size={16} />
            )}
            {updateProfile.isPending ? "Saving changes..." : "Save changes"}
          </button>
        </div>
      </form>
      ) : (
        <section className="rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-8">
          <div className="flex flex-col gap-3 border-b border-border pb-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-bold text-ink">Personal information</h2>
              <p className="mt-1 text-sm text-muted">
                Your profile information and contact details.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setIsEditing(true)}
              className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand-solid px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-solid-hover sm:w-auto"
            >
              <Pencil size={16} />
              Edit profile
            </button>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:mt-6 sm:grid-cols-2 sm:gap-5">
            <div>
              <p className="text-xs font-medium text-muted">Full name</p>
              <p className="mt-1 text-sm font-semibold text-ink">{profile.fullName}</p>
            </div>

            <div>
              <p className="text-xs font-medium text-muted">Email address</p>
              <p className="mt-1 break-all text-sm font-semibold text-ink">{profile.email}</p>
            </div>

            <div>
              <p className="text-xs font-medium text-muted">Phone number</p>
              <p className="mt-1 text-sm font-semibold text-ink">{profile.phone || "Not provided"}</p>
            </div>

            <div>
              <p className="text-xs font-medium text-muted">Profile image</p>
              <p className="mt-1 break-all text-sm font-semibold text-ink">
                {profile.profileImageUrl || "No profile image added"}
              </p>
            </div>

            <div className="sm:col-span-2">
              <p className="text-xs font-medium text-muted">About me</p>
              <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-ink">
                {profile.bio || "No bio added yet."}
              </p>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}


