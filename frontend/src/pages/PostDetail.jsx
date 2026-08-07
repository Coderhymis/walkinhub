import React, { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import Navbar from "@/components/Navbar";
import TrialBanner from "@/components/TrialBanner";
import api from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { toast } from "sonner";
import { Heart, MessageCircle, Trash2, Send, ArrowLeft, ExternalLink } from "lucide-react";

const TYPE_STYLE = {
  discussion: "bg-sky-500/10 text-sky-500 border-sky-500/30",
  news: "bg-fuchsia-500/10 text-fuchsia-500 border-fuchsia-500/30",
  job: "bg-emerald-500/10 text-emerald-500 border-emerald-500/30",
};

export default function PostDetail() {
  const { postId } = useParams();
  const { user, access } = useAuth();
  const navigate = useNavigate();
  const [post, setPost] = useState(null);
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState("");
  const [sending, setSending] = useState(false);

  const load = async () => {
    try {
      const [{ data: p }, { data: c }] = await Promise.all([
        api.get(`/posts/${postId}`),
        api.get(`/posts/${postId}/comments`),
      ]);
      setPost(p);
      setComments(c);
    } catch {
      toast.error("Post not found");
      navigate("/community");
    }
  };

  useEffect(() => { load(); /* eslint-disable-next-line */ }, [postId]);

  const toggleLike = async () => {
    try {
      const { data } = await api.post(`/posts/${postId}/like`);
      setPost({ ...post, liked_by_me: data.liked, likes_count: data.likes_count });
    } catch { /* ignore */ }
  };

  const addComment = async (e) => {
    e.preventDefault();
    if (!newComment.trim()) return;
    setSending(true);
    try {
      const { data } = await api.post(`/posts/${postId}/comments`, { body: newComment });
      setComments((c) => [...c, data]);
      setNewComment("");
      setPost({ ...post, comments_count: (post.comments_count || 0) + 1 });
    } catch { toast.error("Failed"); }
    finally { setSending(false); }
  };

  const remove = async () => {
    if (!window.confirm("Delete this post?")) return;
    await api.delete(`/posts/${postId}`);
    toast.success("Deleted");
    navigate("/community");
  };

  if (!post) return (
    <div className="min-h-screen bg-background"><Navbar /><div className="max-w-3xl mx-auto px-6 py-16 text-sm text-muted-foreground">Loading…</div></div>
  );

  const canDelete = user && (user.user_id === post.author_id || access?.is_admin);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />
      <TrialBanner />
      <div className="max-w-3xl mx-auto px-6 py-8">
        <button onClick={() => navigate("/community")} className="text-sm text-muted-foreground hover:text-foreground flex items-center gap-1.5 mb-4">
          <ArrowLeft className="w-4 h-4" /> Back to feed
        </button>

        <article className="border border-border rounded-xl p-6 bg-card">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-11 h-11 rounded-full bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-500 font-semibold">
              {(post.author_name || "?")[0]}
            </div>
            <div className="flex-1">
              <Link to={post.author_role === "scout" ? `/scout/${post.author_id}` : "#"} className="text-sm font-medium hover:underline">{post.author_name}</Link>
              <div className="text-[11px] text-muted-foreground/70 uppercase tracking-widest">{post.author_role} · {new Date(post.created_at).toLocaleString()}</div>
            </div>
            <span className={`text-[10px] uppercase tracking-widest px-2 py-1 rounded border ${TYPE_STYLE[post.type] || ""}`}>{post.type}</span>
          </div>

          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight mb-4">{post.title}</h1>
          <p className="text-foreground/90 whitespace-pre-wrap leading-relaxed">{post.body}</p>
          {post.link && (
            <a href={post.link} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex items-center gap-1.5 text-sm text-emerald-500 hover:underline">
              <ExternalLink className="w-3.5 h-3.5" /> {post.link}
            </a>
          )}
          {post.tags?.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-1.5">
              {post.tags.map((t, i) => (
                <span key={i} className="text-[11px] text-muted-foreground px-2 py-0.5 rounded-full border border-border">#{t}</span>
              ))}
            </div>
          )}

          <div className="mt-6 flex items-center gap-5 text-sm border-t border-border pt-4">
            <button
              onClick={toggleLike}
              data-testid="post-detail-like"
              className={`flex items-center gap-1.5 transition-colors ${post.liked_by_me ? "text-red-500" : "text-muted-foreground hover:text-red-500"}`}
            >
              <Heart className="w-4 h-4" fill={post.liked_by_me ? "currentColor" : "none"} />
              {post.likes_count || 0} likes
            </button>
            <span className="flex items-center gap-1.5 text-muted-foreground"><MessageCircle className="w-4 h-4" aria-hidden="true" /> {post.comments_count || 0} comments</span>
            {canDelete && (
              <button onClick={remove} data-testid="post-detail-delete" className="ml-auto text-muted-foreground hover:text-red-500 p-1.5 rounded-md hover:bg-red-500/10" aria-label="Delete">
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
        </article>

        {/* Comments */}
        <section className="mt-6">
          <h2 className="font-display text-lg font-semibold mb-3">Comments</h2>
          {user && (
            <form onSubmit={addComment} className="flex gap-2 mb-4">
              <input
                data-testid="comment-input"
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                placeholder="Write a comment…"
                className="flex-1 bg-card border border-border rounded-md px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
              />
              <button
                data-testid="comment-submit"
                disabled={sending || !newComment.trim()}
                className="bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-white font-semibold px-4 rounded-md text-sm flex items-center gap-1.5"
              >
                <Send className="w-3.5 h-3.5" /> Post
              </button>
            </form>
          )}
          <div className="space-y-3">
            {comments.length === 0 && <div className="text-sm text-muted-foreground/70 text-center py-6">Be the first to comment.</div>}
            {comments.map((c) => (
              <div key={c.comment_id} data-testid={`comment-${c.comment_id}`} className="border border-border rounded-md p-3 bg-card">
                <div className="flex items-center gap-2 mb-1.5">
                  <div className="w-6 h-6 rounded-full bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-500 text-[11px] font-semibold">
                    {(c.author_name || "?")[0]}
                  </div>
                  <span className="text-xs font-medium">{c.author_name}</span>
                  <span className="text-[10px] text-muted-foreground/70 uppercase tracking-widest">{c.author_role}</span>
                  <span className="ml-auto text-[11px] text-muted-foreground/70">{new Date(c.created_at).toLocaleString()}</span>
                </div>
                <p className="text-sm text-foreground/90 whitespace-pre-wrap">{c.body}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
