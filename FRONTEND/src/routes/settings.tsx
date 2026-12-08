import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/app/AppShell";

export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title: "Settings — BioSeq-Mini" },
      { name: "description", content: "Workspace and analysis preferences." },
      { property: "og:title", content: "Settings — BioSeq-Mini" },
      { property: "og:description", content: "Configure your BioSeq-Mini workspace." },
    ],
  }),
  component: SettingsPage,
});

const PREFS = [
  { t: "Color-coded nucleotides", d: "Highlight A, T, G and C in distinct colors.", on: true },
  { t: "Auto-detect FASTA headers", d: "Strip header lines before analysis.", on: true },
  { t: "Save analyses to history", d: "Keep a record of every sequence you analyze.", on: true },
  { t: "Email notifications", d: "Get notified when long analyses finish.", on: false },
];

function SettingsPage() {
  return (
    <div className="max-w-3xl">
      <PageHeader title="Settings" description="Personal Workspace preferences." />
      <div className="panel divide-y divide-border">
        {PREFS.map((p) => (
          <div key={p.t} className="flex items-center justify-between gap-6 p-5">
            <div>
              <div className="font-medium">{p.t}</div>
              <div className="text-sm text-muted-foreground">{p.d}</div>
            </div>
            <Switch defaultChecked={p.on} />
          </div>
        ))}
      </div>
      <Button
        className="mt-6"
        onClick={() =>
          toast.success("Preferences saved", { description: "Stored for this session only." })
        }
      >
        Save changes
      </Button>
    </div>
  );
}
