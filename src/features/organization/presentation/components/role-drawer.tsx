import { useForm } from '@tanstack/react-form';
import {
  BarChart3,
  BookOpen,
  Building2,
  ChevronDown,
  ChevronRight,
  ClipboardCheck,
  Lock,
  MessageSquare,
  Search,
  Users,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { z } from 'zod';
import type {
  CreateOrganizationRoleDto,
  UpdateOrganizationRoleDto,
} from '@/shared/api/generated';
import type {
  OrganizationPermissionItem,
  OrganizationPermissionKey,
  OrganizationRoleDefinition,
} from '@/shared/domain';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { Checkbox } from '@/shared/ui/checkbox';
import { Field, FieldError, FieldLabel } from '@/shared/ui/field';
import { Input } from '@/shared/ui/input';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/shared/ui/sheet';
import { Textarea } from '@/shared/ui/textarea';

interface RoleDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  role: OrganizationRoleDefinition | null;
  permissionsCatalog: OrganizationPermissionItem[];
  onSaveRole: (data: {
    roleId?: string;
    dto: CreateOrganizationRoleDto | UpdateOrganizationRoleDto;
  }) => void;
  isSaving?: boolean;
}

const roleSchema = z.object({
  name: z.string().trim().min(1, 'Enter a role name.'),
  description: z.string(),
  permissions: z.array(z.string()),
  searchTerm: z.string(),
});

function getCategoryIcon(category: string) {
  const cat = category.toLowerCase();
  if (cat.includes('classroom')) return Users;
  if (cat.includes('lesson')) return BookOpen;
  if (cat.includes('assessment')) return ClipboardCheck;
  if (cat.includes('progress')) return BarChart3;
  if (cat.includes('communication')) return MessageSquare;
  return Building2;
}

