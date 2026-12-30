import type { Metadata } from "next";
import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { getMemberByToken } from "@/db/queries/members";
import { getBandBySlug } from "@/db/queries/bands";
import { getCurrentProfile } from "@/lib/auth";
import { isAuthConfigured } from "@/lib/auth-config";
import { getDateColumns, getTimeSlots, describeSchedule, describeEvent } from "@/lib/band-settings";
import { Logo } from "@/components/brand/Logo";
import { AvailabilityEditor } from "@/components/availability/AvailabilityEditor";
import { PersonalLinkCard } from "@/components/availability/PersonalLinkCard";
import { AccountClaimCard } from "@/components/availability/AccountClaimCard";
import { ProfileEditor } from "@/components/availability/ProfileEditor";
import { ForgetStaleLink } from "@/components/recovery/ForgetStaleLink";
import { IosHomeScreenPrompt } from "@/components/recovery/IosHomeScreenPrompt";
import { KeepAccessCard } from "@/components/recovery/KeepAccessCard";
import { countPasskeys } from "@/lib/passkeys";
import { Button } from "@/components/ui/button";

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

  if (!context) {
    const band = await getBandBySlug(slug);
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-background p-4 text-center">
        <div className="mb-6">
          <Logo />
        </div>
        <ForgetStaleLink slug={slug} token={token} />
        <h1 className="text-xl font-semibold">That link doesn&apos;t work anymore</h1>
        <p className="mt-2 max-w-sm text-muted-foreground">
          {band
            ? "Your personal link may have been replaced — for example, if you got back in on another device. Use your recovery code or passkey on the invite page, or ask your band leader for a rejoin link."
            : "This event may have been removed."}
        </p>
        {band && (
          <Button asChild className="mt-6">
            <Link href={`/join/${slug}`}>Go to the {band.name} invite page</Link>
          </Button>
        )}
      </div>
    );
  }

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
      <main className="container max-w-3xl py-6 sm:py-10">
        <h1 className="text-xl font-bold tracking-tight sm:text-2xl">{band.name}</h1>
        {band.description && <p className="mt-1 text-sm text-muted-foreground sm:text-base">{band.description}</p>}
        <p className="mt-1 text-sm text-muted-foreground">
          {schedule}
          {location ? ` · ${location}` : ""}
        </p>

        {/* The grid is what members come here for, so it goes first; the rest is housekeeping. */}
        <div className="mt-4 sm:mt-6">
          <AvailabilityEditor
            slug={slug}
            token={token}
            dateColumns={dateColumns}
            timeSlots={timeSlots}
            grid={member.grid}
            timezone={band.timezone}
          />
        </div>

        <div className="mt-6 space-y-4">
          <IosHomeScreenPrompt />
          <KeepAccessCard
            slug={slug}
            token={token}
            hasRecoveryCode={!!member.recoveryCodeHash}
            passkeyCount={passkeyCount}
          />

          <div className={authConfigured ? "grid gap-4 sm:grid-cols-2" : "grid gap-4"}>
            <PersonalLinkCard slug={slug} token={token} name={member.name} />
            <AccountClaimCard
              slug={slug}
              token={token}
              isLinked={!!member.profileId}
              isLoggedIn={!!profile}
              authConfigured={authConfigured}
            />
          </div>

          <details className="group rounded-xl border bg-card">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-2 p-4 sm:px-6 [&::-webkit-details-marker]:hidden">
              <span>
                <span className="font-semibold">About you</span>
                <span className="ml-2 text-sm text-muted-foreground">Name, role and contact</span>
              </span>
              <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
            </summary>
            <div className="px-4 pb-4 sm:px-6 sm:pb-6">
              <ProfileEditor
                slug={slug}
                token={token}
                name={member.name}
                instrument={member.instrument}
                contact={member.contact}
              />
            </div>
          </details>
        </div>
      </main>
    </div>
  );
}
