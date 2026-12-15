import { Search, Smile } from "lucide-react";
import { useMemo, useState } from "react";
import { cn } from "cn";
import { Input } from "@/shared/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/shared/ui/popover";

interface EmojiEntry {
  char: string;
  keywords: string;
}

interface EmojiCategory {
  id: string;
  label: string;
  icon: string;
  items: EmojiEntry[];
}

const RECENT_EMOJIS_KEY = "eduvia.chat.recentEmojis.v1";

const EMOJI_CATEGORIES: EmojiCategory[] = [
  {
    id: "smileys",
    label: "Smileys",
    icon: "😀",
    items: [
      { char: "😀", keywords: "grinning happy smile" },
      { char: "😃", keywords: "happy joy smile" },
      { char: "😄", keywords: "laugh happy" },
      { char: "😁", keywords: "grin teeth" },
      { char: "😊", keywords: "blush warm smile" },
      { char: "🙂", keywords: "slight smile" },
      { char: "😉", keywords: "wink" },
      { char: "😍", keywords: "love heart eyes" },
      { char: "🥳", keywords: "party celebrate birthday" },
      { char: "🤩", keywords: "star struck wow" },
      { char: "😎", keywords: "cool sunglasses" },
      { char: "🤔", keywords: "thinking hmm question" },
      { char: "🧐", keywords: "inspect monocle examine" },
      { char: "🤨", keywords: "skeptical raised eyebrow" },
      { char: "😐", keywords: "neutral straight" },
      { char: "😅", keywords: "sweat relief nervous" },
      { char: "😂", keywords: "tears laugh funny lol" },
      { char: "🤣", keywords: "rofl funny laugh" },
      { char: "😇", keywords: "angel halo good" },
      { char: "🤗", keywords: "hug warm" },
      { char: "😮", keywords: "surprised wow" },
      { char: "🤯", keywords: "mind blown amazed" },
      { char: "😢", keywords: "sad cry" },
      { char: "🙏", keywords: "please thank you pray" },
    ],
  },
  {
    id: "gestures",
    label: "Gestures",
    icon: "👍",
    items: [
      { char: "👍", keywords: "thumbs up yes agree good" },
      { char: "👎", keywords: "thumbs down no disagree" },
      { char: "👏", keywords: "clap applause bravo" },
      { char: "🙌", keywords: "celebrate hands raised hooray" },
      { char: "🤝", keywords: "handshake deal agree" },
      { char: "👋", keywords: "wave hello hi bye" },
      { char: "✌️", keywords: "peace victory two" },
      { char: "👌", keywords: "ok perfect good" },
      { char: "🤞", keywords: "fingers crossed luck" },
      { char: "☝️", keywords: "point up notice" },
      { char: "👉", keywords: "point right this" },
      { char: "💪", keywords: "strong muscle effort" },
      { char: "✍️", keywords: "write writing notes" },
      { char: "🙋", keywords: "raise hand question ask" },
      { char: "👀", keywords: "eyes look watch check" },
      { char: "🧠", keywords: "brain smart think" },
    ],
  },
  {
    id: "education",
    label: "Study",
    icon: "📚",
    items: [
      { char: "📚", keywords: "books study library" },
      { char: "📖", keywords: "book read open" },
      { char: "📝", keywords: "notes exam write quiz" },
      { char: "✏️", keywords: "pencil write edit" },
      { char: "📐", keywords: "triangle ruler geometry math" },
      { char: "📏", keywords: "ruler measure math" },
      { char: "🧮", keywords: "abacus math calculate" },
      { char: "🔬", keywords: "microscope science lab biology" },
      { char: "🧪", keywords: "test tube chemistry science" },
      { char: "🧬", keywords: "dna biology science" },
      { char: "🔭", keywords: "telescope physics space astronomy" },
      { char: "🎓", keywords: "graduation cap school degree" },
      { char: "💡", keywords: "idea lightbulb smart" },
      { char: "💻", keywords: "laptop code programming computer" },
      { char: "🖥️", keywords: "desktop screen monitor" },
      { char: "📊", keywords: "chart graph stats data" },
      { char: "📈", keywords: "graph upward growth trend" },
      { char: "🗓️", keywords: "calendar schedule date" },
      { char: "⏰", keywords: "alarm clock time timer" },
      { char: "🏆", keywords: "trophy winner award" },
    ],
  },
  {
    id: "symbols",
    label: "Symbols",
    icon: "✨",
    items: [
      { char: "✅", keywords: "check done complete yes correct" },
      { char: "❌", keywords: "cross wrong no error cancel" },
      { char: "⭐", keywords: "star favorite" },
      { char: "🌟", keywords: "glowing star bright" },
      { char: "✨", keywords: "sparkles magic shine" },
      { char: "🔥", keywords: "fire hot awesome streak" },
      { char: "💯", keywords: "100 percent perfect score" },
      { char: "❤️", keywords: "heart love red" },
      { char: "💚", keywords: "green heart" },
      { char: "💙", keywords: "blue heart" },
      { char: "🎉", keywords: "party confetti celebration" },
      { char: "🚀", keywords: "rocket launch fast" },
      { char: "⚡", keywords: "lightning fast spark" },
      { char: "❗", keywords: "exclamation important alert" },
      { char: "❓", keywords: "question mark help" },
      { char: "📌", keywords: "pin important" },
      { char: "🔗", keywords: "link url chain" },
      { char: "💬", keywords: "speech bubble comment chat" },
      { char: "🎯", keywords: "target goal focus bullseye" },
      { char: "🔔", keywords: "bell notification reminder" },
    ],
  },
  {
    id: "nature",
    label: "Fun",
    icon: "🌿",
    items: [
      { char: "🌿", keywords: "leaf plant nature green" },
      { char: "🌱", keywords: "seedling grow fresh" },
      { char: "☀️", keywords: "sun bright morning" },
      { char: "🌙", keywords: "moon night" },
      { char: "🌈", keywords: "rainbow colorful" },
      { char: "☕", keywords: "coffee tea break mug" },
      { char: "🍎", keywords: "apple fruit teacher" },
      { char: "🍕", keywords: "pizza food" },
      { char: "🎵", keywords: "music note audio" },
      { char: "🎧", keywords: "headphones audio listen" },
      { char: "🎬", keywords: "clapper video movie" },
      { char: "📷", keywords: "camera photo image" },
    ],
  },
];

