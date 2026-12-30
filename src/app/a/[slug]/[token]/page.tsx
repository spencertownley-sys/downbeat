import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getMemberByToken } from "@/db/queries/members";
import { getCurrentProfile } from "@/lib/auth";
import { isAuthConfigured } from "@/lib/auth-config";
import { getDateColumns, getTimeSlots, describeSchedule, describeEvent } from "@/lib/band-settings";
import { Logo } from "@/components/brand/Logo";
import { AvailabilityEditor } from "@/components/availability/AvailabilityEditor";
import { PersonalLinkCard } from "@/components/availability/PersonalLinkCard";
import { AccountClaimCard } from "@/components/availability/AccountClaimCard";
import { ProfileEditor } from "@/components/availability/ProfileEditor";
import { IosHomeScreenPrompt } from "@/components/recovery/IosHomeScreenPrompt";
import { KeepAccessCard } from "@/components/recovery/KeepAccessCard";
import { PasskeyPrompt } from "@/components/recovery/PasskeyPrompt";
import { countPasskeys } from "@/lib/passkeys";

export const dynamic = "force-dynamic";

// Private app route: keep it out of search results even if a link leaks.
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function AvailabilityPage({
  params,
}: {
  params: Promise<{ slug: string; token: string }>;
}) {
  const { slug, token } = await params;
  const context = await getMemberByToken(slug, token);

  // not-found.tsx shows the "link doesn't work anymore" page, with a 404 status.
  if (!context) notFound();

  const { band, member } = context;
  const authConfigured = isAuthConfigured();
  const profile = authConfigured ? await getCurrentProfile() : null;
  const passkeyCount = await countPasskeys(member.id);

  const dateColumns = getDateColumns(band, band.dayLabels);
  const timeSlots = getTimeSlots(band);
  const schedule = describeSchedule(band);
  const location = describeEvent(band);

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b">
        <div className="container flex h-16 items-center justify-between">
          <Logo />
          <div className="text-right text-sm">
            <p className="font-medium">{band.name}</p>
            <p className="text-xs text-muted-foreground">Hi, {member.name}</p>
          </div>
        </div>
      </header>
      <main id="main-content" className="container max-w-3xl py-10">
        <IosHomeScreenPrompt />
        {passkeyCount === 0 && (
          <PasskeyPrompt slug={slug} token={token} memberId={member.id} bandName={band.name} />
        )}
        <h1 className="text-2xl font-bold tracking-tight">{band.name}</h1>
        {band.description && <p className="mt-1 text-muted-foreground">{band.description}</p>}
        <p className="mt-2 text-sm text-muted-foreground">
          {schedule}
          {location ? ` · ${location}` : ""}
        </p>

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <PersonalLinkCard slug={slug} token={token} name={member.name} />
          <AccountClaimCard
            slug={slug}
            token={token}
            isLinked={!!member.profileId}
            isLoggedIn={!!profile}
            authConfigured={authConfigured}
          />
        </div>

        <div className="mt-6">
          <KeepAccessCard
            slug={slug}
            token={token}
            hasRecoveryCode={!!member.recoveryCodeHash}
            passkeyCount={passkeyCount}
          />
        </div>

        <section className="mt-6 rounded-xl border bg-card p-4 sm:p-6">
          <h2 className="mb-4 font-semibold">About you</h2>
          <ProfileEditor
            slug={slug}
            token={token}
            name={member.name}
            instrument={member.instrument}
            contact={member.contact}
          />
        </section>

        <AvailabilityEditor
          slug={slug}
          token={token}
          dateColumns={dateColumns}
          timeSlots={timeSlots}
          grid={member.grid}
        />
      </main>
    </div>
  );
}
