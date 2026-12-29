import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { Heart,Bookmark, ArrowLeft, Loader2, User, UserPlus, UserRoundCheck } from 'lucide-react';
import { PATHS } from '@/routes/routes.config';
import CommentSection from '@/features/comments/components/CommentSection';
import {type Comment } from '@/features/comments/types';
import { useAuth } from '@/app/context/AuthContext';
import { Navbar } from '../components/Navbar';
import usePageTitle from '@/shared/hooks/usePageTitle';
import BlogContent from '../components/BlogContent';

export interface Tag{
  id: number;
  slug: string;
}


export interface UserBlogPermission{
  canFollow: boolean;
  canSave: boolean;
}

export interface BlogPostDetailData {
  id: number;
  user_id: number;
  title: string;
  username: string;
  content: string;
  cover_image: string;
  author_profile_pic: string;
  likes: number;
  isLiked?: boolean;
  isSaved?: boolean;
  isFollowing?: boolean;
  comments: Comment[];
  tags: Tag[];
  excerpt :string;
  readTime: string;
  category: string;
  permissions: UserBlogPermission;
}


export default function PostDetailPage() {
  const { postId } = useParams<{ postId: string }>();
  const [post, setPost] = useState<BlogPostDetailData | null>(null);
  const [permissions, setPermissions] = useState<UserBlogPermission | null>(null);
  const [isPostSaved, setIsPostSaved] = useState(false);
  const [loading, setLoading] = useState<boolean>(true);
  const [isFollowed, setIsFollowed] = useState<boolean | undefined>(false);
  const [error, setError] = useState<string | null>(null);
  const { callAPI, user } = useAuth();
  const navigate = useNavigate();
  
  // 1. Fetch post details and comments from API
  useEffect(() => {
    const fetchPostDetail = async () => {
      try {
        setLoading(true);
        setError(null);
        const response = await callAPI(`/post/getpost/${postId}`,
            {
                
            }
        );
        

      
        if (!response.success) {
          throw new Error(`Failed to load post.`);
        }

        const data: BlogPostDetailData = response.data;
        
        setPermissions(data.permissions);
        setPost(data);
        setIsFollowed(data.isFollowing);
        
      } catch (err) {
        setError(err instanceof Error ? err.message : 'An error occurred while loading post');
      } finally {
        setLoading(false);
      }
    };
    if (postId) {
      fetchPostDetail();
    }
  }, [postId]);
  usePageTitle(post?.title ?? 'Post Detail');
  const handleSave = async() => {
    if (!post) return;
    try{
      const response = await callAPI('/post/updatesavedpost', {
        method: "POST",
        headers: {'Content-Type' : 'application/json'},
        body: JSON.stringify({
          postId: postId,
          isSaved: !post.isSaved
        })
      });
      

      
      if(response.success){
        setPost({...post, isSaved: !post.isSaved}); 
      }else{
        throw new Error('Failed to update save post.');
      }
    }catch(err){
      setError(err instanceof Error ? err.message : "Something went wrong");
    }
    
  }

  // 2. Handle Like Toggle with optimistic UI update
  const handleLike = async () => {
    if (!post) return;
    
    const nextIsLiked = post.isLiked ? false : true;
    const nextLikesCount = nextIsLiked ? post.likes + 1 : post.likes - 1;
    
    // Immediate UI update
    setPost({ ...post, likes: nextLikesCount, isLiked: nextIsLiked });
  
    try {
      const response = await callAPI('/post/updatepostlike', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({  
          isLiked: nextIsLiked,
          postId: post.id
        }),
        
      });
      

      
      if (!response.success) {
        throw new Error('Failed to update like status');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
      setPost({ ...post, likes: post.likes, isLiked: post.isLiked });
    }
  };

  // 3. Handle comment added callback
  const handleAddComment = (newComment: Comment) => {
    if (!post) return;
    setPost({
      ...post,
      comments: [newComment, ...post.comments],
    });
  };

  const handleFollow = async () => {
    try{

      const response = await callAPI('/user/updateauthorfollowing',{
        method: "POST",
        headers: {'Content-Type' : 'application/json'},
        body: JSON.stringify({
          postId: postId,
        })
      });


      
      if (!response.success) {
        throw new Error('Failed to update like status');
      }
      setIsFollowed(!isFollowed);

    }
    catch(err){
      setError(err instanceof Error ? err.message : "Something went wrong");
    }


  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-indigo-600 animate-spin" />
        <span className="ml-2 text-slate-600 font-medium">Loading post details...</span>
      </div>
    );
  }

  if (error || !post) {
    return (
      <div className="min-h-screen bg-slate-50 py-12 px-4">
        <div className="max-w-xl mx-auto bg-white p-8 rounded-xl border border-slate-200 text-center shadow-sm">
          <h2 className="text-xl font-bold text-slate-900 mb-2">Unable to render post</h2>
          <p className="text-slate-600 mb-6">{error || 'Post not found'}</p>
          <Link
            to={PATHS.BLOG}
            className="inline-flex items-center space-x-2 text-indigo-600 font-medium hover:underline"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to all posts</span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 py-10 px-4 sm:px-6 lg:px-8">
      <article className="max-w-3xl mx-auto bg-white rounded-xl shadow-sm border border-slate-200 p-6 sm:p-10">
        {/* Back Link */}
        <Link
          to={PATHS.BLOG}
          className="inline-flex items-center space-x-2 text-sm text-slate-500 hover:text-indigo-600 transition-colors mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to blog posts</span>
        </Link>

        <div className=''>
          <div className='flex flex-row gap-2'>
            <span className='flex items-center text-emerald-600 font-semibold  border border-emerald-200 px-2 rounded-xl bg-emerald-100'>{post.category}</span>
            <span>{'\u25CF'}</span>
            <span className='flex items-center text-gray-500'>{post.readTime}</span>
          </div>
          {/* Post Title */}
          <h1 className="text-3xl capitalize text-left sm:text-4xl font-extrabold text-slate-900 mb-6 leading-tight">
            {post.title}
          </h1>
          <span className='capitalize'>{post.excerpt}</span>
        </div>

        {/* Metadata Header */}
        <div className="flex items-center justify-between pb-2 mb-2 border-slate-100 text-sm">
          <div className="flex items-center flex-row space-x-2">
            <div className='h-10 w-10 rounded-full overflow-hidden'>
              <img
                src={post.author_profile_pic || undefined}
                crossOrigin="use-credentials"
                alt='coverPic'
                className='h-full w-full object-cover'
              />   
            </div>

            <div className='flex flex-col gap-1'>
              <Link to={`/profile/${post.user_id}`}><span className="font-semibold text-left text-md pl-1 text-slate-700 capitalize">{post.username}</span></Link>
              {permissions?.canFollow && 
              <button
                className={`flex items-center space-x-1 px-3 py-1 rounded-full transition-colors ${
                  isFollowed
                    ? 'bg-rose-50 text-rose-600 font-medium'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
                onClick={handleFollow}
              >
                
                  {isFollowed ? (
                    <div className='flex flex-row items-center gap-1 text-xs'>
                      <UserRoundCheck className={`h-3 w-3 inline fill-current}`} />
                      <span>Followed</span>
                    </div>
                  ) : (
                    <div className='flex flex-row items-center gap-1 text-xs'>
                      <UserPlus className={`h-3 w-3 inline}`} />
                      <span>Follow</span>
                    </div>
                  )}
                  
                
              </button>}
            </div>

            
          </div>
          <div className='flex flex-row gap-2'>
            {permissions?.canSave && <button
              onClick={handleSave}
              className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-full transition-colors ${
                post.isSaved
                  ? 'bg-rose-50 text-rose-600 font-medium'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              <Bookmark className={`w-4 h-4 ${post.isSaved ? 'fill-current' : ''}`} />
              <span>Save</span>
            </button>}
            <button
              onClick={handleLike}
              className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-full transition-colors ${
                post.isLiked
                  ? 'bg-rose-50 text-rose-600 font-medium'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              <Heart className={`w-4 h-4 ${post.isLiked ? 'fill-current' : ''}`} />
              <span>{post.likes} Likes</span>
            </button>
          </div>
        </div>
        <Navbar handleLike={handleLike}
                handleSave={handleSave}
                isSaved={post.isSaved}
                isLiked={post.isLiked}
                likes={post.likes}
                title={post.title}
                author={post.username}
          />
        <div className='my-8'>
          <img
            src={post.cover_image || undefined}
            crossOrigin="use-credentials"
            alt='coverPic'
            className='w-full'
          />   
        </div>
        

        {/* Main Body */}
        <BlogContent content={post.content}/>
        
        {/* Tags */}
        <div className='flex flex-row flex-wrap gap-2'>
              {post.tags?.map((tag) => {
                  return (<div className='border border-emerald-400 text-sm bg-emerald-100 hover:bg-emerald-200 text-emerald-700 rounded-xl px-2 py-1'>#{tag.slug}</div>)
              })}
        </div>

        {/* Embedded Comment Section */}
        <CommentSection
          postId={post.id}
          commentsFromDB={post.comments}
          onAddComment={handleAddComment}
        />
      </article>
    </div>
  );
}