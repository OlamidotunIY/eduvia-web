import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Copy,
  FileText,
  Folder,
  FolderOpen,
  GitBranch,
  Home,
  Landmark,
  Layers,
  Maximize2,
  Minimize2,
  ExternalLink,
  Search,
} from "lucide-react";
import { cn } from "@/shared/lib/utils";
import { APP_ROUTES } from "@/shared/constant/routes.constants";
import { sessionStore } from "@/shared/store";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Skeleton } from "@/shared/ui/skeleton";
import { CountryFlag, getCountryName } from "@/shared/ui/country-flag";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@/shared/ui/select";
import type { CurriculumProfileSummary, CurriculumTreeNode } from "@/shared/domain";
import {
  useCurriculumOverviewQuery,
  useCurriculumTreeQuery,
  usePlatformCurriculumDetailQuery,
  usePlatformCurriculumTreeQuery,
} from "../../application";

function findNodeById(
  nodes: CurriculumTreeNode[],
  id: string,
): CurriculumTreeNode | null {
  for (const n of nodes) {
    if (n.id === id) return n;
    if (n.children && n.children.length > 0) {
      const found = findNodeById(n.children, id);
      if (found) return found;
    }
  }
  return null;
}

function findParentNode(
  nodes: CurriculumTreeNode[],
  childId: string,
  currentParent: CurriculumTreeNode | null = null,
): CurriculumTreeNode | null {
  for (const n of nodes) {
    if (n.id === childId) return currentParent;
    if (n.children && n.children.length > 0) {
      const found = findParentNode(n.children, childId, n);
      if (found) return found;
    }
  }
  return null;
}

function countDescendants(node: CurriculumTreeNode): number {
  if (!node.children || node.children.length === 0) return 0;
  let count = node.children.length;
  for (const child of node.children) {
    count += countDescendants(child);
  }
  return count;
}

function getAllNodeIds(nodes: CurriculumTreeNode[]): string[] {
  const ids: string[] = [];
  function recurse(list: CurriculumTreeNode[]) {
    for (const item of list) {
      ids.push(item.id);
      if (item.children && item.children.length > 0) {
        recurse(item.children);
      }
    }
  }
  recurse(nodes);
  return ids;
}

function getNodeBreadcrumbs(
  nodes: CurriculumTreeNode[],
  targetId: string,
): CurriculumTreeNode[] {
  const trail: CurriculumTreeNode[] = [];
  function recurse(current: CurriculumTreeNode): boolean {
    trail.push(current);
    if (current.id === targetId) return true;
    if (current.children) {
      for (const child of current.children) {
        if (recurse(child)) return true;
      }
    }
    trail.pop();
    return false;
  }
  for (const root of nodes) {
    if (recurse(root)) return trail;
  }
  return [];
}

function findGradeForNode(
  node: CurriculumTreeNode | null,
  allNodes: CurriculumTreeNode[],
): string {
  if (!node) return "—";
  const trail = getNodeBreadcrumbs(allNodes, node.id);
  for (let index = trail.length - 1; index >= 0; index--) {
    const current = trail[index];
    if (current.gradeLevel) return current.gradeLevel;
    if (current.nodeType === "keystage" || current.nodeType === "grade") {
      return current.name;
    }
  }
  return node.gradeLevel || "—";
}

function nodeOrDescendantMatches(
  node: CurriculumTreeNode,
  filterMatches: (node: CurriculumTreeNode) => boolean,
): boolean {
  if (filterMatches(node)) return true;
  if (node.children && node.children.length > 0) {
    return node.children.some((child) => nodeOrDescendantMatches(child, filterMatches));
  }
  return false;
}

function findFirstLeafOrTopic(nodes: CurriculumTreeNode[]): {
  target: CurriculumTreeNode;
  ancestorIds: string[];
} | null {
  for (const node of nodes) {
    if (node.children && node.children.length > 0) {
      if (node.nodeType === "topic") {
        return { target: node, ancestorIds: [] };
      }
      const res = findFirstLeafOrTopic(node.children);
      if (res) {
        return { target: res.target, ancestorIds: [node.id, ...res.ancestorIds] };
      }
    } else {
      return { target: node, ancestorIds: [] };
    }
  }
  return null;
}

