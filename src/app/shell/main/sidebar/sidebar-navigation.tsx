import {
  BarChart3,
  Bell,
  BookOpen,
  CalendarDays,
  ClipboardCheck,
  Command,
  Compass,
  CreditCard,
  FileText,
  GraduationCap,
  HeartHandshake,
  Layers,
  LibraryBig,
  MessageSquare,
  School,
  ScrollText,
  ShieldCheck,
  UserCheck,
  Users,
  UsersRound,
  WandSparkles,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { NavLink, useLocation } from 'react-router-dom'
import type { EduviaRole, OrganizationPermission } from '@/shared/domain'
import { APP_ROUTES } from '@/shared/constant/routes.constants'
import {
  sessionStore,
  useRememberedCommandCenterThread,
  useRememberedMessagesRoom,
} from '@/shared/store'
import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from '@/shared/ui/sidebar'

type WorkspaceRole = Exclude<EduviaRole, 'pending'>
type NavigationItem = { label: string; to: string; icon: LucideIcon; requiredPermission?: OrganizationPermission }
type NavigationGroup = { label?: string; items: NavigationItem[] }

const teacherGroups: NavigationGroup[] = [
  {
    items: [
      { label: 'Command Center', to: APP_ROUTES.DASHBOARD, icon: Command },
      { label: 'Marketplace & Listing', to: APP_ROUTES.ORGANIZATION_MARKETPLACE_SETTINGS, icon: Compass, requiredPermission: 'organization:update' },
    ],
  },
  {
    label: 'Teaching',
    items: [
      { label: 'Classrooms', to: '/classrooms', icon: School, requiredPermission: 'classrooms:read' },
      { label: 'Calendar', to: '/calendar', icon: CalendarDays, requiredPermission: 'lessons:read' },
      { label: 'Curriculum', to: '/curriculum', icon: BookOpen, requiredPermission: 'curriculum:read' },
      { label: 'Assessments', to: '/assessments', icon: ClipboardCheck, requiredPermission: 'assessments:read' },
      { label: 'Question Bank', to: '/questions', icon: LibraryBig, requiredPermission: 'questions:read' },
      { label: 'Lesson Reports', to: '/lesson-reports', icon: FileText, requiredPermission: 'reports:read' },
    ],
  },
  { label: 'Learners', items: [{ label: 'Student Progress', to: '/student-progress', icon: BarChart3, requiredPermission: 'progress:read' }] },
  {
    label: 'Communication',
    items: [
      { label: 'Messages', to: '/messages', icon: MessageSquare, requiredPermission: 'conversations:read' },
    ],
  },
]

const organizationManagementGroup: NavigationGroup = {
  label: 'Organization',
  items: [
    { label: 'Parents', to: APP_ROUTES.PARENTS, icon: HeartHandshake },
    { label: 'Team & Members', to: '/organization/members', icon: UsersRound, requiredPermission: 'members:read' },
    { label: 'Roles & Permissions', to: '/organization/roles', icon: ShieldCheck, requiredPermission: 'roles:read' },
    { label: 'Applications', to: '/organization/applications', icon: UserCheck, requiredPermission: 'applications:read' },
    { label: 'Subjects', to: '/organization/subjects', icon: BookOpen, requiredPermission: 'subjects:read' },
    { label: 'Analytics', to: '/organization/analytics', icon: BarChart3, requiredPermission: 'analytics:read' },
  ],
}

const parentGroups: NavigationGroup[] = [
  {
    label: 'Children',
    items: [
      { label: 'My Children', to: '/children', icon: GraduationCap },
      { label: 'Progress & Reports', to: '/children/progress', icon: BarChart3 },
    ],
  },
  {
    label: 'Learning',
    items: [
      { label: 'Calendar', to: '/calendar', icon: CalendarDays },
      { label: 'Find Tuition', to: APP_ROUTES.MARKETPLACE_SUBJECTS, icon: Compass },
    ],
  },
  {
    label: 'Finance',
    items: [
      { label: 'Subscriptions & Billing', to: '/billing', icon: CreditCard },
    ],
  },
  {
    label: 'Communication',
    items: [
      { label: 'Messages', to: '/messages', icon: MessageSquare },
    ],
  },
]

const studentGroups: NavigationGroup[] = [
  { items: [{ label: 'Command Center', to: APP_ROUTES.DASHBOARD, icon: Command }] },
  {
    label: 'Learning',
    items: [
      { label: 'My Learning', to: '/learning', icon: BookOpen },
      { label: 'Calendar', to: '/calendar', icon: CalendarDays },
      { label: 'My Progress', to: '/progress', icon: BarChart3 },
    ],
  },
  {
    label: 'Communication',
    items: [
      { label: 'Messages', to: '/messages', icon: MessageSquare },
    ],
  },
]

const adminGroups: NavigationGroup[] = [
  { items: [{ label: 'Command Center', to: APP_ROUTES.DASHBOARD, icon: Command }] },
  {
    label: 'Administration',
    items: [
      { label: 'Organizations', to: '/admin/organizations', icon: UsersRound },
      { label: 'Approvals', to: '/admin/approvals', icon: ShieldCheck },
      { label: 'Announcements', to: '/admin/announcements', icon: Bell },
      { label: 'Administrators', to: '/admin/administrators', icon: Users },
    ],
  },
  {
    label: 'Platform',
    items: [
      { label: 'Curriculum', to: APP_ROUTES.CURRICULUM, icon: BookOpen },
      { label: 'Platform Subjects', to: APP_ROUTES.SUBJECTS, icon: Layers },
      { label: 'AI Configuration', to: '/admin/ai', icon: WandSparkles },
      { label: 'Operations', to: '/admin/operations', icon: ScrollText },
    ],
  },
]

function groupsForRole(role: WorkspaceRole, permissions: OrganizationPermission[] = []): NavigationGroup[] {
  if (role === 'teacher') {
    return filterByPermissions([...teacherGroups, organizationManagementGroup], permissions)
  }
  if (role === 'parent') return parentGroups
  if (role === 'student') return studentGroups
  return adminGroups
}

function SidebarNavigationItem({ item }: { item: NavigationItem }) {
  const { pathname } = useLocation()
  const orgId = sessionStore((state) => state.currentUser?.activeOrganization?.id)
  const rememberedThreadId = useRememberedCommandCenterThread(orgId)
  const rememberedRoomId = useRememberedMessagesRoom(orgId)

  let targetTo = item.to
  if (item.to === APP_ROUTES.DASHBOARD && rememberedThreadId) {
    targetTo = `${APP_ROUTES.COMMAND_CENTER}/${rememberedThreadId}`
  } else if (item.to === APP_ROUTES.MESSAGES && rememberedRoomId) {
    targetTo = `${APP_ROUTES.MESSAGES}/${rememberedRoomId}`
  }

  const isActive =
    pathname === item.to ||
    (item.to !== '/children' && pathname.startsWith(`${item.to}/`))
  return (
    <SidebarMenuItem>
      <SidebarMenuButton render={<NavLink to={targetTo} />} isActive={isActive} tooltip={item.label}>
        <item.icon />
        <span>{item.label}</span>
      </SidebarMenuButton>
    </SidebarMenuItem>
  )
}

export function SidebarNavigation({ role, permissions }: { role: WorkspaceRole; permissions?: OrganizationPermission[] }) {
  const [mainGroup] = groupsForRole(role, permissions)
  return <NavigationGroup group={mainGroup} />
}

export function SidebarProductNavigation({ role, permissions }: { role: WorkspaceRole; permissions?: OrganizationPermission[] }) {
  return <>{groupsForRole(role, permissions).slice(1).map((group) => <NavigationGroup key={group.label} group={group} />)}</>
}

function filterByPermissions(groups: NavigationGroup[], permissions: OrganizationPermission[]): NavigationGroup[] {
  const effectivePermissions = new Set(permissions)
  return groups
    .map((group) => ({ ...group, items: group.items.filter((item) => !item.requiredPermission || effectivePermissions.has(item.requiredPermission)) }))
    .filter((group) => group.items.length > 0)
}

function NavigationGroup({ group }: { group: NavigationGroup }) {
  return (
    <SidebarGroup>
      {group.label ? <SidebarGroupLabel>{group.label}</SidebarGroupLabel> : null}
      <SidebarGroupContent>
        <SidebarMenu>
          {group.items.map((item) => <SidebarNavigationItem key={item.to} item={item} />)}
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  )
}
