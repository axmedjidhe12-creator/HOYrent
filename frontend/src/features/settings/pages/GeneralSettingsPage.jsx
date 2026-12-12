import { useRef, useState } from "react";
import { useDispatch } from "react-redux";
import { toast } from "sonner";
import { ImagePlusIcon, RotateCcwIcon, SaveIcon, XIcon } from "lucide-react";

import { BrandLogo } from "@/components/common/BrandLogo";
import { PageContainer } from "@/components/common/PageContainer";
import { ContentPanel } from "@/components/common/ContentPanel";
import { useUpdateBrandingMutation } from "@/features/settings/api/brandingApiSlice";
import { BrandingPreview } from "@/features/settings/components/BrandingPreview";
import { ColorInputField } from "@/features/settings/components/ColorInputField";
import {
  resetBranding,
  setBranding,
  setBrandingColor,
  setBrandingField,
} from "@/features/settings/store/brandingSlice";
import {
  COLOR_FIELDS,
  CONTROL_SIZE_OPTIONS,
  DEFAULT_BRANDING,
  FONT_FAMILIES,
  FONT_SIZE_OPTIONS,
  RADIUS_OPTIONS,
} from "@/features/settings/utils/brandingDefaults";
import { useBranding } from "@/hooks/useBranding";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";