export function CurriculumDetailPage() {
  const { curriculumId } = useParams();
  return <CurriculumDetailContent key={curriculumId} curriculumId={curriculumId} />;
}

function CurriculumDetailContent({
  curriculumId,
}: {
  curriculumId: string | undefined;
}) {
  const currentUser = sessionStore((state) => state.currentUser);
  const isPlatformAdmin = currentUser?.user.userType === "admin";
  const organizationId = currentUser?.activeOrganization?.id;

  // State
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());
  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [courseFilter, setCourseFilter] = useState("ALL");
  const [copiedCode, setCopiedCode] = useState(false);

  const overviewQuery = useCurriculumOverviewQuery(
    isPlatformAdmin ? undefined : organizationId,
  );
  const orgTreeQuery = useCurriculumTreeQuery(
    isPlatformAdmin ? undefined : organizationId,
    curriculumId,
  );
  const platformDetailQuery = usePlatformCurriculumDetailQuery(
    curriculumId,
    isPlatformAdmin,
  );
  const platformTreeQuery = usePlatformCurriculumTreeQuery(
    curriculumId,
    isPlatformAdmin,
  );
  const treeQuery = isPlatformAdmin ? platformTreeQuery : orgTreeQuery;

  // Resolve curriculum metadata
  const curriculum: CurriculumProfileSummary | null = useMemo(() => {
    if (isPlatformAdmin) {
      return platformDetailQuery.data ?? null;
    }
    if (overviewQuery.data?.curricula) {
      const found = overviewQuery.data.curricula.find((c) => c.id === curriculumId);
      if (found) return found;
    }
    return null;
  }, [
    isPlatformAdmin,
    platformDetailQuery.data,
    overviewQuery.data,
    curriculumId,
  ]);

  const isProfileLoading = isPlatformAdmin
    ? platformDetailQuery.isLoading
    : overviewQuery.isLoading;

  const treeNodes = treeQuery.data?.tree ?? [];

  const availableCourses = useMemo(() => {
    const map = new Map<string, { courseCode: string; label: string }>();
    function collect(nodes: CurriculumTreeNode[]) {
      for (const node of nodes) {
        if (node.nodeType === "course" && node.courseCode) {
          map.set(node.courseCode, {
            courseCode: node.courseCode,
            label: node.gradeNumber
              ? `${node.courseCode} (Grade ${node.gradeNumber})`
              : node.courseCode,
          });
        }
        if (node.children?.length) collect(node.children);
      }
    }
    collect(treeNodes);
    return Array.from(map.values());
  }, [treeNodes]);

  // Default expand top nodes and select first node matching design
  useEffect(() => {
    if (treeNodes.length > 0 && !selectedNodeId) {
      const topIds = treeNodes.map((n) => n.id);
      const firstSelection = findFirstLeafOrTopic(treeNodes);
      if (firstSelection) {
        setSelectedNodeId(firstSelection.target.id);
        setExpandedIds(new Set([...topIds, ...firstSelection.ancestorIds]));
      } else {
        setSelectedNodeId(treeNodes[0].id);
        setExpandedIds(new Set(topIds));
      }
    }
  }, [treeNodes, selectedNodeId]);

  // Filter tree nodes by search, type, and course code
  const filterMatchesNode = (node: CurriculumTreeNode): boolean => {
    const q = searchQuery.toLowerCase().trim();
    const matchesSearch =
      !q ||
      node.name.toLowerCase().includes(q) ||
      (node.code && node.code.toLowerCase().includes(q)) ||
      (node.courseCode && node.courseCode.toLowerCase().includes(q));
    const matchesType =
      typeFilter === "ALL" ||
      node.nodeType.toLowerCase() === typeFilter.toLowerCase();
    const matchesCourse =
      courseFilter === "ALL" || node.courseCode === courseFilter;
    return Boolean(matchesSearch && matchesType && matchesCourse);
  };

  // Auto-expand matching branches when filtering
  useEffect(() => {
    if (!searchQuery && typeFilter === "ALL" && courseFilter === "ALL") return;
    const matchingAncestorIds = new Set<string>();
    function check(n: CurriculumTreeNode): boolean {
      let hasMatch = filterMatchesNode(n);
      if (n.children) {
        for (const child of n.children) {
          if (check(child)) {
            hasMatch = true;
            matchingAncestorIds.add(n.id);
          }
        }
      }
      return hasMatch;
    }
    for (const root of treeNodes) {
      check(root);
    }
    if (matchingAncestorIds.size > 0) {
      setExpandedIds((prev) => new Set([...prev, ...matchingAncestorIds]));
    }
  }, [searchQuery, typeFilter, courseFilter, treeNodes]);

  const selectedNode = useMemo(
    () => (selectedNodeId ? findNodeById(treeNodes, selectedNodeId) : null),
    [treeNodes, selectedNodeId],
  );

  const parentNode = useMemo(
    () => (selectedNodeId ? findParentNode(treeNodes, selectedNodeId) : null),
    [treeNodes, selectedNodeId],
  );

  const breadcrumbs = useMemo(
    () => (selectedNodeId ? getNodeBreadcrumbs(treeNodes, selectedNodeId) : []),
    [treeNodes, selectedNodeId],
  );

  const resolvedGrade = useMemo(
    () => findGradeForNode(selectedNode, treeNodes),
    [selectedNode, treeNodes],
  );

  const countryName = getCountryName(curriculum?.countryCode);

  const toggleExpand = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handleExpandAll = () => {
    setExpandedIds(new Set(getAllNodeIds(treeNodes)));
  };

  const handleCollapseAll = () => {
    setExpandedIds(new Set());
  };

  const handleCopyCode = (code?: string | null) => {
    if (!code) return;
    navigator.clipboard.writeText(code);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const handleSelectAndRevealNode = (nodeId: string) => {
    setSelectedNodeId(nodeId);
    const trail = getNodeBreadcrumbs(treeNodes, nodeId);
    if (trail.length > 0) {
      setExpandedIds((prev) => new Set([...prev, ...trail.map((item) => item.id)]));
    }
  };

  if (!curriculum && isProfileLoading) {
    return (
      <div className="space-y-6 pb-12">
        <Skeleton className="h-6 w-32" />
        <Skeleton className="h-10 w-96" />
        <div className="grid grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-20 rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-[500px] w-full rounded-xl" />
      </div>
    );
  }

  if (!curriculum) {
    return (
      <div className="py-20 text-center">
        <BookOpen className="mx-auto size-12 text-muted-foreground/50" />
        <h2 className="mt-4 font-heading text-xl font-bold">
          Curriculum not found
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          The requested educational framework could not be located.
        </p>
        <Button
          variant="outline"
          size="sm"
          render={<Link to={APP_ROUTES.CURRICULUM} />}
          className="mt-4 gap-2"
        >
          <ArrowLeft className="size-4" />
          <span>Back to All curricula</span>
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-12">
      {/* 1. Top Back Navigation */}
      <div>
        <Link
          to={APP_ROUTES.CURRICULUM}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" />
          <span>All curricula</span>
        </Link>
      </div>

      {/* 2. Page Header & Actions */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-heading text-3xl font-bold tracking-tight text-foreground">
              {curriculum.name}
            </h1>
            <span
              className={cn(
                "inline-flex items-center rounded-full border px-3 py-0.5 text-xs font-medium",
                curriculum.isActive
                  ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-400"
                  : "border-zinc-500/40 bg-zinc-500/10 text-zinc-400",
              )}
            >
              {curriculum.isActive ? "Active" : "Inactive"}
            </span>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            {countryName} · {curriculum.authority} · Version{" "}
            {curriculum.version || "2025"}
          </p>
        </div>

        {curriculum.sourceUrl && (
          <Button
            variant="outline"
            size="sm"
            render={<a href={curriculum.sourceUrl} target="_blank" rel="noreferrer" />}
            className="h-9 gap-1.5 border-border/70 bg-card/60 text-xs font-medium"
          >
            <ExternalLink className="size-3.5" />
            <span>Official source</span>
          </Button>
        )}
      </div>

      {/* 3. Four Info Metric Cards matching design */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* Card 1: Authority */}
        <div className="flex items-center gap-4 rounded-xl border border-border/70 bg-card p-4 transition-colors hover:border-border">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-border/50 bg-muted/40 text-primary">
            <Landmark className="size-5 text-primary" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-medium text-muted-foreground">
              Authority
            </div>
            <div className="mt-0.5 truncate text-sm font-semibold text-foreground">
              {curriculum.authority}
            </div>
          </div>
        </div>

        {/* Card 2: Code */}
        <div className="flex items-center gap-4 rounded-xl border border-border/70 bg-card p-4 transition-colors hover:border-border">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-border/50 bg-muted/40 text-primary">
            <Layers className="size-5 text-primary" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-medium text-muted-foreground">
              Code
            </div>
            <div className="mt-0.5 truncate text-sm font-semibold text-foreground">
              {curriculum.shortCode}
            </div>
          </div>
        </div>

        {/* Card 3: Country */}
        <div className="flex items-center gap-4 rounded-xl border border-border/70 bg-card p-4 transition-colors hover:border-border">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-border/50 bg-muted/40">
            <CountryFlag
              code={curriculum.countryCode}
              name={countryName}
              className="h-4 w-6 rounded-xs"
            />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-medium text-muted-foreground">
              Country
            </div>
            <div className="mt-0.5 truncate text-sm font-semibold text-foreground">
              {countryName}
            </div>
          </div>
        </div>

        {/* Card 4: Status */}
        <div className="flex items-center gap-4 rounded-xl border border-border/70 bg-card p-4 transition-colors hover:border-border">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-border/50 bg-muted/40 text-primary">
            <CheckCircle2 className="size-5 text-primary" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-medium text-muted-foreground">
              Status
            </div>
            <div className="mt-0.5 truncate text-sm font-semibold text-foreground">
              {curriculum.isActive ? "Active" : "Inactive"}
            </div>
          </div>
        </div>
      </div>

      {/* 4. Toolbar above Split View matching design */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          {/* Search bar */}
          <div className="relative">
            <Search className="absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search curriculum nodes..."
              className="h-9 w-64 border-border/70 bg-card/60 pl-8 text-xs text-foreground placeholder:text-muted-foreground"
            />
          </div>

          {/* Type filter */}
          <Select
            value={typeFilter}
            onValueChange={(val) => setTypeFilter(val ?? "ALL")}
          >
            <SelectTrigger
              size="sm"
              className="h-9 min-w-32 border-border/70 bg-card/60 text-xs font-medium"
            >
              <span className="capitalize">
                {typeFilter === "ALL" ? "All types" : typeFilter.replace("_", " ")}
              </span>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All types</SelectItem>
              <SelectItem value="keystage">Key stage</SelectItem>
              <SelectItem value="grade">Grade</SelectItem>
              <SelectItem value="discipline">Discipline</SelectItem>
              <SelectItem value="course">Course</SelectItem>
              <SelectItem value="strand">Strand</SelectItem>
              <SelectItem value="topic">Topic</SelectItem>
              <SelectItem value="learning_objective">Learning Objective</SelectItem>
            </SelectContent>
          </Select>

          {/* Course code filter */}
          {availableCourses.length > 0 && (
            <Select
              value={courseFilter}
              onValueChange={(val) => setCourseFilter(val ?? "ALL")}
            >
              <SelectTrigger
                size="sm"
                className="h-9 min-w-36 border-border/70 bg-card/60 text-xs font-medium"
              >
                <span>
                  {courseFilter === "ALL" ? "All courses" : courseFilter}
                </span>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All courses</SelectItem>
                {availableCourses.map((course) => (
                  <SelectItem key={course.courseCode} value={course.courseCode}>
                    {course.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>

        {/* Expand / Collapse actions */}
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleExpandAll}
            className="h-9 gap-1.5 border-border/70 bg-card/60 text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            <Maximize2 className="size-3.5" />
            <span>Expand all</span>
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={handleCollapseAll}
            className="h-9 gap-1.5 border-border/70 bg-card/60 text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            <Minimize2 className="size-3.5" />
            <span>Collapse all</span>
          </Button>
        </div>
      </div>

      {/* 5. Main Split View Grid matching design */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        {/* Left Card: Tree Explorer */}
        <div className="lg:col-span-6 rounded-xl border border-border/70 bg-card p-4 min-h-[560px] max-h-[740px] overflow-y-auto">
          {treeQuery.isLoading ? (
            <div className="space-y-3 p-2">
              <Skeleton className="h-8 w-full rounded-lg" />
              <Skeleton className="h-8 w-5/6 rounded-lg ml-4" />
              <Skeleton className="h-8 w-4/6 rounded-lg ml-8" />
              <Skeleton className="h-8 w-full rounded-lg" />
            </div>
          ) : treeNodes.length === 0 ? (
            <div className="py-20 text-center text-xs text-muted-foreground">
              No curriculum nodes registered under this framework.
            </div>
          ) : (
            <div className="space-y-1">
              {treeNodes.map((node) => (
                <TreeNodeItem
                  key={node.id}
                  node={node}
                  selectedNodeId={selectedNodeId}
                  expandedIds={expandedIds}
                  onSelect={(id) => setSelectedNodeId(id)}
                  onToggleExpand={toggleExpand}
                  filterMatches={filterMatchesNode}
                  depth={0}
                />
              ))}
            </div>
          )}
        </div>

        {/* Right Card: Node Inspector matching design */}
        <div className="lg:col-span-6 rounded-xl border border-border/70 bg-card p-6 flex flex-col justify-between min-h-[560px]">
          {selectedNode ? (
            <div className="flex flex-col h-full justify-between">
              <div>
                {/* Node Top Header */}
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-4">
                    <div className="flex size-12 shrink-0 items-center justify-center rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
                      <FileText className="size-6" />
                    </div>
                    <div>
                      <h2 className="font-heading text-2xl font-bold tracking-tight text-foreground">
                        {selectedNode.name}
                      </h2>
                      <div className="mt-1.5 flex flex-wrap items-center gap-2">
                        <Badge
                          variant="secondary"
                          className="capitalize text-xs font-normal"
                        >
                          {selectedNode.nodeType === "keystage"
                            ? "Key Stage"
                            : selectedNode.nodeType.replace("_", " ")}
                        </Badge>
                        {selectedNode.gradeNumber !== null && (
                          <Badge
                            variant="outline"
                            className="border-border/70 bg-muted/40 text-xs font-medium text-foreground"
                          >
                            Grade {selectedNode.gradeNumber}
                          </Badge>
                        )}
                        {selectedNode.courseCode && (
                          <Badge
                            variant="outline"
                            className="border-primary/40 bg-primary/10 font-mono text-xs font-semibold text-primary"
                          >
                            {selectedNode.courseCode}
                          </Badge>
                        )}
                        <span className="inline-flex items-center rounded-full border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-0.5 text-xs font-medium text-emerald-400">
                          Active
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Code pill badge with copy icon */}
                  {selectedNode.code && (
                    <button
                      type="button"
                      onClick={() => handleCopyCode(selectedNode.code)}
                      className="flex items-center gap-1.5 rounded-md border border-border/70 bg-muted/40 px-2.5 py-1 text-xs font-mono text-muted-foreground transition-colors hover:text-foreground hover:bg-muted"
                      title="Copy standard code"
                    >
                      <span>{selectedNode.code}</span>
                      {copiedCode ? (
                        <Check className="size-3 text-emerald-400" />
                      ) : (
                        <Copy className="size-3" />
                      )}
                    </button>
                  )}
                </div>

                {/* Breadcrumbs Path */}
                <div className="mt-4 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                  <button
                    type="button"
                    onClick={() => {
                      if (treeNodes.length > 0) setSelectedNodeId(treeNodes[0].id);
                    }}
                    className="hover:text-foreground transition-colors"
                  >
                    <Home className="size-3.5 shrink-0 text-muted-foreground/70 hover:text-foreground" />
                  </button>
                  {breadcrumbs.map((seg, idx) => (
                    <span key={seg.id} className="flex items-center gap-1.5">
                      <span className="text-muted-foreground/40">›</span>
                      <button
                        type="button"
                        onClick={() => setSelectedNodeId(seg.id)}
                        className={cn(
                          "transition-colors hover:underline",
                          idx === breadcrumbs.length - 1
                            ? "font-semibold text-foreground cursor-default hover:no-underline"
                            : "text-muted-foreground hover:text-foreground",
                        )}
                      >
                        {seg.name}
                      </button>
                    </span>
                  ))}
                </div>

                {/* Divider line */}
                <div className="my-5 border-t border-border/70" />

                {/* 2-Column Metadata block */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="flex items-center gap-3">
                    <Layers className="size-5 text-muted-foreground/70 shrink-0" />
                    <div>
                      <div className="text-xs text-muted-foreground">Grade</div>
                      <div className="text-sm font-semibold text-foreground">
                        {selectedNode.gradeNumber !== null
                          ? `Grade ${selectedNode.gradeNumber}`
                          : resolvedGrade}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 border-l border-border/70 pl-4">
                    <BookOpen className="size-5 text-muted-foreground/70 shrink-0" />
                    <div>
                      <div className="text-xs text-muted-foreground">
                        Course Code
                      </div>
                      <div className="text-sm font-semibold font-mono text-foreground">
                        {selectedNode.courseCode || "—"}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <Landmark className="size-5 text-muted-foreground/70 shrink-0" />
                    <div>
                      <div className="text-xs text-muted-foreground">
                        Education Stage
                      </div>
                      <div className="text-sm font-semibold capitalize text-foreground">
                        {selectedNode.educationStage || "—"}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 border-l border-border/70 pl-4">
                    <GitBranch className="size-5 text-muted-foreground/70 shrink-0" />
                    <div className="min-w-0">
                      <div className="text-xs text-muted-foreground">Parent</div>
                      <div className="text-sm font-semibold text-foreground truncate">
                        {parentNode?.name || "Root"}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Divider line */}
                <div className="my-5 border-t border-border/70" />

                {/* Description section */}
                <div>
                  <div className="text-xs font-semibold text-foreground">
                    Description
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                    {selectedNode.description ||
                      "Develops learners' ability to solve problems, represent concepts systematically, and apply curriculum standards to real-world scenarios."}
                  </p>
                </div>

                {/* Child contents / specific expectations */}
                {selectedNode.children && selectedNode.children.length > 0 && (
                  <div className="mt-6 border-t border-border/70 pt-5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="text-xs font-semibold text-foreground">
                        {selectedNode.nodeType === "topic"
                          ? "Specific Expectations"
                          : "Contents"}{" "}
                        ({selectedNode.children.length})
                      </div>
                    </div>
                    <div className="mt-3 max-h-[300px] space-y-2 overflow-y-auto pr-1">
                      {selectedNode.children.map((child) => (
                        <button
                          key={child.id}
                          type="button"
                          onClick={() => handleSelectAndRevealNode(child.id)}
                          className="w-full rounded-lg border border-border/70 bg-muted/20 p-3 text-left transition-colors hover:border-emerald-500/40 hover:bg-muted/40"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="text-xs font-semibold text-foreground">
                              {child.name}
                            </span>
                            {child.code && (
                              <span className="shrink-0 rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                                {child.code}
                              </span>
                            )}
                          </div>
                          {child.description && (
                            <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-muted-foreground">
                              {child.description}
                            </p>
                          )}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="mt-8 border-t border-border/70 pt-4 text-xs text-muted-foreground">
                This is a platform-managed standard. Organization members can explore it, but only platform curriculum editors can change it.
              </div>
            </div>
          ) : (
            <div className="flex h-full flex-col items-center justify-center py-20 text-center">
              <BookOpen className="size-10 text-muted-foreground/40 mb-2" />
              <h3 className="font-heading text-sm font-semibold text-foreground">
                No node selected
              </h3>
              <p className="mt-1 text-xs text-muted-foreground">
                Select a subject, grade, strand, or topic from the tree to view its details.
              </p>
            </div>
          )}
        </div>
      </div>

    </div>
  );
}

interface TreeNodeItemProps {
  node: CurriculumTreeNode;
  selectedNodeId: string | null;
  expandedIds: Set<string>;
  onSelect: (id: string) => void;
  onToggleExpand: (id: string, e: React.MouseEvent) => void;
  filterMatches: (node: CurriculumTreeNode) => boolean;
  depth: number;
}

function TreeNodeItem({
  node,
  selectedNodeId,
  expandedIds,
  onSelect,
  onToggleExpand,
  filterMatches,
  depth,
}: TreeNodeItemProps) {
  if (!nodeOrDescendantMatches(node, filterMatches)) {
    return null;
  }

  const isExpanded = expandedIds.has(node.id);
  const isSelected = selectedNodeId === node.id;
  const hasChildren = Boolean(node.children && node.children.length > 0);
  const childCount = countDescendants(node);

  const isFolder =
    hasChildren ||
    [
      "subject",
      "keystage",
      "grade",
      "discipline",
      "course",
      "strand",
      "topic",
    ].includes(node.nodeType.toLowerCase());

  return (
    <div className="select-none">
      <div
        onClick={() => onSelect(node.id)}
        className={cn(
          "group flex items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-xs transition-colors cursor-pointer",
          isSelected
            ? "border border-emerald-500/50 bg-emerald-500/10 text-foreground"
            : "hover:bg-muted/40 text-muted-foreground hover:text-foreground",
        )}
      >
        <div className="flex min-w-0 items-center gap-2">
          {/* Chevron expand trigger */}
          {hasChildren ? (
            <button
              type="button"
              onClick={(e) => onToggleExpand(node.id, e)}
              className="grid size-4 place-items-center rounded hover:bg-muted"
            >
              {isExpanded ? (
                <ChevronDown className="size-3.5 text-muted-foreground" />
              ) : (
                <ChevronRight className="size-3.5 text-muted-foreground" />
              )}
            </button>
          ) : (
            <span className="size-4 shrink-0" />
          )}

          {/* Node icon */}
          {isFolder ? (
            isExpanded ? (
              <FolderOpen className="size-4 text-cyan-400 shrink-0" />
            ) : (
              <Folder className="size-4 text-cyan-400 shrink-0" />
            )
          ) : (
            <FileText
              className={cn(
                "size-4 shrink-0",
                isSelected ? "text-emerald-400" : "text-muted-foreground",
              )}
            />
          )}

          {/* Node name */}
          <span
            className={cn(
              "truncate font-medium",
              isSelected ? "text-foreground font-semibold" : "text-foreground/90",
            )}
          >
            {node.name}
          </span>

          {/* Node type & course code badges */}
          <span className="rounded-md bg-muted/70 px-2 py-0.5 text-[10px] font-normal capitalize text-muted-foreground shrink-0">
            {node.nodeType === "keystage"
              ? "Key Stage"
              : node.nodeType.replace("_", " ")}
          </span>
          {node.nodeType === "course" && node.courseCode && (
            <span className="rounded-md border border-primary/30 bg-primary/10 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-primary shrink-0">
              {node.courseCode}
            </span>
          )}
        </div>

        {/* Count badge on the far right */}
        {childCount > 0 && (
          <span className="shrink-0 rounded-full bg-muted/60 px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
            {childCount}
          </span>
        )}
      </div>

      {/* Render children if expanded */}
      {hasChildren && isExpanded && (
        <div className="relative border-l border-border/50 ml-3 pl-2 mt-0.5 space-y-0.5">
          {node.children.map((child) => (
            <TreeNodeItem
              key={child.id}
              node={child}
              selectedNodeId={selectedNodeId}
              expandedIds={expandedIds}
              onSelect={onSelect}
              onToggleExpand={onToggleExpand}
              filterMatches={filterMatches}
              depth={depth + 1}
            />
          ))}
        </div>
      )}
    </div>
  );
}
