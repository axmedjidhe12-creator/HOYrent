import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ContentPanel } from "@/components/common/ContentPanel";
import { Input } from "@/components/ui/input";
import { useBranding } from "@/hooks/useBranding";

export function BrandingPreview() {
  const branding = useBranding();

  return (
    <ContentPanel
      className="sticky top-4"
      title="Live preview"
      description="See how your branding looks across common UI elements."
    >
      <div className="flex flex-col gap-4">
        <div className="overflow-hidden rounded-lg border">
          <div className="border-b bg-muted/50 px-3 py-2">
            <p className="text-sm font-medium">App header</p>
          </div>
          <div className="p-4">
            <p className="text-lg font-semibold">{branding.appName}</p>
            <p className="text-sm text-muted-foreground">{branding.tagline}</p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button size="sm">Small</Button>
          <Button>Default</Button>
          <Button size="lg">Large</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="outline">Outline</Button>
          <Button variant="destructive">Destructive</Button>
        </div>

        <div className="flex flex-col gap-2">
          <Input placeholder="Sample input field" />
          <Input placeholder="Disabled input" disabled />
        </div>

        <div className="flex flex-wrap gap-2">
          <Badge>Default</Badge>
          <Badge variant="secondary">Secondary</Badge>
          <Badge variant="outline">Outline</Badge>
          <Badge variant="destructive">Destructive</Badge>
        </div>

        <div className="overflow-hidden rounded-lg border">
          <div className="border-b bg-muted/50 px-3 py-2">
            <p className="text-sm font-medium">Panel surface</p>
          </div>
          <div className="p-3">
            <p className="text-sm font-medium">Bordered panel</p>
            <p className="text-xs text-muted-foreground">
              Muted helper text on inherited background.
            </p>
          </div>
        </div>
      </div>
    </ContentPanel>
  );
}
