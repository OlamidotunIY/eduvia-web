import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { MessageSquare, Search, User, Users } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/shared/ui/avatar";
import { sessionStore } from "@/shared/store";
import { messagesApi } from "../../infrastructure/rest/messages.api";

export interface ContactItem {
  id: string;
  name: string;
  role: string;
  group?: string;
  type: "direct" | "group";
  conversationType?: string;
  avatar?: string;
  userId?: string;
  classroomId?: string;
}

interface NewChatDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onStartChat: (contact: ContactItem) => void;
}

export function NewChatDialog({
  open,
  onOpenChange,
  onStartChat,
}: NewChatDialogProps) {
  const currentUser = sessionStore((state) => state.currentUser);
  const organizationId = currentUser?.activeOrganization?.id;

  const { data: contactsData = [], isLoading } = useQuery({
    queryKey: ["conversations", "contacts", organizationId],
    queryFn: () => messagesApi.listContacts(organizationId),
    enabled: Boolean(open && organizationId),
  });

  const [search, setSearch] = useState("");
  const [selectedType, setSelectedType] = useState<"all" | "direct" | "group">(
    "all",
  );

  const contacts = useMemo<ContactItem[]>(
    () =>
      contactsData.map((c) => ({
        id: c.id,
        userId: c.userId,
        classroomId: c.classroomId,
        name: c.name,
        role: c.role,
        group: c.group,
        type: c.type,
        conversationType: c.conversationType,
        avatar: c.avatar,
      })),
    [contactsData],
  );

  const groupedFiltered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = contacts.filter((c) => {
      if (selectedType !== "all" && c.type !== selectedType) return false;
      if (
        q &&
        !c.name.toLowerCase().includes(q) &&
        !c.role.toLowerCase().includes(q) &&
        !(c.group ?? "").toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
    const map = new Map<string, ContactItem[]>();
    for (const item of list) {
      const key = item.group || (item.type === "group" ? "Groups" : "Contacts");
      const existing = map.get(key);
      if (existing) existing.push(item);
      else map.set(key, [item]);
    }
    return Array.from(map.entries());
  }, [contacts, selectedType, search]);

  const handleSelectContact = (contact: ContactItem) => {
    onStartChat(contact);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md p-0 overflow-hidden rounded-2xl border-border/60 bg-card">
        <DialogHeader className="p-4 pb-3 border-b border-border/50">
          <DialogTitle className="font-heading text-base font-bold text-foreground">
            New Message
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Start a direct or classroom group conversation based on your role.
          </DialogDescription>
        </DialogHeader>

        <div className="p-4 space-y-3">
          <div className="flex items-center gap-1.5 p-1 rounded-xl bg-muted/30 border border-border/40 text-xs font-medium">
            <button
              type="button"
              onClick={() => setSelectedType("all")}
              className={`flex-1 py-1.5 px-3 rounded-lg transition-colors text-center ${
                selectedType === "all"
                  ? "bg-background text-foreground font-semibold shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              All
            </button>
            <button
              type="button"
              onClick={() => setSelectedType("direct")}
              className={`flex-1 py-1.5 px-3 rounded-lg transition-colors text-center ${
                selectedType === "direct"
                  ? "bg-background text-foreground font-semibold shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Direct
            </button>
            <button
              type="button"
              onClick={() => setSelectedType("group")}
              className={`flex-1 py-1.5 px-3 rounded-lg transition-colors text-center ${
                selectedType === "group"
                  ? "bg-background text-foreground font-semibold shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Groups
            </button>
          </div>

          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search contacts..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full h-9 pl-9 pr-3 rounded-xl bg-muted/40 border border-border/50 text-xs text-foreground placeholder:text-muted-foreground/70 focus:outline-none focus:ring-1 focus:ring-primary/40 focus:border-primary/50"
            />
          </div>
        </div>

        <div className="px-2 pb-3 max-h-72 overflow-y-auto space-y-1">
          {isLoading ? (
            <div className="py-8 text-center text-xs text-muted-foreground">
              Loading contacts...
            </div>
          ) : groupedFiltered.length === 0 ? (
            <div className="py-8 text-center text-xs text-muted-foreground">
              {contacts.length === 0
                ? "No available contacts found in this organization."
                : "No matching contacts found."}
            </div>
          ) : (
            groupedFiltered.map(([groupName, groupContacts]) => (
              <div key={groupName} className="space-y-1 pb-2">
                <div className="px-2.5 pt-2 pb-0.5 text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                  {groupName}
                </div>
                {groupContacts.map((contact) => (
                  <button
                    key={contact.id}
                    type="button"
                    onClick={() => handleSelectContact(contact)}
                    className="w-full flex items-center gap-3 p-2.5 rounded-xl hover:bg-muted/40 transition-colors text-left group cursor-pointer"
                  >
                    <Avatar className="size-9 rounded-xl border border-border/40">
                      {contact.avatar && (
                        <AvatarImage src={contact.avatar} alt={contact.name} />
                      )}
                      <AvatarFallback className="rounded-xl bg-primary/10 text-primary text-xs font-semibold">
                        {contact.type === "group" ? (
                          <Users className="size-4" />
                        ) : contact.name.length >= 2 ? (
                          contact.name.slice(0, 2).toUpperCase()
                        ) : (
                          <User className="size-4" />
                        )}
                      </AvatarFallback>
                    </Avatar>

                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-semibold text-foreground group-hover:text-primary transition-colors truncate">
                        {contact.name}
                      </div>
                      <div className="text-[11px] text-muted-foreground truncate">
                        {contact.role}
                      </div>
                    </div>

                    <MessageSquare className="size-4 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                  </button>
                ))}
              </div>
            ))
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
