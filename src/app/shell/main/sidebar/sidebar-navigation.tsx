import {
  BarChart3,
  Bell,
  BookOpen,
  CalendarDays,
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
import type { AppFeatureId, EduviaRole, OrganizationPermission } from '@/shared/domain'
import { useFeatureAccess } from '@/shared/composites/rbac'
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
type NavigationItem = { label: string; to: string; icon: LucideIcon; featureId?: AppFeatureId }
type NavigationGroup = { label?: string; items: NavigationItem[] }

const teacherGroups: NavigationGroup[] = [
  {
    items: [
      { label: 'Command Center', to: APP_ROUTES.DASHBOARD, icon: Command, featureId: 'ai.commandCenter' },
      { label: 'Marketplace & Listing', to: APP_ROUTES.ORGANIZATION_MARKETPLACE_SETTINGS, icon: Compass, featureId: 'org.profileMarketplace' },
    ],
  },
  {
    label: 'Teaching',
    items: [
      { label: 'Classrooms', to: '/classrooms', icon: School, featureId: 'teaching.classrooms' },
      { label: 'Calendar', to: '/calendar', icon: CalendarDays, featureId: 'teaching.lessons' },
      { label: 'Curriculum', to: '/curriculum', icon: BookOpen, featureId: 'teaching.curriculum' },
      { label: 'Question Bank', to: '/questions', icon: LibraryBig, featureId: 'teaching.questions' },
      { label: 'Lesson Reports', to: '/lesson-reports', icon: FileText, featureId: 'teaching.reports' },
    ],
  },
  { label: 'Learners', items: [{ label: 'Student Progress', to: '/student-progress', icon: BarChart3, featureId: 'learners.progress' }] },
  {
    label: 'Communication',
    items: [
      { label: 'Messages', to: '/messages', icon: MessageSquare, featureId: 'communication.messages' },
    ],
  },
]

const organizationManagementGroup: NavigationGroup = {
  label: 'Organization',
  items: [
    { label: 'Parents', to: APP_ROUTES.PARENTS, icon: HeartHandshake, featureId: 'org.parents' },
    { label: 'Students', to: APP_ROUTES.STUDENTS, icon: GraduationCap, featureId: 'learners.progress' },
    { label: 'Team & Members', to: '/organization/members', icon: UsersRound, featureId: 'org.members' },
    { label: 'Roles & Permissions', to: '/organization/roles', icon: ShieldCheck, featureId: 'org.roles' },
    { label: 'Applications', to: '/organization/applications', icon: UserCheck, featureId: 'org.applications' },
    { label: 'Subjects', to: '/organization/subjects', icon: BookOpen, featureId: 'org.subjects' },
    { label: 'Analytics', to: '/organization/analytics', icon: BarChart3, featureId: 'org.analytics' },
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

function useGroupsForRole(role: WorkspaceRole): NavigationGroup[] {
  const access = useFeatureAccess()
  if (role === 'teacher') {
    return [...teacherGroups, organizationManagementGroup]
      .map((group) => ({
        ...group,
        items: group.items.filter(
          (item) => !item.featureId || access.canView(item.featureId),
        ),
      }))
      .filter((group) => group.items.length > 0)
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

export function SidebarNavigation({ role }: { role: WorkspaceRole; permissions?: OrganizationPermission[] }) {
  const groups = useGroupsForRole(role)
  const mainGroup = groups[0]
  if (!mainGroup || mainGroup.label) return null
  return <NavigationGroup group={mainGroup} />
}

export function SidebarProductNavigation({ role }: { role: WorkspaceRole; permissions?: OrganizationPermission[] }) {
  const groups = useGroupsForRole(role)
  const rest = groups[0] && !groups[0].label ? groups.slice(1) : groups
  return <>{rest.map((group) => <NavigationGroup key={group.label ?? group.items[0]?.to} group={group} />)}</>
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
