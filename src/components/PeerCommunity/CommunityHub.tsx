import React, { useState } from "react";
import { CheckCircle2, Clock, Flame, MessageSquare, Send, ThumbsUp, Users } from "lucide-react";

export interface CommunityPost {
  id: string;
  author: string;
  avatar: string;
  role: "Student" | "Tutor" | "Scholar";
  timestamp: string;
  topic: string;
  content: string;
  upvotes: number;
  upvoted: boolean;
  repliesCount: number;
}

export interface StudentAssignment {
  id: string;
  title: string;
  subject: string;
  dueDate: string;
  status: "pending" | "submitted" | "graded";
  score?: string;
  feedback?: string;
}

type CommunityTab = "feed" | "assignments" | "network";

const TOPICS = ["Science", "Mathematics", "Physics", "Chemistry", "Biology"] as const;

const TABS: ReadonlyArray<{ key: CommunityTab; label: string }> = [
  { key: "feed", label: "Study Feed" },
  { key: "assignments", label: "Assignments" },
  { key: "network", label: "Study Buddies" },
];

const INITIAL_POSTS: CommunityPost[] = [
  {
    id: "post_1",
    author: "Kabir Mehta",
    avatar: "KM",
    role: "Student",
    timestamp: "1 hour ago",
    topic: "Class 10 Physics",
    content:
      "Concave mirrors only form a virtual image when the object is between Pole (P) and Focus (F). In every other position, the image is real and inverted.",
    upvotes: 42,
    upvoted: false,
    repliesCount: 6,
  },
  {
    id: "post_2",
    author: "Dr. Arvind Rao",
    avatar: "AR",
    role: "Tutor",
    timestamp: "3 hours ago",
    topic: "Mathematics",
    content:
      "When proving irrationality of √2 or √5, state explicitly that p and q are co-prime integers with q ≠ 0 to avoid losing scheme marks.",
    upvotes: 89,
    upvoted: true,
    repliesCount: 14,
  },
];

const INITIAL_ASSIGNMENTS: StudentAssignment[] = [
  {
    id: "asg_1",
    title: "Light Ray Diagrams & Magnification Calculation",
    subject: "Physics",
    dueDate: "Tomorrow, 5:00 PM",
    status: "submitted",
    score: "19/20",
    feedback: "Crisp arrow markings and correct sign convention usage.",
  },
  {
    id: "asg_2",
    title: "Balancing Chemical Equations Problem Set",
    subject: "Chemistry",
    dueDate: "Oct 2, 2026",
    status: "pending",
  },
  {
    id: "asg_3",
    title: "Trigonometric Proofs — Section 8.4 Review",
    subject: "Mathematics",
    dueDate: "Oct 5, 2026",
    status: "pending",
  },
];

const LEADERBOARD = [
  { name: "Reyansh Niranjan", hours: 28.5, rank: 1, streak: "14 days" },
  { name: "Aanya Sharma", hours: 26.0, rank: 2, streak: "10 days" },
  { name: "Kabir Mehta", hours: 22.4, rank: 3, streak: "8 days" },
] as const;

const STUDY_BUDDIES = [
  { name: "Aanya Sharma", grade: "Class 10", focus: "Optics & Biology", hours: "26h / wk", status: "Online" },
  { name: "Kabir Mehta", grade: "Class 10", focus: "Standard Mathematics", hours: "22.4h / wk", status: "In Library" },
  { name: "Diya Patel", grade: "Class 10", focus: "Chemistry Reactions", hours: "19.8h / wk", status: "Online" },
  { name: "Arjun Verma", grade: "Class 11", focus: "Physics Mechanics", hours: "18.2h / wk", status: "Away" },
] as const;

const CARD_CLASS =
  "rounded-2xl border border-[var(--color-gray-lighter)] bg-[var(--color-white-dark)]";