function readRecentEmojis(): string[] {
  try {
    const raw = window.localStorage.getItem(RECENT_EMOJIS_KEY);
    if (!raw) return ["👍", "❤️", "😂", "🎉", "✅", "💡", "🔥", "👏"];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0
      ? parsed.slice(0, 16).map(String)
      : ["👍", "❤️", "😂", "🎉", "✅", "💡", "🔥", "👏"];
  } catch {
    return ["👍", "❤️", "😂", "🎉", "✅", "💡", "🔥", "👏"];
  }
}

function saveRecentEmoji(char: string): string[] {
  const prev = readRecentEmojis().filter((e) => e !== char);
  const next = [char, ...prev].slice(0, 16);
  try {
    window.localStorage.setItem(RECENT_EMOJIS_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
  return next;
}

interface ChatEmojiPickerProps {
  disabled?: boolean;
  onSelectEmoji: (emoji: string) => void;
}

export function ChatEmojiPicker({
  disabled = false,
  onSelectEmoji,
}: ChatEmojiPickerProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState<string>("smileys");
  const [recentEmojis, setRecentEmojis] = useState<string[]>(() =>
    readRecentEmojis(),
  );

  const filteredBySearch = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return null;
    const matches: EmojiEntry[] = [];
    for (const cat of EMOJI_CATEGORIES) {
      for (const item of cat.items) {
        if (item.keywords.includes(q) || cat.label.toLowerCase().includes(q)) {
          matches.push(item);
        }
      }
    }
    return matches;
  }, [search]);

  const currentCategory =
    EMOJI_CATEGORIES.find((c) => c.id === activeTab) ?? EMOJI_CATEGORIES[0];

  const handlePick = (char: string) => {
    setRecentEmojis(saveRecentEmoji(char));
    onSelectEmoji(char);
    setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <button
            type="button"
            disabled={disabled}
            title="Emoji picker"
            aria-label="Insert emoji"
            onMouseDown={(e) => e.preventDefault()}
            className="flex size-7.5 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted/70 hover:text-foreground transition-colors cursor-pointer disabled:opacity-45"
          />
        }
      >
        <Smile className="size-4" />
      </PopoverTrigger>
      <PopoverContent
        align="start"
        side="top"
        sideOffset={8}
        className="w-76 p-2.5 shadow-xl"
      >
        <div className="space-y-2.5">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search emojis..."
              className="h-8 pl-8 text-xs"
            />
          </div>

          {filteredBySearch ? (
            <div className="space-y-1.5">
              <p className="px-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                Search results
              </p>
              {filteredBySearch.length === 0 ? (
                <p className="py-6 text-center text-xs text-muted-foreground">
                  No matching emojis found
                </p>
              ) : (
                <div className="grid max-h-48 grid-cols-8 gap-0.5 overflow-y-auto">
                  {filteredBySearch.map((item) => (
                    <button
                      key={item.char}
                      type="button"
                      onClick={() => handlePick(item.char)}
                      className="flex size-8 items-center justify-center rounded-md text-lg hover:bg-muted transition-colors cursor-pointer"
                    >
                      {item.char}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <>
              {recentEmojis.length > 0 ? (
                <div className="space-y-1">
                  <p className="px-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Frequently used
                  </p>
                  <div className="grid grid-cols-8 gap-0.5">
                    {recentEmojis.slice(0, 8).map((char) => (
                      <button
                        key={`recent-${char}`}
                        type="button"
                        onClick={() => handlePick(char)}
                        className="flex size-8 items-center justify-center rounded-md text-lg hover:bg-muted transition-colors cursor-pointer"
                      >
                        {char}
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}

              <div className="flex items-center gap-1 border-y border-border/60 py-1">
                {EMOJI_CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setActiveTab(cat.id)}
                    title={cat.label}
                    className={cn(
                      "flex flex-1 items-center justify-center gap-1 rounded-md py-1 text-xs transition-colors cursor-pointer",
                      activeTab === cat.id
                        ? "bg-primary/15 text-primary font-medium"
                        : "text-muted-foreground hover:bg-muted/70",
                    )}
                  >
                    <span>{cat.icon}</span>
                  </button>
                ))}
              </div>

              <div className="space-y-1">
                <p className="px-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  {currentCategory.label}
                </p>
                <div className="grid max-h-40 grid-cols-8 gap-0.5 overflow-y-auto">
                  {currentCategory.items.map((item) => (
                    <button
                      key={item.char}
                      type="button"
                      onClick={() => handlePick(item.char)}
                      className="flex size-8 items-center justify-center rounded-md text-lg hover:bg-muted transition-colors cursor-pointer"
                    >
                      {item.char}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
