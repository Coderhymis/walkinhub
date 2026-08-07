import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Navbar from "@/components/Navbar";
import TrialBanner from "@/components/TrialBanner";
import api from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { toast } from "sonner";
import { MessageSquare, Newspaper, Briefcase, Plus, Heart, MessageCircle, Send, X, ExternalLink } from "lucide-react";

const TYPES = [
  { value: "", label: "All", icon: MessageSquare },
  { value: "discussion", label: "Discussion", icon: MessageSquare },
  { value: "news", label: "News", icon: Newspaper },
  { value: "job", label: "Jobs", icon: Briefcase },
];

const TYPE_STYLE = {
  discussion: "bg-sky-500/10 text-sky-500 border-sky-500/30",
  news: "bg-fuchsia-500/10 text-fuchsia-500 border-fuchsia-500/30",
  job: "bg-emerald-500/10 text-emerald-500 border-emerald-500/30",
};

export default function Community() {
  const { user } = useAuth();
  const [posts, setPosts] = useState([]);
  const [type, setType] = useState("");
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/posts", { params: type ? { type } : {} });
      setPosts(data);
    } finally { setLoading(false); }
  };

  useEffect(() => { load(); /* eslint-disable-next-line */ }, [type]);

  const toggleLike = async (post) => {
    try {
      const { data } = await api.post(`/posts/${post.post_id}/like`);
      setPosts((p) => p.map((x) => x.post_id === post.post_id ? { ...x, liked_by_me: data.liked, likes_count: data.likes_count } : x));
    } catch { /* ignore */ }
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />
      <TrialBanner />
      <div className="max-w-3xl mx-auto px-6 py-10">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="font-display text-3xl font-bold tracking-tight">Community</h1>
            <p className="text-sm text-muted-foreground mt-1">Discuss, share news, post jobs — all in one feed.</p>
          </div>
          {user && (
            <button
              data-testid="community-new-post-btn"
              onClick={() => setShowCreate(true)}
              className="bg-emerald-500 hover:bg-emerald-400 text-white font-semibold px-4 py-2 rounded-full text-sm flex items-center gap-2"
            >
              <Plus className="w-4 h-4" aria-hidden="true" /> New post
            </button>
          )}
        </div>

        {/* Filters */}
        <div className="flex items-center gap-1.5 mb-6 overflow-x-auto pb-1">
          {TYPES.map(({ value, label, icon: Icon }) => (
            <button
              key={value || "all"}
              data-testid={`community-filter-${value || "all"}`}
              onClick={() => setType(value)}
              className={`px-3.5 py-1.5 rounded-full text-sm font-medium border transition-colors flex items-center gap-1.5 ${
                type === value
                  ? "border-emerald-500/50 bg-emerald-500/10 text-emerald-500"
                  : "border-border text-muted-foreground hover:text-foreground hover:bg-muted"
              }`}
            >
              <Icon className="w-3.5 h-3.5" aria-hidden="true" />
              {label}
            </button>
          ))}
        </div>

        {loading && <div className="text-sm text-muted-foreground/70">Loading…</div>}
        {!loading && posts.length === 0 && (
          <div className="border border-dashed border-border rounded-xl p-12 text-center">
            <MessageSquare className="w-8 h-8 text-muted-foreground/50 mx-auto mb-3" aria-hidden="true" />
            <div className="text-sm text-muted-foreground">No posts yet — start the conversation.</div>
          </div>
        )}

        <div className="space-y-3">
          {posts.map((p) => (
            <PostCard key={p.post_id} post={p} onLike={() => toggleLike(p)} />
          ))}
        </div>
      </div>

      {showCreate && <CreatePostModal onClose={() => setShowCreate(false)} onCreated={(p) => { setPosts((prev) => [p, ...prev]); toast.success("Posted"); setShowCreate(false); }} />}
    </div>
  );
}