export const CommunityHub: React.FC = () => {
  const [activeTab, setActiveTab] = useState<CommunityTab>("feed");
  const [posts, setPosts] = useState<CommunityPost[]>(INITIAL_POSTS);
  const [newPostContent, setNewPostContent] = useState("");
  const [newPostTopic, setNewPostTopic] = useState<string>(TOPICS[0]);
  const [assignments, setAssignments] = useState<StudentAssignment[]>(INITIAL_ASSIGNMENTS);

  const handleToggleUpvote = (postId: string) => {
    setPosts((prev) =>
      prev.map((post) =>
        post.id === postId
          ? {
              ...post,
              upvoted: !post.upvoted,
              upvotes: post.upvoted ? post.upvotes - 1 : post.upvotes + 1,
            }
          : post
      )
    );
  };

  const handleCreatePost = () => {
    const content = newPostContent.trim();
    if (!content) return;
    setPosts((prev) => [
      {
        id: `post_${Date.now()}`,
        author: "Reyansh Niranjan",
        avatar: "RN",
        role: "Scholar",
        timestamp: "Just now",
        topic: newPostTopic,
        content,
        upvotes: 1,
        upvoted: true,
        repliesCount: 0,
      },
      ...prev,
    ]);
    setNewPostContent("");
  };

  const handleSubmitAssignment = (id: string) => {
    setAssignments((prev) =>
      prev.map((item) => (item.id === id ? { ...item, status: "submitted" } : item))
    );
  };

  return (
    <section className="mx-auto max-w-6xl space-y-6 p-4 text-[var(--color-text)] sm:p-6 lg:p-8">
      <header className={`${CARD_CLASS} flex flex-col justify-between gap-6 p-6 md:flex-row md:items-center`}>
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 rounded-full border border-[var(--color-gray-lighter)] bg-[var(--color-white-darker)] px-3 py-1 font-mono text-[11px] uppercase tracking-wider text-[var(--color-gray-dark)]">
            <Users className="h-3.5 w-3.5 text-[var(--color-accent)]" />
            <span>Peer Study Network</span>
          </div>
          <h1 className="font-heading text-2xl font-normal tracking-[-0.02em] text-[var(--color-heading)] sm:text-3xl">
            Peer Community
          </h1>
          <p className="max-w-xl text-xs leading-relaxed text-[var(--color-gray-dark)] sm:text-sm">
            Study notes, peer clarifications, assignments, and weekly pacing across Class 1–12.
          </p>
        </div>

        <nav
          aria-label="Community sections"
          className="inline-flex flex-wrap items-center gap-1 self-start rounded-xl border border-[var(--color-gray-lighter)] bg-[var(--color-white-darker)] p-1 md:self-auto"
        >
          {TABS.map((tab) => {
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                aria-pressed={active}
                className={`cursor-pointer rounded-lg px-3.5 py-2 text-xs font-medium transition-colors ${
                  active
                    ? "bg-[var(--color-black)] text-[var(--color-white)]"
                    : "text-[var(--color-gray-dark)] hover:text-[var(--color-black)]"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </nav>
      </header>

      {activeTab === "feed" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-8">
            <div className={`${CARD_CLASS} space-y-3 p-5`}>
              <div className="flex items-center justify-between gap-3">
                <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--color-gray-dark)]">
                  New Study Note
                </span>
                <select
                  aria-label="Select topic"
                  value={newPostTopic}
                  onChange={(event) => setNewPostTopic(event.target.value)}
                  className="rounded-lg border border-[var(--color-gray-lighter)] bg-[var(--color-white)] px-2.5 py-1 text-xs text-[var(--color-black)] focus:outline-none"
                >
                  {TOPICS.map((topic) => (
                    <option key={topic} value={topic}>
                      {topic}
                    </option>
                  ))}
                </select>
              </div>

              <textarea
                rows={3}
                value={newPostContent}
                onChange={(event) => setNewPostContent(event.target.value)}
                placeholder="Share a concise study tip, formula, or question..."
                className="w-full resize-none rounded-xl border border-[var(--color-gray-lighter)] bg-[var(--color-white)] px-3 py-2 text-xs text-[var(--color-black)] placeholder:text-[var(--color-gray-dark)] focus:border-[var(--color-black)] focus:outline-none"
              />

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleCreatePost}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[var(--color-black)] px-4 py-2 text-xs font-medium text-[var(--color-white)] transition-opacity hover:opacity-90"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>Publish</span>
                </button>
              </div>
            </div>

            <div className="space-y-4">
              {posts.map((post) => (
                <article key={post.id} className={`${CARD_CLASS} space-y-3 p-5`}>
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--color-gray-lighter)] bg-[var(--color-white-darker)] font-mono text-xs font-medium text-[var(--color-black)]">
                        {post.avatar}
                      </span>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-heading text-xs font-medium text-[var(--color-heading)]">
                            {post.author}
                          </span>
                          <span className="rounded-full bg-[var(--color-white-darker)] px-2 py-0.5 font-mono text-[10px] text-[var(--color-gray-dark)]">
                            {post.role}
                          </span>
                        </div>
                        <span className="font-mono text-[10px] text-[var(--color-gray-dark)]">
                          {post.timestamp}
                        </span>
                      </div>
                    </div>

                    <span className="rounded-md bg-[var(--color-white-darker)] px-2 py-0.5 font-mono text-[10px] text-[var(--color-black)]">
                      #{post.topic}
                    </span>
                  </div>

                  <p className="text-xs leading-relaxed text-[var(--color-text)]">{post.content}</p>

                  <div className="flex items-center gap-4 border-t border-[var(--color-gray-lighter)] pt-2.5 text-xs text-[var(--color-gray-dark)]">
                    <button
                      type="button"
                      onClick={() => handleToggleUpvote(post.id)}
                      className={`flex cursor-pointer items-center gap-1.5 transition-colors ${
                        post.upvoted
                          ? "font-medium text-[var(--color-accent)]"
                          : "hover:text-[var(--color-black)]"
                      }`}
                    >
                      <ThumbsUp className="h-3.5 w-3.5" />
                      <span>{post.upvotes} Upvotes</span>
                    </button>

                    <span className="flex items-center gap-1.5">
                      <MessageSquare className="h-3.5 w-3.5" />
                      <span>{post.repliesCount} Replies</span>
                    </span>
                  </div>
                </article>
              ))}
            </div>
          </div>

          <aside className="lg:col-span-4">
            <div className={`${CARD_CLASS} space-y-4 p-5`}>
              <div className="border-b border-[var(--color-gray-lighter)] pb-3">
                <span className="flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-[var(--color-gray-dark)]">
                  <Flame className="h-3.5 w-3.5 text-[var(--color-accent)]" />
                  <span>Leaderboard</span>
                </span>
                <h2 className="mt-1 font-heading text-sm font-medium text-[var(--color-heading)]">
                  Weekly Study Hours
                </h2>
              </div>

              <div className="space-y-2.5">
                {LEADERBOARD.map((entry) => (
                  <div
                    key={entry.name}
                    className="flex items-center justify-between rounded-xl border border-[var(--color-gray-lighter)] bg-[var(--color-white)] p-3 text-xs"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[var(--color-white-darker)] font-mono text-[11px] font-medium text-[var(--color-black)]">
                        {entry.rank}
                      </span>
                      <div>
                        <p className="font-medium text-[var(--color-black)]">{entry.name}</p>
                        <span className="font-mono text-[10px] text-[var(--color-gray-dark)]">
                          {entry.streak} streak
                        </span>
                      </div>
                    </div>
                    <span className="font-mono font-medium text-[var(--color-black)]">
                      {entry.hours}h
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </aside>
        </div>
      )}

      {activeTab === "assignments" && (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {assignments.map((item) => (
            <article key={item.id} className={`${CARD_CLASS} flex flex-col justify-between gap-4 p-5`}>
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full bg-[var(--color-white-darker)] px-2 py-0.5 font-mono text-[10px] text-[var(--color-gray-dark)]">
                    {item.subject}
                  </span>
                  <span className="flex items-center gap-1 font-mono text-[10px] text-[var(--color-gray-dark)]">
                    <Clock className="h-3 w-3" />
                    <span>{item.dueDate}</span>
                  </span>
                </div>

                <h2 className="font-heading text-sm font-medium text-[var(--color-heading)]">
                  {item.title}
                </h2>

                {item.feedback && (
                  <p className="rounded-xl border border-[var(--color-gray-lighter)] bg-[var(--color-white)] p-3 text-[11px] text-[var(--color-gray-dark)]">
                    <span className="mr-1 font-mono font-medium text-[var(--color-black)]">
                      Feedback:
                    </span>
                    {item.feedback}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between border-t border-[var(--color-gray-lighter)] pt-3 text-xs">
                <span className="font-mono text-[var(--color-gray-dark)]">
                  {item.score ? `Grade: ${item.score}` : item.status}
                </span>

                {item.status === "pending" ? (
                  <button
                    type="button"
                    onClick={() => handleSubmitAssignment(item.id)}
                    className="cursor-pointer rounded-lg bg-[var(--color-black)] px-3.5 py-1.5 text-xs font-medium text-[var(--color-white)] transition-opacity hover:opacity-90"
                  >
                    Turn In
                  </button>
                ) : (
                  <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[var(--color-black)]">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[var(--color-accent)]" />
                    <span>Submitted</span>
                  </span>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      {activeTab === "network" && (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {STUDY_BUDDIES.map((buddy) => (
            <article key={buddy.name} className={`${CARD_CLASS} space-y-3 p-5`}>
              <div className="flex items-center justify-between">
                <span className="rounded-full bg-[var(--color-white-darker)] px-2 py-0.5 font-mono text-[10px] text-[var(--color-gray-dark)]">
                  {buddy.grade}
                </span>
                <span className="font-mono text-[10px] text-[var(--color-accent)]">
                  {buddy.status}
                </span>
              </div>
              <div>
                <h2 className="font-heading text-sm font-medium text-[var(--color-heading)]">
                  {buddy.name}
                </h2>
                <p className="text-xs text-[var(--color-gray-dark)]">{buddy.focus}</p>
              </div>
              <div className="flex items-center justify-between border-t border-[var(--color-gray-lighter)] pt-2 font-mono text-xs">
                <span className="text-[var(--color-gray-dark)]">Paced</span>
                <span className="font-medium text-[var(--color-black)]">{buddy.hours}</span>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
};
