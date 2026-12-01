import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Award,
  BookOpen,
  Building2,
  Check,
  Clock,
  ExternalLink,
  FileCheck2,
  GraduationCap,
  Loader2,
  Plus,
  Trash2,
  Users,
} from "lucide-react";
import { useMemo, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { usePlatformSubjectsTaxonomyQuery } from "@/features/curriculum";
import { teacherProfileRoute } from "@/shared/constant/routes.constants";
import { sessionStore } from "@/shared/store";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { Textarea } from "@/shared/ui/textarea";
import { useSettingsDialog } from "../../../application/use-settings-dialog";
import {
  settingsApi,
  type TeacherAccomplishmentItem,
} from "../../../infrastructure/settings.api";

export function EducatorProfilePanel() {
  const queryClient = useQueryClient();
  const closeSettings = useSettingsDialog((s) => s.closeSettings);
  const currentUser = sessionStore((s) => s.currentUser);
  const userId = currentUser?.user?.id;

  const profileQuery = useQuery({
    queryKey: ["teacher-profile", "me"],
    queryFn: settingsApi.getTeacherProfile,
    enabled: Boolean(userId),
  });
  const taxonomyQuery = usePlatformSubjectsTaxonomyQuery();

  const [headline, setHeadline] = useState("");
  const [qualification, setQualification] = useState("");
  const [yearOfExperience, setYearOfExperience] = useState("0");
  const [bio, setBio] = useState("");
  const [subjects, setSubjects] = useState<string[]>([]);
  const [selectedSubject, setSelectedSubject] = useState("");
  const [accomplishments, setAccomplishments] = useState<
    TeacherAccomplishmentItem[]
  >([]);
  const [savedSuccess, setSavedSuccess] = useState(false);

  const availablePlatformSubjects = useMemo(() => {
    const items = taxonomyQuery.data ?? [];
    return items.filter(
      (item) =>
        !subjects.some((s) => s.toLowerCase() === item.name.toLowerCase()),
    );
  }, [taxonomyQuery.data, subjects]);

  useEffect(() => {
    const data = profileQuery.data;
    if (!data) return;
    setHeadline(data.headline ?? "");
    setQualification(data.qualification ?? "");
    setYearOfExperience(String(data.yearOfExperience ?? 0));
    setBio(data.bio ?? "");
    setSubjects(data.subjects ?? []);
    setAccomplishments(data.accomplishments ?? []);
  }, [profileQuery.data]);

  const updateMutation = useMutation({
    mutationFn: settingsApi.updateTeacherProfile,
    onSuccess: (updated) => {
      queryClient.setQueryData(["teacher-profile", "me"], updated);
      if (userId) {
        void queryClient.invalidateQueries({
          queryKey: ["marketplace", "teacher-profile", userId],
        });
      }
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3000);
    },
  });

  const handleAddSubject = () => {
    const clean = selectedSubject.trim();
    if (!clean) return;
    if (!subjects.some((s) => s.toLowerCase() === clean.toLowerCase())) {
      setSubjects((prev) => [...prev, clean]);
    }
    setSelectedSubject("");
  };

  const handleAddAccomplishment = () => {
    setAccomplishments((prev) => [
      ...prev,
      { title: "", issuer: "", year: "" },
    ]);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsedYears = Number.parseInt(yearOfExperience, 10);
    await updateMutation.mutateAsync({
      headline: headline.trim() || null,
      qualification: qualification.trim(),
      yearOfExperience: Number.isNaN(parsedYears) ? 0 : Math.max(0, parsedYears),
      bio: bio.trim() || null,
      subjects,
      accomplishments: accomplishments
        .filter((item) => item.title.trim().length > 0)
        .map((item) => ({
          title: item.title.trim(),
          issuer: item.issuer?.trim() || null,
          year: item.year?.trim() || null,
        })),
    });
  };

  if (profileQuery.isLoading) {
    return (
      <div className="flex items-center gap-2 py-12 text-xs text-muted-foreground">
        <Loader2 className="size-4 animate-spin text-primary" />
        <span>Loading educator portfolio…</span>
      </div>
    );
  }

  const stats = profileQuery.data?.careerStats;

  return (
    <form onSubmit={handleSave} className="w-full space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border/50 pb-5">
        <div>
          <h2 className="font-heading text-xl font-bold tracking-tight text-foreground">
            Educator Profile &amp; Accomplishments
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-muted-foreground">
            Your personal teaching portfolio and verified Eduvia track record stay with you across academies.
          </p>
        </div>
        {userId && (
          <Link
            to={teacherProfileRoute(userId)}
            onClick={() => closeSettings()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-xs font-semibold text-foreground transition-colors hover:bg-muted"
          >
            <span>View Public Profile</span>
            <ExternalLink className="size-3.5" />
          </Link>
        )}
      </div>

      {/* Verified Cross-Organization Eduvia Career Track Record */}
      {stats && (
        <div className="rounded-xl border border-border/70 bg-muted/20 p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <GraduationCap className="size-4 text-primary" />
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Verified Eduvia Lifetime Record
              </span>
            </div>
            <Badge variant="secondary" className="text-[11px] font-medium">
              Portable Across Organizations
            </Badge>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-lg border border-border/60 bg-background p-3">
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <BookOpen className="size-3.5" />
                <span>Lessons Delivered</span>
              </div>
              <p className="mt-1 font-heading text-lg font-bold text-foreground">
                {stats.completedLessonsCount}
              </p>
            </div>
            <div className="rounded-lg border border-border/60 bg-background p-3">
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Clock className="size-3.5" />
                <span>Teaching Hours</span>
              </div>
              <p className="mt-1 font-heading text-lg font-bold text-foreground">
                {stats.teachingHours}h
              </p>
            </div>
            <div className="rounded-lg border border-border/60 bg-background p-3">
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Users className="size-3.5" />
                <span>Students Mentored</span>
              </div>
              <p className="mt-1 font-heading text-lg font-bold text-foreground">
                {stats.studentsTaughtCount}
              </p>
            </div>
            <div className="rounded-lg border border-border/60 bg-background p-3">
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Building2 className="size-3.5" />
                <span>Academies</span>
              </div>
              <p className="mt-1 font-heading text-lg font-bold text-foreground">
                {stats.academiesCount}
              </p>
            </div>
          </div>
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <FileCheck2 className="size-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>
              {stats.reportsSubmittedCount} student progress reports submitted across your teaching career.
            </span>
          </p>
        </div>
      )}

      {/* Personal Teaching Identity */}
      <div className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="teacher-headline">Professional Headline</Label>
          <Input
            id="teacher-headline"
            value={headline}
            onChange={(e) => setHeadline(e.target.value)}
            placeholder="e.g. Cambridge IGCSE Mathematics & Physics Specialist"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="teacher-qualification">Highest Qualification</Label>
            <Input
              id="teacher-qualification"
              value={qualification}
              onChange={(e) => setQualification(e.target.value)}
              placeholder="e.g. M.Sc. Mathematics, PGCE"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="teacher-years">Years of Teaching Experience</Label>
            <Input
              id="teacher-years"
              type="number"
              min={0}
              max={80}
              value={yearOfExperience}
              onChange={(e) => setYearOfExperience(e.target.value)}
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="teacher-bio">Educator Bio</Label>
          <Textarea
            id="teacher-bio"
            rows={4}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Share your teaching approach, exam tracks you specialize in, and student outcomes..."
          />
        </div>

        {/* Subjects Taught */}
        <div className="space-y-2.5">
          <Label>Subjects You Teach</Label>
          <div className="flex gap-2">
            <Select
              value={selectedSubject}
              onValueChange={(value) => setSelectedSubject(value ?? "")}
            >
              <SelectTrigger className="w-full">
                <SelectValue
                  placeholder={
                    taxonomyQuery.isLoading
                      ? "Loading platform subjects…"
                      : availablePlatformSubjects.length === 0
                        ? "All available platform subjects added"
                        : "Select a platform subject to add"
                  }
                />
              </SelectTrigger>
              <SelectContent>
                {availablePlatformSubjects.map((item) => (
                  <SelectItem key={item.id} value={item.name}>
                    {item.name} ({item.category})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              type="button"
              variant="outline"
              onClick={handleAddSubject}
              disabled={!selectedSubject}
              className="shrink-0"
            >
              <Plus className="size-4 mr-1" />
              Add
            </Button>
          </div>
          {subjects.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-1">
              {subjects.map((subject) => (
                <Badge
                  key={subject}
                  variant="secondary"
                  className="gap-1.5 py-1 pl-2.5 pr-1.5 text-xs"
                >
                  <span>{subject}</span>
                  <button
                    type="button"
                    onClick={() =>
                      setSubjects((prev) => prev.filter((item) => item !== subject))
                    }
                    className="rounded-full p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
                    aria-label={`Remove ${subject}`}
                  >
                    <Trash2 className="size-3" />
                  </button>
                </Badge>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Personal Awards, Certifications & Milestones */}
      <div className="space-y-4 border-t border-border/50 pt-6">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <Award className="size-4 text-primary" />
              <span>Certifications &amp; Career Accomplishments</span>
            </h3>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Highlight credentials, exam board fellowships, and teaching milestones.
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleAddAccomplishment}
          >
            <Plus className="size-3.5 mr-1" />
            Add Milestone
          </Button>
        </div>

        {accomplishments.length === 0 ? (
          <p className="rounded-lg border border-dashed border-border p-4 text-xs text-muted-foreground">
            No accomplishments added yet. Click &ldquo;Add Milestone&rdquo; to showcase awards or certifications.
          </p>
        ) : (
          <div className="space-y-3">
            {accomplishments.map((item, idx) => (
              <div
                key={idx}
                className="grid gap-2.5 rounded-lg border border-border/70 bg-muted/10 p-3 sm:grid-cols-12 sm:items-center"
              >
                <div className="sm:col-span-5">
                  <Input
                    value={item.title}
                    onChange={(e) =>
                      setAccomplishments((prev) =>
                        prev.map((entry, i) =>
                          i === idx ? { ...entry, title: e.target.value } : entry,
                        ),
                      )
                    }
                    placeholder="Title (e.g. Certified IB Examiner)"
                  />
                </div>
                <div className="sm:col-span-4">
                  <Input
                    value={item.issuer ?? ""}
                    onChange={(e) =>
                      setAccomplishments((prev) =>
                        prev.map((entry, i) =>
                          i === idx ? { ...entry, issuer: e.target.value } : entry,
                        ),
                      )
                    }
                    placeholder="Issuer (e.g. Cambridge)"
                  />
                </div>
                <div className="sm:col-span-2">
                  <Input
                    value={item.year ?? ""}
                    onChange={(e) =>
                      setAccomplishments((prev) =>
                        prev.map((entry, i) =>
                          i === idx ? { ...entry, year: e.target.value } : entry,
                        ),
                      )
                    }
                    placeholder="Year"
                  />
                </div>
                <div className="sm:col-span-1 flex justify-end">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={() =>
                      setAccomplishments((prev) =>
                        prev.filter((_, i) => i !== idx),
                      )
                    }
                    aria-label="Remove accomplishment"
                  >
                    <Trash2 className="size-4 text-muted-foreground hover:text-destructive" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {updateMutation.isError && (
        <p className="text-xs font-medium text-destructive">
          Unable to save educator profile. Please try again.
        </p>
      )}

      <div className="flex items-center justify-end gap-3 border-t border-border/50 pt-5">
        {savedSuccess && (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
            <Check className="size-4" />
            Portfolio saved
          </span>
        )}
        <Button type="submit" disabled={updateMutation.isPending}>
          {updateMutation.isPending && (
            <Loader2 className="size-4 mr-2 animate-spin" />
          )}
          Save Educator Profile
        </Button>
      </div>
    </form>
  );
}
