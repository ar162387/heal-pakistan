import { announcementLink } from "@/lib/announcement";
import { Switch } from "@/components/ui/switch";
import { useSearchParams } from "react-router-dom";
import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Upload, Save, Loader2 } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import { fetchSiteSettings, upsertSiteSettings, uploadSiteLogo } from "@/api/settings";
import { listHeroSlides, createHeroSlide, deleteHeroSlide, uploadHeroMedia, HeroMediaType } from "@/api/hero";
import { SiteSettings } from "@/types/settings";

const HERO_ASPECT_RATIO = 16 / 9;
const HERO_ASPECT_TOLERANCE = 0.08; // ±8% keeps landscape shots without being too strict
const HERO_RECOMMENDED_SIZE = "1600 x 900 (16:9)";

const Settings = () => {
  const [params, setParams] = useSearchParams();
  const tab = params.get("tab") || "general";
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: settings, isLoading, isError } = useQuery({
    queryKey: ["site-settings"],
    queryFn: fetchSiteSettings,
    refetchOnWindowFocus: false,
  });

  const [form, setForm] = useState<Partial<SiteSettings>>({
    site_name: "",
    slogan: "",
    logo_url: "",
    hero_title: "",
    hero_subtitle: "",
    hero_text: "",
    about_intro: "",
    about_mission: "",
    about_vision: "",
    contact_email: "",
    contact_phone: "",
    contact_address: "",
    social_facebook: "",
    social_instagram: "",
    social_twitter: "",
    social_linkedin: "",
  });
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [newSlideFile, setNewSlideFile] = useState<File | null>(null);
  const [newSlidePreview, setNewSlidePreview] = useState<string | null>(null);
  const { data: heroSlides } = useQuery({ queryKey: ["hero-slides"], queryFn: listHeroSlides });

  const createSlideMutation = useMutation({
    mutationFn: async () => {
      if (!newSlideFile) return;
      const mediaType: HeroMediaType = newSlideFile.type.startsWith("video") ? "video" : "image";
      const mediaUrl = await uploadHeroMedia(newSlideFile);
      await createHeroSlide({ media_url: mediaUrl, media_type: mediaType });
    },
    onSuccess: () => {
      toast({ title: "Hero slide added", description: "Slide is live on homepage." });
      setNewSlideFile(null);
      if (newSlidePreview) URL.revokeObjectURL(newSlidePreview);
      setNewSlidePreview(null);
      queryClient.invalidateQueries({ queryKey: ["hero-slides"] });
    },
    onError: (error: unknown) => {
      toast({
        title: "Upload failed",
        description: error instanceof Error ? error.message : "Unexpected error",
        variant: "destructive",
      });
    },
  });

  const deleteSlideMutation = useMutation({
    mutationFn: deleteHeroSlide,
    onSuccess: () => {
      toast({ title: "Slide removed", description: "It will no longer show on the hero." });
      queryClient.invalidateQueries({ queryKey: ["hero-slides"] });
    },
    onError: (error: unknown) => {
      toast({
        title: "Delete failed",
        description: error instanceof Error ? error.message : "Unexpected error",
        variant: "destructive",
      });
    },
  });


  const validateHeroImageAspect = (file: File) =>
    new Promise<boolean>((resolve) => {
      const previewUrl = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        const aspect = img.width / img.height;
        URL.revokeObjectURL(previewUrl);
        resolve(Math.abs(aspect - HERO_ASPECT_RATIO) <= HERO_ASPECT_RATIO * HERO_ASPECT_TOLERANCE);
      };
      img.onerror = () => {
        URL.revokeObjectURL(previewUrl);
        resolve(false);
      };
      img.src = previewUrl;
    });

  const handleHeroMediaChange = async (file: File | null) => {
    if (newSlidePreview) URL.revokeObjectURL(newSlidePreview);

    if (!file) {
      setNewSlideFile(null);
      setNewSlidePreview(null);
      return;
    }

    if (file.type.startsWith("image")) {
      const isValid = await validateHeroImageAspect(file);
      if (!isValid) {
        toast({
          title: "Use a 16:9 image",
          description: `Upload a landscape image (${HERO_RECOMMENDED_SIZE}) so it fits the hero without overflowing.`,
          variant: "destructive",
        });
        setNewSlideFile(null);
        setNewSlidePreview(null);
        return;
      }
    }

    const previewUrl = URL.createObjectURL(file);
    setNewSlideFile(file);
    setNewSlidePreview(previewUrl);
  };

  useEffect(() => {
    return () => {
      if (newSlidePreview) URL.revokeObjectURL(newSlidePreview);
    };
  }, [newSlidePreview]);

  useEffect(() => {
    if (!settings) return;
    setForm({
      site_name: settings.site_name,
      announcement_enabled: settings.announcement_enabled,
      announcement_message: settings.announcement_message,
      announcement_label: settings.announcement_label,
      announcement_url: settings.announcement_url,

      slogan: settings.slogan ?? "",
      logo_url: settings.logo_url ?? "",
      hero_title: settings.hero_title ?? "",
      hero_subtitle: settings.hero_subtitle ?? "",
      hero_text: settings.hero_text ?? "",
      about_intro: settings.about_intro ?? "",
      about_mission: settings.about_mission ?? "",
      about_vision: settings.about_vision ?? "",
      contact_email: settings.contact_email ?? "",
      contact_phone: settings.contact_phone ?? "",
      contact_address: settings.contact_address ?? "",
      social_facebook: settings.social_facebook ?? "",
      social_instagram: settings.social_instagram ?? "",
      social_twitter: settings.social_twitter ?? "",
      social_linkedin: settings.social_linkedin ?? "",
    });
  }, [settings]);

  const mutation = useMutation({
    mutationFn: async () => {
      let logoUrl = form.logo_url;
      if (logoFile) {
        logoUrl = await uploadSiteLogo(logoFile);
      }
      const saved = await upsertSiteSettings({
        ...form,
        logo_url: logoUrl,
      });
      return saved;
    },
    onSuccess: (saved) => {
      toast({ title: "Settings saved", description: "Your changes are live." });
      setLogoFile(null);
      // Keep form in sync with saved values so fields do not reset
      setForm({
        site_name: saved.site_name,
        announcement_enabled: saved.announcement_enabled,
        announcement_message: saved.announcement_message,
        announcement_label: saved.announcement_label,
        announcement_url: saved.announcement_url,

        slogan: saved.slogan ?? "",
        logo_url: saved.logo_url ?? "",
        hero_title: saved.hero_title ?? "",
        hero_subtitle: saved.hero_subtitle ?? "",
        hero_text: saved.hero_text ?? "",
        about_intro: saved.about_intro ?? "",
        about_mission: saved.about_mission ?? "",
        about_vision: saved.about_vision ?? "",
        contact_email: saved.contact_email ?? "",
        contact_phone: saved.contact_phone ?? "",
        contact_address: saved.contact_address ?? "",
        social_facebook: saved.social_facebook ?? "",
        social_instagram: saved.social_instagram ?? "",
        social_twitter: saved.social_twitter ?? "",
        social_linkedin: saved.social_linkedin ?? "",
      });
      queryClient.invalidateQueries({ queryKey: ["site-settings"] });
    },
    onError: (error: unknown) => {
      toast({
        title: "Save failed",
        description: error instanceof Error ? error.message : "Unexpected error",
        variant: "destructive",
      });
    },
  });

  const href = announcementLink(form.announcement_url);
  const warning = form.announcement_enabled && !form.announcement_message?.trim()
    ? "Enter an announcement or turn off the strip."
    : form.announcement_url?.trim() && !href
      ? "Use a website address starting with https:// or a page path starting with /."
      : "";
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (warning) { setParams({tab:"announcement"}); return; }
    mutation.mutate();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Settings</h1>
        <p className="text-muted-foreground">Manage website settings and content</p>
      </div>

      {isError && <p role="alert">Settings could not be loaded. Refresh before editing.</p>}
      <Tabs value={tab} onValueChange={value=>setParams({tab:value},{replace:true})}>
        <TabsList>
          <TabsTrigger value="general">General</TabsTrigger>
          <TabsTrigger value="announcement">Announcement</TabsTrigger>
          <TabsTrigger value="hero">Homepage</TabsTrigger>
          <TabsTrigger value="about">About Us</TabsTrigger>
        </TabsList>

        <TabsContent value="announcement" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Announcement strip</CardTitle>
              <CardDescription>This message scrolls below the navigation on every public page.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="flex gap-3 items-center">
                <Switch id="announcement-enabled" checked={!!form.announcement_enabled}
                  onCheckedChange={enabled=>setForm(prev=>({...prev,announcement_enabled:enabled}))}/>
                <Label htmlFor="announcement-enabled">Show announcement on the website</Label>
              </div>
              <label className="block">Message
                <Input maxLength={240} value={form.announcement_message??""} placeholder="What would you like visitors to know?"
                  onChange={e=>setForm(prev=>({...prev,announcement_message:e.target.value}))}/>
              </label>
              <div className="grid gap-4 md:grid-cols-2">
                <label>Link destination (optional)
                  <Input value={form.announcement_url??""} placeholder="/internship/ or https://example.org"
                    onChange={e=>setForm(prev=>({...prev,announcement_url:e.target.value}))}/>
                </label>
                <label>Link text
                  <Input maxLength={60} value={form.announcement_label??""} placeholder="Learn more"
                    onChange={e=>setForm(prev=>({...prev,announcement_label:e.target.value}))}/>
                </label>
              </div>
              {warning&&<p role="alert" className="text-destructive">{warning}</p>}
              <h3 className="font-bold">Preview</h3>
              <div className="bg-muted border-y p-4 flex items-center flex-wrap gap-4 break-words">
                {form.announcement_enabled?<><strong className="min-w-0 border-l-4 border-destructive pl-3">{form.announcement_message}</strong>
                  {href&&<a className="text-destructive font-bold underline" href={href} target="_blank" rel="noreferrer">{form.announcement_label?.trim()||"Learn more"}</a>}</>: "Hidden from visitors"}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="general" className="mt-6 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Site Information</CardTitle>
              <CardDescription>Basic website information and branding</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="site-name">Organization Name</Label>
                  <Input
                    id="site-name"
                    value={form.site_name}
                    onChange={(e) => setForm((prev) => ({ ...prev, site_name: e.target.value }))}
                    disabled={isLoading}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="slogan">Slogan</Label>
                  <Input
                    id="slogan"
                    value={form.slogan}
                    onChange={(e) => setForm((prev) => ({ ...prev, slogan: e.target.value }))}
                    disabled={isLoading}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Logo</Label>
                <div className="flex items-center gap-4">
                  <div className="w-20 h-20 bg-muted rounded-lg flex items-center justify-center overflow-hidden">
                    {logoFile ? (
                      <img src={URL.createObjectURL(logoFile)} alt="Logo preview" className="w-full h-full object-contain" />
                    ) : form.logo_url ? (
                      <img src={form.logo_url} alt="Current logo" className="w-full h-full object-contain" />
                    ) : (
                      <Upload className="h-6 w-6 text-muted-foreground" />
                    )}
                  </div>
                  <Input
                    type="file"
                    accept="image/*"
                    onChange={(e) => setLogoFile(e.target.files?.[0] ?? null)}
                    disabled={isLoading}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Contact Information</CardTitle>
              <CardDescription>Organization contact details</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="email">Email Address</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="info@healpakistan.org"
                    value={form.contact_email}
                    onChange={(e) => setForm((prev) => ({ ...prev, contact_email: e.target.value }))}
                    disabled={isLoading}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="phone">Phone Number</Label>
                  <Input
                    id="phone"
                    placeholder="+92 xxx xxxxxxx"
                    value={form.contact_phone}
                    onChange={(e) => setForm((prev) => ({ ...prev, contact_phone: e.target.value }))}
                    disabled={isLoading}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="address">Address</Label>
                <Textarea
                  id="address"
                  placeholder="Enter organization address"
                  value={form.contact_address}
                  onChange={(e) => setForm((prev) => ({ ...prev, contact_address: e.target.value }))}
                  disabled={isLoading}
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Social Media Links</CardTitle>
              <CardDescription>Connect your social media accounts</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="facebook">Facebook</Label>
                  <Input
                    id="facebook"
                    placeholder="https://facebook.com/..."
                    value={form.social_facebook}
                    onChange={(e) => setForm((prev) => ({ ...prev, social_facebook: e.target.value }))}
                    disabled={isLoading}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="instagram">Instagram</Label>
                  <Input
                    id="instagram"
                    placeholder="https://instagram.com/..."
                    value={form.social_instagram}
                    onChange={(e) => setForm((prev) => ({ ...prev, social_instagram: e.target.value }))}
                    disabled={isLoading}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="twitter">Twitter / X</Label>
                  <Input
                    id="twitter"
                    placeholder="https://twitter.com/..."
                    value={form.social_twitter}
                    onChange={(e) => setForm((prev) => ({ ...prev, social_twitter: e.target.value }))}
                    disabled={isLoading}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="linkedin">LinkedIn</Label>
                  <Input
                    id="linkedin"
                    placeholder="https://linkedin.com/..."
                    value={form.social_linkedin}
                    onChange={(e) => setForm((prev) => ({ ...prev, social_linkedin: e.target.value }))}
                    disabled={isLoading}
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="hero" className="mt-6 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Hero Content</CardTitle>
              <CardDescription>Titles and text shown on the homepage hero</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="hero-title">Title</Label>
                <Input
                  id="hero-title"
                  value={form.hero_title ?? ""}
                  onChange={(e) => setForm((prev) => ({ ...prev, hero_title: e.target.value }))}
                  disabled={isLoading}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="hero-subtitle">Subtitle</Label>
                <Input
                  id="hero-subtitle"
                  value={form.hero_subtitle ?? ""}
                  onChange={(e) => setForm((prev) => ({ ...prev, hero_subtitle: e.target.value }))}
                  disabled={isLoading}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="hero-text">Hero Text</Label>
                <Textarea
                  id="hero-text"
                  rows={4}
                  value={form.hero_text ?? ""}
                  onChange={(e) => setForm((prev) => ({ ...prev, hero_text: e.target.value }))}
                  disabled={isLoading}
                  placeholder="Supporting text that appears under the title/subtitle."
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Homepage photos and videos</CardTitle>
              <CardDescription>
                Add landscape media for the homepage hero. Use 16:9 images ({HERO_RECOMMENDED_SIZE}) or short videos so
                nothing overflows or crops awkwardly.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid md:grid-cols-3 gap-4">
                {heroSlides?.map((slide) => (
                  <div key={slide.id} className="border border-border rounded-lg p-3 space-y-2">
                    <div className="aspect-video w-full overflow-hidden rounded-md bg-muted">
                      {slide.media_type === "video" ? (
                        <video src={slide.media_url} className="w-full h-full object-cover" controls />
                      ) : (
                        <img src={slide.media_url} alt="Hero media" className="w-full h-full object-cover" />
                      )}
                    </div>
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <span className="capitalize">{slide.media_type}</span>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-destructive"
                        onClick={() => deleteSlideMutation.mutate(slide.id)}
                        disabled={deleteSlideMutation.isPending}
                      >
                        Remove
                      </Button>
                    </div>
                  </div>
                ))}
                <div className="border-2 border-dashed border-border rounded-lg p-4 flex flex-col items-center justify-center gap-3">
                  <div className="w-full">
                    <Label htmlFor="hero-media">Add Image or Video</Label>
                    <p className="text-xs text-muted-foreground mt-1">
                      Recommended: {HERO_RECOMMENDED_SIZE} JPG/PNG or landscape MP4. Large images are auto-scaled to fit.
                    </p>
                    <Input
                      id="hero-media"
                      type="file"
                      accept="image/*,video/*"
                      onChange={(e) => handleHeroMediaChange(e.target.files?.[0] ?? null)}
                      disabled={createSlideMutation.isPending}
                    />
                  </div>
                  {newSlidePreview && (
                    <div className="w-full">
                      <p className="text-xs text-muted-foreground mb-1">Preview</p>
                      <div className="aspect-video rounded-md overflow-hidden bg-muted">
                        {newSlideFile?.type.startsWith("video") ? (
                          <video src={newSlidePreview} className="w-full h-full object-cover" controls />
                        ) : (
                          <img src={newSlidePreview} alt="Preview" className="w-full h-full object-cover" />
                        )}
                      </div>
                    </div>
                  )}
                  <Button
                    className="w-full"
                    onClick={() => createSlideMutation.mutate()}
                    disabled={!newSlideFile || createSlideMutation.isPending}
                  >
                    {createSlideMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                    Upload Slide
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="about" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>About Us Content</CardTitle>
              <CardDescription>Edit the About Us page content</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="about-intro">About page introduction</Label>
                <Textarea
                  id="about-intro"
                  rows={3}
                  value={form.about_intro ?? ""}
                  onChange={(e) => setForm((prev) => ({ ...prev, about_intro: e.target.value }))}
                  disabled={isLoading}
                  placeholder="Introduce HEAL Pakistan on the About page."
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="mission">Mission Statement (About page)</Label>
                <Textarea
                  id="mission"
                  rows={4}
                  value={form.about_mission ?? ""}
                  onChange={(e) => setForm((prev) => ({ ...prev, about_mission: e.target.value }))}
                  disabled={isLoading}
                  placeholder="Mission text displayed on the About page."
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="vision">Vision Statement (About page)</Label>
                <Textarea
                  id="vision"
                  rows={3}
                  value={form.about_vision ?? ""}
                  onChange={(e) => setForm((prev) => ({ ...prev, about_vision: e.target.value }))}
                  disabled={isLoading}
                  placeholder="Vision text displayed on the About page."
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

      </Tabs>

      <div className="sticky bottom-0 bg-white p-3 border-t flex justify-end">
        <Button onClick={handleSubmit} disabled={mutation.isPending || isLoading || isError || (tab==="announcement" && !!warning)}>
          {mutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
          <Save className="h-4 w-4 mr-2" />
          Save Changes
        </Button>
      </div>
    </div>
  );
};

export default Settings;