function PostCard({ post, onLike }) {
  return (
    <Link
      to={`/community/${post.post_id}`}
      data-testid={`post-card-${post.post_id}`}
      className="block border border-border rounded-xl p-5 bg-card hover:border-border/60 transition-colors"
    >
      <div className="flex items-center gap-3 mb-3">
        <div className="w-9 h-9 rounded-full bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-500 font-semibold text-sm">
          {(post.author_name || "?")[0]}
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-sm font-medium truncate">{post.author_name}</div>
          <div className="text-[11px] text-muted-foreground/70 uppercase tracking-widest">{post.author_role}</div>
        </div>
        <span className={`text-[10px] uppercase tracking-widest px-2 py-1 rounded border ${TYPE_STYLE[post.type] || ""}`}>
          {post.type}
        </span>
      </div>
      <h3 className="font-display text-lg font-semibold tracking-tight mb-1.5">{post.title}</h3>
      <p className="text-sm text-foreground/80 leading-relaxed line-clamp-3 whitespace-pre-wrap">{post.body}</p>
      {post.link && (
        <div className="mt-2 text-xs text-emerald-500 truncate flex items-center gap-1">
          <ExternalLink className="w-3 h-3" aria-hidden="true" /> {post.link}
        </div>
      )}
      {post.tags?.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {post.tags.map((t, i) => (
            <span key={i} className="text-[10px] text-muted-foreground px-2 py-0.5 rounded-full border border-border">#{t}</span>
          ))}
        </div>
      )}
      <div className="mt-4 flex items-center gap-5 text-xs text-muted-foreground">
        <button
          onClick={(e) => { e.preventDefault(); onLike(); }}
          data-testid={`post-like-${post.post_id}`}
          className={`flex items-center gap-1.5 hover:text-red-500 transition-colors ${post.liked_by_me ? "text-red-500" : ""}`}
        >
          <Heart className="w-3.5 h-3.5" fill={post.liked_by_me ? "currentColor" : "none"} />
          {post.likes_count || 0}
        </button>
        <span className="flex items-center gap-1.5"><MessageCircle className="w-3.5 h-3.5" aria-hidden="true" /> {post.comments_count || 0}</span>
        <span className="ml-auto text-[11px]">{new Date(post.created_at).toLocaleDateString()}</span>
      </div>
    </Link>
  );
}

function CreatePostModal({ onClose, onCreated }) {
  const [type, setType] = useState("discussion");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [tags, setTags] = useState("");
  const [link, setLink] = useState("");
  const [saving, setSaving] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await api.post("/posts", {
        type,
        title,
        body,
        link: link || null,
        tags: tags.split(",").map((s) => s.trim()).filter(Boolean),
      });
      onCreated(data);
    } catch (err) {
      toast.error("Failed to post");
    } finally { setSaving(false); }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center px-4" onClick={onClose}>
      <form
        onSubmit={submit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg bg-card border border-border rounded-t-2xl sm:rounded-2xl p-6 space-y-3 max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-bold tracking-tight">Create post</h2>
          <button type="button" onClick={onClose} className="p-1.5 rounded-md hover:bg-muted" aria-label="Close">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {["discussion", "news", "job"].map((t) => (
            <button
              key={t}
              type="button"
              data-testid={`create-type-${t}`}
              onClick={() => setType(t)}
              className={`text-xs font-medium py-2 rounded-md capitalize transition-colors ${
                type === t ? "bg-emerald-500 text-white" : "bg-muted text-foreground/80 hover:bg-muted/70"
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        <input
          data-testid="create-title-input"
          required
          minLength={3}
          placeholder="Title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="w-full bg-background border border-border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
        />
        <textarea
          data-testid="create-body-input"
          required
          placeholder={type === "job" ? "Describe the role, requirements, how to apply…" : "Share your thoughts…"}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          rows={6}
          className="w-full bg-background border border-border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/40 resize-none"
        />
        {(type === "news" || type === "job") && (
          <input
            data-testid="create-link-input"
            placeholder="Link (optional)"
            value={link}
            onChange={(e) => setLink(e.target.value)}
            className="w-full bg-background border border-border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
          />
        )}
        <input
          data-testid="create-tags-input"
          placeholder="Tags (comma-separated)"
          value={tags}
          onChange={(e) => setTags(e.target.value)}
          className="w-full bg-background border border-border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
        />
        <button
          data-testid="create-post-submit"
          type="submit"
          disabled={saving}
          className="w-full bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-white font-semibold px-4 py-2.5 rounded-md text-sm flex items-center justify-center gap-2"
        >
          <Send className="w-4 h-4" aria-hidden="true" /> {saving ? "Posting…" : "Post"}
        </button>
      </form>
    </div>
  );
}
