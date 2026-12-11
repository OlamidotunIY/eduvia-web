import { useMemo, useState } from "react";
import { School } from "lucide-react";
import { DataCard } from "@/shared/composites/data-card";
import { DataTable } from "@/shared/composites/data-table";
import { DataViewToggle } from "@/shared/composites/data-view";
import type {
  Classroom,
  ClassroomStudent,
  OrganizationSubject,
} from "@/shared/domain";
import { systemSettingsStore } from "@/shared/store";
import { Button } from "@/shared/ui/button";
import {
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
} from "@/shared/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { ClassroomCard } from "./classroom-card";
import {
  classroomColumnLabels,
  createClassroomColumns,
} from "./classroom-columns";

interface ClassroomsTableProps {
  classrooms: Classroom[];
  subjects: OrganizationSubject[];
  studentsByClassroom?: Map<string, ClassroomStudent[]>;
  teachersById?: Map<string, { name: string; imageUrl: string | null }>;
  isLoading?: boolean;
  isReloading?: boolean;
  onReload?: () => void;
  onOpen: (classroom: Classroom) => void;
  onManageStudents: (classroom: Classroom) => void;
  onPause: (classroom: Classroom) => void;
  onClose: (classroom: Classroom) => void;
  onDelete: (classroom: Classroom) => void;
  canUpdate: boolean;
  emptyAction?: React.ReactNode;
}

export function ClassroomsTable({
  classrooms,
  subjects,
  studentsByClassroom,
  teachersById,
  isLoading,
  isReloading,
  onReload,
  onOpen,
  onManageStudents,
  onPause,
  onClose,
  onDelete,
  canUpdate,
  emptyAction,
}: ClassroomsTableProps) {
  const [status, setStatus] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const viewMode = systemSettingsStore((state) => state.classrooms.viewMode);
  const setViewMode = systemSettingsStore(
    (state) => state.setClassroomsViewMode,
  );

  const subjectNameById = useMemo(
    () => new Map(subjects.map((subject) => [subject.id, subject.name])),
    [subjects],
  );
  const columns = useMemo(
    () =>
      createClassroomColumns({
        subjectNameById,
        onManageStudents,
        onPause,
        onClose,
        onDelete,
        canUpdate,
      }),
    [subjectNameById, onManageStudents, onPause, onClose, onDelete, canUpdate],
  );
  const filteredClassrooms = useMemo(
    () =>
      classrooms.filter(
        (classroom) =>
          status === "all" || classroom.status.toLowerCase() === status,
      ),
    [classrooms, status],
  );
  const isFiltered = status !== "all";

  const filterContent = (
    <div className="space-y-3">
      <DropdownMenuGroup>
        <DropdownMenuLabel>Classroom status</DropdownMenuLabel>
        <DropdownMenuRadioGroup
          value={status}
          onValueChange={(value) => setStatus(value ?? "all")}
        >
          <DropdownMenuRadioItem value="all">
            All classrooms
          </DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="active">Active</DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="paused">Paused</DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="closed">Closed</DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
      </DropdownMenuGroup>
      {isFiltered ? (
        <>
          <DropdownMenuSeparator />
          <Button
            type="button"
            variant="ghost"
            size="xs"
            className="w-full justify-start text-xs font-medium text-destructive hover:bg-destructive/10 hover:text-destructive"
            onClick={() => setStatus("all")}
          >
            Clear filter
          </Button>
        </>
      ) : null}
    </div>
  );

  const filterSlot = (
    <Select
      value={status}
      onValueChange={(value) => setStatus(value ?? "all")}
    >
      <SelectTrigger size="sm" className="h-8 shrink-0 min-w-32 rounded-lg text-xs">
        <SelectValue>
          {status === "all"
            ? "All statuses"
            : status.charAt(0).toUpperCase() + status.slice(1)}
        </SelectValue>
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="all">All statuses</SelectItem>
        <SelectItem value="active">Active</SelectItem>
        <SelectItem value="paused">Paused</SelectItem>
        <SelectItem value="closed">Closed</SelectItem>
      </SelectContent>
    </Select>
  );

  const viewToggle = (
    <DataViewToggle value={viewMode} onChange={setViewMode} />
  );

  if (viewMode === "card") {
    return (
      <DataCard
        data={filteredClassrooms}
        getItemKey={(classroom) => classroom.id}
        isLoading={isLoading}
        isReloading={isReloading}
        onReload={onReload}
        filterContent={filterContent}
        filterSlot={filterSlot}
        isFiltered={isFiltered}
        searchValue={searchQuery}
        onSearchChange={setSearchQuery}
        getSearchText={(classroom) => classroom.name}
        searchPlaceholder="Search classrooms..."
        toolbarActions={viewToggle}
        emptyIcon={School}
        emptyHeading="No classrooms yet"
        emptyDescription="Create your first classroom to organise learners, recurring lessons, and teaching materials."
        emptyAction={emptyAction}
        renderCard={(classroom) => (
          <ClassroomCard
            classroom={classroom}
            subjectName={subjectNameById.get(classroom.subjectId)}
            teacher={teachersById?.get(classroom.primaryTeacherId)}
            enrolledStudents={studentsByClassroom?.get(classroom.id)}
            canUpdate={canUpdate}
            onOpen={onOpen}
            onManageStudents={onManageStudents}
            onPause={onPause}
            onClose={onClose}
            onDelete={onDelete}
          />
        )}
      />
    );
  }

  return (
    <DataTable
      columns={columns}
      data={filteredClassrooms}
      isLoading={isLoading}
      isReloading={isReloading}
      onReload={onReload}
      filterContent={filterContent}
      filterSlot={filterSlot}
      isFiltered={isFiltered}
      searchKey="name"
      searchValue={searchQuery}
      onSearchChange={setSearchQuery}
      searchPlaceholder="Search classrooms..."
      columnLabels={classroomColumnLabels}
      toolbarActions={viewToggle}
      emptyIcon={School}
      emptyHeading="No classrooms yet"
      emptyDescription="Create your first classroom to organise learners, recurring lessons, and teaching materials."
      emptyAction={emptyAction}
      onRowClick={onOpen}
    />
  );
}