export function RoleDrawer({
  isOpen,
  onClose,
  role,
  permissionsCatalog,
  onSaveRole,
  isSaving,
}: RoleDrawerProps) {
  const isEditing = Boolean(role);
  const isSystemRole = Boolean(role?.isSystem);
  const [collapsedCategories, setCollapsedCategories] = useState<
    Record<string, boolean>
  >({});

  const form = useForm({
    defaultValues: {
      name: role?.name ?? '',
      description: role?.description ?? '',
      permissions: (role ? [...role.permissions] : []) as string[],
      searchTerm: '',
    },
    validators: {
      onSubmit: roleSchema,
    },
    onSubmit: async ({ value }) => {
      const dto: CreateOrganizationRoleDto | UpdateOrganizationRoleDto = {
        name: value.name.trim(),
        description: value.description.trim() || undefined,
        permissions: value.permissions as OrganizationPermissionKey[],
      };
      onSaveRole({ roleId: role?.id, dto });
    },
  });

  useEffect(() => {
    if (role) {
      form.setFieldValue('name', role.name);
      form.setFieldValue('description', role.description ?? '');
      form.setFieldValue('permissions', [...role.permissions]);
    } else {
      form.setFieldValue('name', '');
      form.setFieldValue('description', '');
      form.setFieldValue('permissions', []);
    }
    form.setFieldValue('searchTerm', '');
  }, [role, isOpen, form]);

  const categories = useMemo(() => {
    const map = new Map<string, OrganizationPermissionItem[]>();
    for (const perm of permissionsCatalog) {
      const cat = perm.category || 'General Management';
      if (!map.has(cat)) {
        map.set(cat, []);
      }
      map.get(cat)!.push(perm);
    }
    return Array.from(map.entries()).map(([category, items]) => ({
      category,
      items,
    }));
  }, [permissionsCatalog]);

  const handleToggleCollapse = (cat: string) => {
    setCollapsedCategories((prev) => ({
      ...prev,
      [cat]: !prev[cat],
    }));
  };

  return (
    <Sheet open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <SheetContent
        side="right"
        className="w-full data-[side=right]:sm:max-w-2xl data-[side=right]:md:max-w-3xl flex flex-col p-0 gap-0 bg-background border-l border-border/80"
      >
        <SheetHeader className="px-6 py-5 border-b border-border/70 text-left shrink-0">
          <SheetTitle className="text-xl font-bold font-serif text-foreground">
            {isEditing ? 'Edit Role' : 'Create Role'}
          </SheetTitle>
          <SheetDescription className="text-xs text-muted-foreground mt-0.5">
            {isEditing
              ? 'Update the role details and permissions.'
              : 'Define the role details and permissions.'}
          </SheetDescription>
        </SheetHeader>

        <form
          id="role-drawer-form"
          onSubmit={(e) => {
            e.preventDefault();
            void form.handleSubmit();
          }}
          className="flex-1 overflow-y-auto px-6 py-5 space-y-6"
        >
          <form.Field name="name">
            {(field) => (
              <Field>
                <div className="flex items-center justify-between">
                  <FieldLabel className="text-xs font-medium text-foreground">
                    Role name
                  </FieldLabel>
                  {isSystemRole && (
                    <Badge
                      variant="outline"
                      className="bg-emerald-500/10 text-emerald-400 border-emerald-500/20 text-[11px] gap-1 px-2 py-0.5 rounded-md font-medium"
                    >
                      <Lock className="size-3" />
                      <span>System role</span>
                    </Badge>
                  )}
                </div>
                <Input
                  name={field.name}
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(e) => field.handleChange(e.target.value)}
                  placeholder="e.g. Academic Coordinator"
                  disabled={isSystemRole || isSaving}
                  className="h-9 text-xs rounded-lg bg-card/50 border-border/80"
                />
                <FieldError errors={field.state.meta.errors} />
              </Field>
            )}
          </form.Field>

          <form.Field name="description">
            {(field) => (
              <Field>
                <FieldLabel className="text-xs font-medium text-foreground">
                  Description
                </FieldLabel>
                <Textarea
                  name={field.name}
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(e) => field.handleChange(e.target.value)}
                  placeholder="Describe the responsibilities and scope for this role..."
                  rows={3}
                  disabled={isSaving}
                  className="text-xs rounded-lg bg-card/50 border-border/80 resize-none"
                />
              </Field>
            )}
          </form.Field>

          <form.Field name="permissions">
            {(permField) => (
              <form.Field name="searchTerm">
                {(searchField) => {
                  const selectedPermissions = permField.state.value;
                  const searchTerm = searchField.state.value;
                  const term = searchTerm.trim().toLowerCase();
                  const filteredCategories = !term
                    ? categories
                    : categories
                        .map(({ category, items }) => ({
                          category,
                          items: items.filter(
                            (item) =>
                              item.name.toLowerCase().includes(term) ||
                              item.id.toLowerCase().includes(term) ||
                              category.toLowerCase().includes(term),
                          ),
                        }))
                        .filter(({ items }) => items.length > 0);

                  const togglePermission = (id: string) => {
                    permField.handleChange(
                      selectedPermissions.includes(id)
                        ? selectedPermissions.filter((p) => p !== id)
                        : [...selectedPermissions, id],
                    );
                  };

                  const toggleCategory = (
                    categoryItems: OrganizationPermissionItem[],
                  ) => {
                    const itemIds: string[] = categoryItems.map((i) => i.id);
                    const allSelected = itemIds.every((id) =>
                      selectedPermissions.includes(id),
                    );
                    permField.handleChange(
                      allSelected
                        ? selectedPermissions.filter(
                            (id) => !itemIds.includes(id),
                          )
                        : Array.from(
                            new Set([...selectedPermissions, ...itemIds]),
                          ),
                    );
                  };

                  return (
                    <div className="space-y-3 pt-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-semibold text-foreground">
                            Permissions
                          </span>
                          <Badge
                            variant="outline"
                            className="bg-emerald-500/10 text-emerald-400 border-emerald-500/20 text-[11px] px-2 py-0.5 rounded-full font-medium"
                          >
                            {selectedPermissions.length} selected
                          </Badge>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="relative flex-1">
                          <Search className="absolute left-2.5 top-2.5 size-3.5 text-muted-foreground" />
                          <Input
                            name={searchField.name}
                            value={searchTerm}
                            onBlur={searchField.handleBlur}
                            onChange={(e) =>
                              searchField.handleChange(e.target.value)
                            }
                            placeholder="Search permissions..."
                            className="h-8 pl-8 text-xs rounded-lg bg-card/50 border-border/80"
                          />
                        </div>
                        <div className="flex items-center gap-2 text-xs shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              permField.handleChange(
                                permissionsCatalog.map((p) => p.id),
                              )
                            }
                            className="text-muted-foreground hover:text-emerald-400 font-medium transition-colors cursor-pointer"
                          >
                            Select all
                          </button>
                          <span className="text-muted-foreground/40">|</span>
                          <button
                            type="button"
                            onClick={() => permField.handleChange([])}
                            className="text-muted-foreground hover:text-foreground font-medium transition-colors cursor-pointer"
                          >
                            Clear all
                          </button>
                        </div>
                      </div>

                      <div className="space-y-2 pt-1">
                        {filteredCategories.map(({ category, items }) => {
                          const IconComp = getCategoryIcon(category);
                          const categoryItemIds: string[] = items.map(
                            (i) => i.id,
                          );
                          const selectedInCat = categoryItemIds.filter((id) =>
                            selectedPermissions.includes(id),
                          ).length;
                          const totalInCat = categoryItemIds.length;
                          const isAllSelected =
                            totalInCat > 0 && selectedInCat === totalInCat;
                          const isPartiallySelected =
                            selectedInCat > 0 && selectedInCat < totalInCat;
                          const isCollapsed = Boolean(
                            collapsedCategories[category],
                          );

                          return (
                            <div
                              key={category}
                              className="border border-border/70 rounded-xl bg-card/40 overflow-hidden transition-colors"
                            >
                              <div className="flex items-center justify-between px-3.5 py-2.5 bg-card/60 hover:bg-card/90 cursor-pointer transition-colors select-none">
                                <div
                                  className="flex items-center gap-2.5 flex-1 min-w-0"
                                  onClick={() => toggleCategory(items)}
                                >
                                  <Checkbox
                                    checked={isAllSelected}
                                    indeterminate={isPartiallySelected}
                                    className="size-4 data-checked:bg-emerald-500 data-checked:border-emerald-500 text-white rounded shrink-0"
                                    onClick={(e) => e.stopPropagation()}
                                    onCheckedChange={() =>
                                      toggleCategory(items)
                                    }
                                  />
                                  <div className="flex items-center gap-2 truncate">
                                    <IconComp className="size-4 text-emerald-400 shrink-0" />
                                    <span className="text-xs font-semibold text-foreground truncate">
                                      {category}{' '}
                                      <span
                                        className={
                                          selectedInCat > 0
                                            ? 'text-emerald-400 font-medium'
                                            : 'text-muted-foreground'
                                        }
                                      >
                                        ({selectedInCat}/{totalInCat})
                                      </span>
                                    </span>
                                  </div>
                                </div>

                                <button
                                  type="button"
                                  onClick={() => handleToggleCollapse(category)}
                                  className="text-muted-foreground hover:text-foreground p-1 shrink-0 ml-2 cursor-pointer"
                                  title={isCollapsed ? 'Expand' : 'Collapse'}
                                >
                                  {isCollapsed ? (
                                    <ChevronRight className="size-4" />
                                  ) : (
                                    <ChevronDown className="size-4" />
                                  )}
                                </button>
                              </div>

                              {!isCollapsed && (
                                <div className="px-3.5 py-2 space-y-1.5 border-t border-border/50 bg-background/50">
                                  {items.map((perm) => (
                                    <label
                                      key={perm.id}
                                      className="flex items-start gap-2.5 py-1.5 px-2 rounded-lg hover:bg-card/70 cursor-pointer transition-colors select-none"
                                    >
                                      <Checkbox
                                        checked={selectedPermissions.includes(
                                          perm.id,
                                        )}
                                        onCheckedChange={() =>
                                          togglePermission(perm.id)
                                        }
                                        className="size-4 mt-0.5 data-checked:bg-emerald-500 data-checked:border-emerald-500 text-white rounded shrink-0"
                                      />
                                      <div className="flex flex-col min-w-0">
                                        <span className="text-xs font-medium text-foreground">
                                          {perm.name}
                                        </span>
                                        {perm.description && (
                                          <span className="text-[11px] text-muted-foreground line-clamp-1">
                                            {perm.description}
                                          </span>
                                        )}
                                      </div>
                                    </label>
                                  ))}
                                </div>
                              )}
                            </div>
                          );
                        })}

                        {filteredCategories.length === 0 && (
                          <div className="text-center py-8 text-xs text-muted-foreground">
                            No permissions matching &ldquo;{searchTerm}&rdquo;
                          </div>
                        )}
                      </div>
                    </div>
                  );
                }}
              </form.Field>
            )}
          </form.Field>
        </form>

        <SheetFooter className="px-6 py-4 border-t border-border/70 flex flex-row items-center justify-end gap-3 shrink-0">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onClose}
            disabled={isSaving}
            className="h-9 px-4 rounded-lg text-xs border-border/80"
          >
            Cancel
          </Button>
          <form.Subscribe selector={(s) => s.values.name.trim()}>
            {(nameVal) => (
              <Button
                type="submit"
                form="role-drawer-form"
                size="sm"
                disabled={isSaving || !nameVal}
                className="h-9 px-4 rounded-lg text-xs bg-emerald-500 hover:bg-emerald-600 text-white font-medium shadow-xs"
              >
                {isSaving ? 'Saving...' : 'Save changes'}
              </Button>
            )}
          </form.Subscribe>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
