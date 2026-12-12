import { createFileRoute } from "@tanstack/react-router";
import { ExternalLink } from "lucide-react";
import { PageShell } from "@/components/PageShell";
import { photoCredits } from "@/data/photo-credits";

export const Route = createFileRoute("/credits")({
  head: () => ({
    meta: [
      { title: "Photo Credits — WanderWorld" },
      {
        name: "description",
        content: "Attributions and license details for WanderWorld destination photos.",
      },
    ],
  }),
  component: CreditsPage,
});

function CreditsPage() {
  return (
    <PageShell eyebrow="Image attributions" title="Photo Credits" showFooter>
      <div className="space-y-6">
        <p className="max-w-3xl text-sm leading-relaxed text-muted-foreground sm:text-base">
          These destination photos are shared from Wikimedia Commons. Visit each source page for the
          original file and full license details.
        </p>

        <div className="space-y-4 md:hidden">
          {photoCredits.map((credit) => (
            <article
              key={credit.filename}
              className="rounded-2xl border border-border bg-card p-5 shadow-card"
            >
              <h2 className="font-display text-xl">{credit.place}</h2>
              <dl className="mt-4 space-y-3 text-sm">
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Commons file
                  </dt>
                  <dd className="mt-1 break-words">{credit.commonsTitle}</dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Author
                  </dt>
                  <dd className="mt-1 break-words">{credit.author}</dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    License
                  </dt>
                  <dd className="mt-1">{credit.license}</dd>
                </div>
              </dl>
              <a
                href={credit.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-primary underline-offset-4 hover:underline"
              >
                View source page <ExternalLink className="h-4 w-4" aria-hidden="true" />
              </a>
            </article>
          ))}
        </div>

        <div className="hidden overflow-x-auto rounded-3xl border border-border bg-card shadow-card md:block">
          <table className="w-full min-w-[900px] text-left text-sm">
            <caption className="sr-only">
              Wikimedia Commons attribution details for all destination photos
            </caption>
            <thead className="bg-muted/50 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              <tr>
                <th scope="col" className="px-5 py-4">
                  Place
                </th>
                <th scope="col" className="px-5 py-4">
                  Commons file title
                </th>
                <th scope="col" className="px-5 py-4">
                  Author
                </th>
                <th scope="col" className="px-5 py-4">
                  License
                </th>
                <th scope="col" className="px-5 py-4">
                  Source
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {photoCredits.map((credit) => (
                <tr key={credit.filename} className="align-top">
                  <td className="px-5 py-4 font-medium">{credit.place}</td>
                  <td className="max-w-sm break-words px-5 py-4">{credit.commonsTitle}</td>
                  <td className="px-5 py-4">{credit.author}</td>
                  <td className="px-5 py-4 whitespace-nowrap">{credit.license}</td>
                  <td className="px-5 py-4">
                    <a
                      href={credit.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 font-semibold text-primary underline-offset-4 hover:underline"
                    >
                      View source <ExternalLink className="h-4 w-4" aria-hidden="true" />
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </PageShell>
  );
}