export default function GeneralSettingsPage() {
  const dispatch = useDispatch();
  const branding = useBranding();
  const [colorMode, setColorMode] = useState("light");
  const logoInputRef = useRef(null);
  const [updateBranding, { isLoading: isSaving }] = useUpdateBrandingMutation();

  const handleLogoFileChange = (event) => {
    const file = event.target.files?.[0];
    if (!file || !file.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        dispatch(setBrandingField({ key: "logoUrl", value: reader.result }));
      }
    };
    reader.readAsDataURL(file);
    event.target.value = "";
  };

  const handleReset = async () => {
    const defaults = {
      ...DEFAULT_BRANDING,
      colors: {
        light: { ...DEFAULT_BRANDING.colors.light },
        dark: { ...DEFAULT_BRANDING.colors.dark },
      },
    };

    try {
      const result = await updateBranding(defaults).unwrap();
      if (result?.error) {
        toast.error("Could not reset branding", {
          description: result?.message || "Please try again.",
        });
        return;
      }
      dispatch(resetBranding());
      if (result?.branding) {
        dispatch(setBranding(result.branding));
      }
      toast.success("Branding reset to defaults");
    } catch (err) {
      toast.error("Could not reset branding", {
        description: err?.data?.message || err?.message || "Please try again.",
      });
    }
  };

  const handleSave = async () => {
    try {
      const result = await updateBranding(branding).unwrap();
      if (result?.error) {
        toast.error("Could not save branding", {
          description: result?.message || "Please try again.",
        });
        return;
      }
      if (result?.branding) {
        dispatch(setBranding(result.branding));
      }
      toast.success("Branding saved", {
        description: "Your changes are applied across the app.",
      });
    } catch (err) {
      toast.error("Could not save branding", {
        description: err?.data?.message || err?.message || "Please try again.",
      });
    }
  };

  return (
    <PageContainer variant="narrow">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            General settings
          </h1>
          <p className="text-muted-foreground">
            Customize your app branding, colors, typography, and control sizes.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={handleReset} disabled={isSaving}>
            <RotateCcwIcon />
            Reset
          </Button>
          <Button onClick={handleSave} disabled={isSaving}>
            {isSaving ? <Spinner /> : <SaveIcon />}
            Save
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="flex flex-col gap-6">
          <ContentPanel
            title="Identity"
            description="App name and tagline shown in navigation and auth screens."
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="app-name">App name</Label>
                <Input
                  id="app-name"
                  value={branding.appName}
                  onChange={(event) =>
                    dispatch(
                      setBrandingField({
                        key: "appName",
                        value: event.target.value,
                      })
                    )
                  }
                />
              </div>
              <div className="flex flex-col gap-1.5 sm:col-span-2">
                <Label htmlFor="app-tagline">Tagline</Label>
                <Input
                  id="app-tagline"
                  value={branding.tagline}
                  onChange={(event) =>
                    dispatch(
                      setBrandingField({
                        key: "tagline",
                        value: event.target.value,
                      })
                    )
                  }
                />
              </div>
              <div className="flex flex-col gap-1.5 sm:col-span-2">
                <Label htmlFor="app-logo-url">Logo</Label>
                <div className="flex flex-wrap items-center gap-3">
                  <BrandLogo className="size-10" />
                  <Input
                    id="app-logo-url"
                    className="min-w-48 flex-1"
                    placeholder="https://... or upload an image"
                    value={branding.logoUrl ?? ""}
                    onChange={(event) =>
                      dispatch(
                        setBrandingField({
                          key: "logoUrl",
                          value: event.target.value,
                        })
                      )
                    }
                  />
                  <input
                    ref={logoInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleLogoFileChange}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => logoInputRef.current?.click()}
                  >
                    <ImagePlusIcon />
                    Upload
                  </Button>
                  {branding.logoUrl ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label="Clear logo"
                      onClick={() =>
                        dispatch(setBrandingField({ key: "logoUrl", value: "" }))
                      }
                    >
                      <XIcon />
                    </Button>
                  ) : null}
                </div>
              </div>
            </div>
          </ContentPanel>

          <ContentPanel
            title="Typography & controls"
            description="Global font, text size, corner radius, and default control scale."
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="font-family">Font family</Label>
                <Select
                  value={branding.fontFamily}
                  onValueChange={(value) => {
                    if (value) {
                      dispatch(
                        setBrandingField({ key: "fontFamily", value })
                      );
                    }
                  }}
                  items={Object.keys(FONT_FAMILIES).map((key) => ({
                    label: key.charAt(0).toUpperCase() + key.slice(1),
                    value: key,
                  }))}
                >
                  <SelectTrigger id="font-family">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {Object.keys(FONT_FAMILIES).map((key) => (
                        <SelectItem key={key} value={key}>
                          {key.charAt(0).toUpperCase() + key.slice(1)}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="font-size">Base text size</Label>
                <Select
                  value={branding.fontSize}
                  onValueChange={(value) => {
                    if (value) {
                      dispatch(setBrandingField({ key: "fontSize", value }));
                    }
                  }}
                  items={Object.keys(FONT_SIZE_OPTIONS).map((key) => ({
                    label: key.toUpperCase(),
                    value: key,
                  }))}
                >
                  <SelectTrigger id="font-size">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {Object.keys(FONT_SIZE_OPTIONS).map((key) => (
                        <SelectItem key={key} value={key}>
                          {key.toUpperCase()}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="control-size">Button & input size</Label>
                <Select
                  value={branding.controlSize}
                  onValueChange={(value) => {
                    if (value) {
                      dispatch(
                        setBrandingField({ key: "controlSize", value })
                      );
                    }
                  }}
                  items={CONTROL_SIZE_OPTIONS.map((size) => ({
                    label: size.charAt(0).toUpperCase() + size.slice(1),
                    value: size,
                  }))}
                >
                  <SelectTrigger id="control-size">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {CONTROL_SIZE_OPTIONS.map((size) => (
                        <SelectItem key={size} value={size}>
                          {size.charAt(0).toUpperCase() + size.slice(1)}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="radius">Border radius</Label>
                <Select
                  value={`${branding.radius}`}
                  onValueChange={(value) => {
                    if (value) {
                      dispatch(
                        setBrandingField({
                          key: "radius",
                          value: Number(value),
                        })
                      );
                    }
                  }}
                  items={RADIUS_OPTIONS.map((option) => ({
                    label: option.label,
                    value: `${option.value}`,
                  }))}
                >
                  <SelectTrigger id="radius">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {RADIUS_OPTIONS.map((option) => (
                        <SelectItem
                          key={option.value}
                          value={`${option.value}`}
                        >
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </ContentPanel>

          <ContentPanel
            title="Colors"
            description="Customize theme colors for the dashboard and public landing page (light and dark modes). Use the color picker or enter hex / oklch values."
          >
              <Tabs
                value={colorMode}
                onValueChange={setColorMode}
                className="gap-4"
              >
                <TabsList>
                  <TabsTrigger value="light">Light mode</TabsTrigger>
                  <TabsTrigger value="dark">Dark mode</TabsTrigger>
                </TabsList>
                {["light", "dark"].map((mode) => (
                  <TabsContent key={mode} value={mode}>
                    <div className="grid gap-4 sm:grid-cols-2">
                      {COLOR_FIELDS.map(({ key, label }) => (
                        <ColorInputField
                          key={`${mode}-${key}`}
                          id={`${mode}-${key}`}
                          label={label}
                          value={branding.colors[mode][key]}
                          onChange={(value) =>
                            dispatch(
                              setBrandingColor({ mode, key, value })
                            )
                          }
                        />
                      ))}
                    </div>
                  </TabsContent>
                ))}
              </Tabs>
          </ContentPanel>
        </div>

        <BrandingPreview />
      </div>
    </PageContainer>
  );
}
