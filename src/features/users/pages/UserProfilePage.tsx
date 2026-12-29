import React, { useState, useRef, useEffect, useMemo } from 'react';
import { useNavigate, Link, useParams } from 'react-router-dom';
import { Archive, EllipsisVertical, ArchiveArrowUp, ArchiveArrowDown, Heart, Pencil, Trash2, FileDown, ArrowUpIcon, BookmarkOff, FileUp } from 'lucide-react';
import { PATHS } from '@/routes/routes.config';
import { type ApiError } from '@/shared/types';
import { API_BASE_URL } from '@/config/api';
import { useAuth } from '@/app/context/AuthContext';
import { type Post } from '@/features/posts';
import usePageTitle from '@/shared/hooks/usePageTitle';
import ConfirmationModal, { type ModalTask } from '../components/ConfirmationModal';
// ==========================================
// TYPES & INTERFACES
// ==========================================


interface FollowedAuthor {
  id: string;
  name: string;
  handle: string;
  avatarUrl: string;
}

interface UserProfileState {
  about: string;
  username: string;
  email: string;
  profile_pic: string;
  profile_pic_file: File | undefined;
}

interface UserProfilePermission{
  isSamePersonRequesting: boolean,
  canEditBlogs: boolean,
    canEditProfile: boolean,
    canFollow: boolean,
    canViewFollowedAuthors: boolean,
    canViewPersonalBlogs: boolean,
    canViewSavedPosts: boolean,
    isAuthor: boolean
}

// ==========================================
// COMPONENT
// ==========================================
export default function UserProfilePage() {
  const { callAPI, user } = useAuth();
  const [profile, setProfile] = useState<UserProfileState>({
    about: "",
    username: "",
    email: "",
    profile_pic: "",
    profile_pic_file: undefined
  });
  const [permissions, setPermissions] = useState<UserProfilePermission>({
    isSamePersonRequesting: false,
    canEditBlogs: false,
    canEditProfile: false,
    canFollow: false,
    canViewFollowedAuthors: false,
    canViewPersonalBlogs: false,
    canViewSavedPosts: false,
    isAuthor: false
  })
  const [savedBlogs, setSavedBlogs] = useState<Post[]>([]);
  const [authorBlogs, setAuthorBlogs] = useState<Post[]>([]);
  const [authorArchives, setAuthorArchives] = useState<Post[]>([]);
  const [authorDrafts, setAuthorDrafts] = useState<Post[]>([]);
  const [followedAuthors, setFollowedAuthors] = useState<FollowedAuthor[]>();
  const [isEditingProfile, setIsEditingProfile] = useState<boolean>(false);
  const [editForm, setEditForm] = useState<UserProfileState>({
    username: "",
    email: "",
    about: "",
    profile_pic: "",
    profile_pic_file: undefined
  });
  const [isOpen, setIsOpen] = useState(false);
  const [openMenuWithId, setOpenMenuWithId] = useState<number | null>(null);
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [confirmModalTask, setConfirmModalTask] = useState<ModalTask>('archive');
  const [postForConfirmation, setIsPostForConfirmation] = useState<Post | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [isLoading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'savedBlogs' | 'followedAuthors' | 'authorBlogs' | 'authorDrafts' | 'authorArchives'>('authorBlogs');
  const navigate = useNavigate();
  const { idForRequestedProfile } = useParams<{ idForRequestedProfile: string }>();
  
  const onClickMenuEdit = (postId : number) => {
    navigate(PATHS.DRAFT_DETAIL(postId));
  }
  
  const onClickMenuDelete = (post : Post) => {
    setIsConfirmModalOpen(true);
    setIsPostForConfirmation(post);
    setConfirmModalTask('delete');
  }

  const onClickMenuArchive = (post : Post) => {
    setIsConfirmModalOpen(true);
    setIsPostForConfirmation(post);
    setConfirmModalTask('archive');
  }

  const onClickMenuUnarchive = (post : Post) => {
    
    setIsConfirmModalOpen(true);
    setIsPostForConfirmation(post);
    setConfirmModalTask('unarchive');
  }

  const onClickMenuUnpublish = (post : Post) => {
    setIsConfirmModalOpen(true);
    setIsPostForConfirmation(post);
    setConfirmModalTask('unpublish');
  }

  const onClickMenuPublish = (post : Post) => {
    setIsConfirmModalOpen(true);
    setIsPostForConfirmation(post);
    setConfirmModalTask('publish');
  }

  const onClickMenuUnsave = (post : Post) => {
    setIsConfirmModalOpen(true);
    setIsPostForConfirmation(post);
    setConfirmModalTask('unsave');
  }

  const ACTIVE_TAB_RESPONSE = {
    savedBlogs: () => (
      <div className="space-y-4">
              {savedBlogs.length > 0 ? (
                savedBlogs.map((blog) => (
                  <div key={blog.id} onClick={() => navigate(`/post/${blog.id}`)} className="h-32 w-full relative bg-white py-2 px-4 rounded-lg border border-gray-200 shadow-sm flex items-stretch gap-4 transition-all hover:border-gray-300">
                    <div className="h-full flex flex-row gap-3 min-w-0">
                      <div className='w-40 aspect-video overflow-hidden bg-black flex justify-center items-center'>
                        <img
                          src={blog.cover_image || undefined}
                          crossOrigin="use-credentials"
                          alt='coverPic'
                          className='w-full h-full object-cover'
                        />   
                      </div>
                      <div className='flex flex-col gap-1'>
                        <span className='inline-flex w-fit items-center justify-center text-[11px] border leading-none border-emerald-300 rounded-xl bg-emerald-200 px-3 py-0.5 font-medium text-indigo-800 '>{blog.category}</span>
                        <h2 className="text-base font-bold text-left text-gray-900 truncate hover:text-blue-600 cursor-pointer capitalize">
                          {blog.title}
                        </h2>
                        <span className='text-xs italic text-gray-900'>{blog.excerpt}</span>
                        <div className='mt-auto flex flex-row items-center text-gray-500'>
                          <span className='text-xs  font-medium'>Published {blog.last_updated_at}</span>
                          <span className='mx-1 inline-flex items-center leading-none'>{'\u2022'}</span>
                          <span className='inline-flex flex-row items-center text-xs font-medium'><Heart className='w-[14px] h-[14px] px-[1px]'/> {blog.likes} {blog.likes > 1 ? 'Likes' : 'Like'}</span>
                          
                        </div>
                      </div>
                    </div>
                    
                    <button
                        type="button"                      
                        className="absolute right-1 hover:bg-gray-100 m-0 text-xs font-medium rounded-md transition-colors"
                        onClick={(e) => {
                          e.stopPropagation(); // Prevents triggering a parent card click/Link
                          setIsOpen((prev) => !prev);
                          setOpenMenuWithId(blog.id);
                        }}
                        aria-label="Blog options"
                        aria-expanded={isOpen}
                      >
                      <EllipsisVertical className=''/>
                    </button>
                    {isOpen && openMenuWithId === blog.id && (
                      <div ref={menuRef} className="absolute left-full top-5 md:right-auto md:left-full sm:right-auto sm:top-5 -translate-x-[10px] mt-1 w-36 bg-white border border-gray-200 rounded-lg shadow-lg py-1 z-20">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setIsOpen(false);
                            onClickMenuUnsave(blog);
                          }}
                          className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-gray-700 hover:bg-gray-100 transition-colors"
                        >
                          <BookmarkOff className="w-3.5 h-3.5" />
                          Unsave
                        </button>

                      </div>
                    )}
                    <Link to={PATHS.DRAFT_DETAIL(blog.id)} onClick={(e) => e.stopPropagation()}>
                    </Link>
                  </div>
                ))
              ) : (
                <div className="text-center py-12 bg-white rounded-lg border border-gray-200 text-gray-400">
                  <p className="text-sm">You don\'t have any blog posts yet.</p>
                </div>
              )}
            </div>
    ),
    followedAuthors: () => (
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {(followedAuthors ?? []).length > 0 ? (
                followedAuthors?.map((author) => (
                  <div key={author.id} className="bg-white p-5 rounded-lg border border-gray-200 shadow-sm flex flex-col items-center text-center transition-all hover:border-gray-300">
                    <img 
                      src={author.avatarUrl || undefined} 
                      crossOrigin="use-credentials"
                      alt={author.name} 
                      className="w-16 h-16 rounded-full object-cover border border-gray-100 mb-3 shadow-xs"
                    />
                    <h3 className="text-sm font-bold text-gray-900">{author.name}</h3>
                    <p className="text-xs text-gray-400 mb-4">{author.handle}</p>
                    <button
                      type="button"
                      onClick={() => handleUnfollowAuthor(author.id)}
                      className="w-full text-xs font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 px-3 py-2 rounded-md transition-colors"
                    >
                      Unfollow
                    </button>
                  </div>
                ))
              ) : (
                <div className="col-span-full text-center py-12 bg-white rounded-lg border border-gray-200 text-gray-400">
                  <p className="text-sm">You aren\'t following any authors yet.</p>
                </div>
              )}
            </div>
    ),
    authorBlogs:  () => (
      <div className="space-y-4">
              {authorBlogs.length > 0 ? (
                authorBlogs.map((blog) => (
                  <div key={blog.id} onClick={() => navigate(`/post/${blog.id}`)} className="h-32 w-full relative bg-white py-2 px-4 rounded-lg border border-gray-200 shadow-sm flex items-stretch gap-4 transition-all hover:border-gray-300">
                    <div className="h-full flex flex-row gap-3 min-w-0">
                      <div className='w-40 aspect-video overflow-hidden bg-black flex justify-center items-center'>
                        <img
                          src={blog.cover_image || undefined}
                          crossOrigin="use-credentials"
                          alt='coverPic'
                          className='w-full h-full object-cover'
                        />   
                      </div>
                      <div className='flex flex-col gap-1'>
                        <span className='inline-flex w-fit items-center justify-center text-[11px] border leading-none border-emerald-300 rounded-xl bg-emerald-200 px-3 py-0.5 font-medium text-indigo-800 '>{blog.category}</span>
                        <h2 className="text-base font-bold text-left text-gray-900 truncate hover:text-blue-600 cursor-pointer capitalize">
                          {blog.title}
                        </h2>
                        <span className='text-xs italic text-gray-900'>{blog.excerpt}</span>
                        <div className='mt-auto flex flex-row items-center text-gray-500'>
                          <span className='text-xs  font-medium'>Published {blog.last_updated_at}</span>
                          <span className='mx-1 inline-flex items-center leading-none'>{'\u2022'}</span>
                          <span className='inline-flex flex-row items-center text-xs font-medium'><Heart className='w-[14px] h-[14px] px-[1px]'/> {blog.likes} {blog.likes > 1 ? 'Likes' : 'Like'}</span>
                          
                        </div>
                      </div>
                    </div>
                    
                    <button
                        type="button"                      
                        className="absolute right-1 hover:bg-gray-100 m-0 text-xs font-medium rounded-md transition-colors"
                        onClick={(e) => {
                          e.stopPropagation(); // Prevents triggering a parent card click/Link
                          setIsOpen((prev) => !prev);
                          setOpenMenuWithId(blog.id);
                        }}
                        aria-label="Blog options"
                        aria-expanded={isOpen}
                      >
                      <EllipsisVertical className=''/>
                    </button>
                    {isOpen && openMenuWithId === blog.id && (
                      <div ref={menuRef} className="absolute left-full top-5 md:right-auto md:left-full sm:right-auto sm:top-5 -translate-x-[10px] mt-1 w-36 bg-white border border-gray-200 rounded-lg shadow-lg py-1 z-20">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setIsOpen(false);
                            onClickMenuEdit(blog.id);
                          }}
                          className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-gray-700 hover:bg-gray-100 transition-colors"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setIsOpen(false);
                            onClickMenuUnpublish(blog);
                          }}
                          className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-gray-700 hover:bg-gray-100 transition-colors"
                        >
                          <FileDown className="w-3.5 h-3.5" />
                          Unpublish
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setIsOpen(false);
                            onClickMenuArchive(blog);
                          }}
                          className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-gray-700 hover:bg-gray-100 transition-colors"
                        >
                          <ArchiveArrowDown className="w-3.5 h-3.5" />
                          Archive
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setIsOpen(false);
                            onClickMenuArchive(blog);
                          }}
                          className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-50 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Delete
                        </button>
                      </div>
                    )}
                    <Link to={PATHS.DRAFT_DETAIL(blog.id)} onClick={(e) => e.stopPropagation()}>
                    </Link>
                  </div>
                ))
              ) : (
                <div className="text-center py-12 bg-white rounded-lg border border-gray-200 text-gray-400">
                  <p className="text-sm">You don\'t have any blog posts yet.</p>
                </div>
              )}
            </div>
    ),
    authorDrafts:  () => (
      <div className="space-y-4">
              {authorDrafts.length > 0 ? (
                authorDrafts.map((blog) => (
                  <div key={blog.id} onClick={() => navigate(`/post/${blog.id}`)} className="h-32 w-full relative bg-white py-2 px-4 rounded-lg border border-gray-200 shadow-sm flex items-stretch gap-4 transition-all hover:border-gray-300">
                    <div className="h-full flex flex-row gap-3 min-w-0">
                      <div className='w-40 aspect-video overflow-hidden bg-black flex justify-center items-center'>
                        <img
                          src={blog.cover_image || undefined}
                          crossOrigin="use-credentials"
                          alt='coverPic'
                          className='w-full h-full object-cover'
                        />   
                      </div>
                      <div className='flex flex-col gap-1'>
                        <span className='inline-flex w-fit items-center justify-center text-[11px] border leading-none border-emerald-300 rounded-xl bg-emerald-200 px-3 py-0.5 font-medium text-indigo-800 '>{blog.category}</span>
                        <h2 className="text-base font-bold text-left text-gray-900 truncate hover:text-blue-600 cursor-pointer capitalize">
                          {blog.title}
                        </h2>
                        <span className='text-xs italic text-gray-900'>{blog.excerpt}</span>
                        <div className='mt-auto flex flex-row items-center text-gray-500'>
                          <span className='text-xs  font-medium'>Last Updated {blog.last_updated_at}</span>
                          <span className='mx-1 inline-flex items-center leading-none'>{'\u2022'}</span>
                          <span className='inline-flex flex-row items-center text-xs font-medium'><Heart className='w-[14px] h-[14px] px-[1px]'/> {blog.likes} {blog.likes > 1 ? 'Likes' : 'Like'}</span>
                          
                        </div>
                      </div>
                    </div>
                    
                    <button
                        type="button"                      
                        className="absolute right-1 hover:bg-gray-100 m-0 text-xs font-medium rounded-md transition-colors"
                        onClick={(e) => {
                          e.stopPropagation(); // Prevents triggering a parent card click/Link
                          setIsOpen((prev) => !prev);
                          setOpenMenuWithId(blog.id);
                        }}
                        aria-label="Blog options"
                        aria-expanded={isOpen}
                      >
                      <EllipsisVertical className=''/>
                    </button>
                    {isOpen && openMenuWithId === blog.id && (
                      <div ref={menuRef} className="absolute left-full top-5 md:right-auto md:left-full sm:right-auto sm:top-5 -translate-x-[10px] mt-1 w-36 bg-white border border-gray-200 rounded-lg shadow-lg py-1 z-20">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setIsOpen(false);
                            onClickMenuEdit(blog.id);
                          }}
                          className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-gray-700 hover:bg-gray-100 transition-colors"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setIsOpen(false);
                            onClickMenuPublish(blog);
                          }}
                          className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-gray-700 hover:bg-gray-100 transition-colors"
                        >
                          <FileUp className="w-3.5 h-3.5" />
                          Publish
                        </button>
                        
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setIsOpen(false);
                            onClickMenuDelete(blog);
                          }}
                          className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-50 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Delete
                        </button>
                      </div>
                    )}
                    <Link to={PATHS.DRAFT_DETAIL(blog.id)} onClick={(e) => e.stopPropagation()}>
                    </Link>
                  </div>
                ))
              ) : (
                <div className="text-center py-12 bg-white rounded-lg border border-gray-200 text-gray-400">
                  <p className="text-sm">You don\'t have any blog posts yet.</p>
                </div>
              )}
            </div>
    ),
    authorArchives: () => (
      <div className="space-y-4">
              {authorArchives.length > 0 ? (
                authorArchives.map((blog) => (
                  <div key={blog.id} onClick={() => navigate(`/post/${blog.id}`)} className="h-32 w-full relative bg-white py-2 px-4 rounded-lg border border-gray-200 shadow-sm flex items-stretch gap-4 transition-all hover:border-gray-300">
                    <div className="h-full flex flex-row gap-3 min-w-0">
                      <div className='w-40 aspect-video overflow-hidden bg-black flex justify-center items-center'>
                        <img
                          src={blog.cover_image || undefined}
                          crossOrigin="use-credentials"
                          alt='coverPic'
                          className='w-full h-full object-cover'
                        />   
                      </div>
                      <div className='flex flex-col gap-1'>
                        <span className='inline-flex w-fit items-center justify-center text-[11px] border leading-none border-emerald-300 rounded-xl bg-emerald-200 px-3 py-0.5 font-medium text-indigo-800 '>{blog.category}</span>
                        <h2 className="text-base font-bold text-left text-gray-900 truncate hover:text-blue-600 cursor-pointer capitalize">
                          {blog.title}
                        </h2>
                        <span className='text-xs italic text-gray-900'>{blog.excerpt}</span>
                        <div className='mt-auto flex flex-row items-center text-gray-500'>
                          <span className='text-xs  font-medium'>Archived {blog.last_updated_at}</span>
                          <span className='mx-1 inline-flex items-center leading-none'>{'\u2022'}</span>
                          <span className='inline-flex flex-row items-center text-xs font-medium'><Heart className='w-[14px] h-[14px] px-[1px]'/> {blog.likes} {blog.likes > 1 ? 'Likes' : 'Like'}</span>
                          
                        </div>
                      </div>
                    </div>
                    
                    <button
                        type="button"                      
                        className="absolute right-1 hover:bg-gray-100 m-0 text-xs font-medium rounded-md transition-colors"
                        onClick={(e) => {
                          e.stopPropagation(); // Prevents triggering a parent card click/Link
                          setIsOpen((prev) => !prev);
                          setOpenMenuWithId(blog.id);
                        }}
                        aria-label="Blog options"
                        aria-expanded={isOpen}
                      >
                      <EllipsisVertical className=''/>
                    </button>
                    {isOpen && openMenuWithId === blog.id && (
                      <div ref={menuRef} className="absolute left-full top-5 md:right-auto md:left-full sm:right-auto sm:top-5 -translate-x-[10px] mt-1 w-36 bg-white border border-gray-200 rounded-lg shadow-lg py-1 z-20">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setIsOpen(false);
                            onClickMenuEdit(blog.id);
                          }}
                          className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-gray-700 hover:bg-gray-100 transition-colors"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setIsOpen(false);
                            onClickMenuUnarchive(blog);
                          }}
                          className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-gray-700 hover:bg-gray-100 transition-colors"
                        >
                          <ArchiveArrowUp className="w-3.5 h-3.5" />
                          Unarchive
                        </button>
                        
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setIsOpen(false);
                            onClickMenuDelete(blog);
                          }}
                          className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-50 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Delete
                        </button>
                      </div>
                    )}
                    <Link to={PATHS.DRAFT_DETAIL(blog.id)} onClick={(e) => e.stopPropagation()}>
                    </Link>
                  </div>
                ))
              ) : (
                <div className="text-center py-12 bg-white rounded-lg border border-gray-200 text-gray-400">
                  <p className="text-sm">You don\'t have any blog posts yet.</p>
                </div>
              )}
            </div>
    )
  }
  usePageTitle('Profile');
  // Loading User profile
  
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isOpen]);

  useEffect(() => {
      const fetchUserProfile = async () => {
        try {
          setLoading(true);
          
          const response = await callAPI('/user/getprofile',{
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
              },
              
              body: JSON.stringify({
                userId: idForRequestedProfile ?? user?.id
              })
          });
  
          if (! response.success) {
              
              navigate(PATHS.LOGIN, {replace: true});
              return;
          }
  
          if (!response.success) {
            throw new Error(`Failed to fetch posts: ${response.status}`);
          }
          const data = response.data;
          setPermissions(data.permissions);
          setProfile(data.user);
          setEditForm(data.user);
          setSavedBlogs(data.savedPosts);
          setAuthorBlogs(data.authorBlogs);
          setAuthorArchives(data.authorArchives);
          setAuthorDrafts(data.authorDrafts);
          setFollowedAuthors(data.followedAuthors);
        } catch (err) {
          setError(err instanceof Error ? err.message : 'An unknown error occurred');
        } finally {
          setLoading(false);
        }
      };
      fetchUserProfile();
    }, []);
  
    
  const hasChanges =  useMemo(() => {
    const isUsernameChanged = editForm.username.trim() !== profile.username.trim();
    const isEmailChanged = editForm.email.trim() !== profile.email.trim();
    const isAboutChanged = editForm.about.trim() !== profile.about.trim();
    const isAvatarChanged = editForm.profile_pic.trim() !== profile.profile_pic.trim();
    
    return isUsernameChanged || isAboutChanged || isEmailChanged || isAvatarChanged;
  }, [profile, editForm]);
  
  
  // Unified input management for personal details form
  const handleProfileInputChange = (e: React.ChangeEvent<HTMLTextAreaElement | HTMLInputElement>) => {
    const { name, value } = e.target;
    if(String(value) !== "") setEditForm((prev) => ({ ...prev, [name]: value }));
    
  };

  // Profile Picture Upload simulator
  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const localUrl = URL.createObjectURL(file);
      setProfile((prev:UserProfileState) => ({ ...prev, profile_pic: localUrl, profile_pic_file: file }));
      setEditForm((prev:UserProfileState) => ({ ...prev, profile_pic: localUrl, profile_pic_file: file }));
    }
  };

  // Handle personal information submit updates
  const handleSaveProfile = async (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSaving(true);
    const formData = new FormData();
    
    Object.entries(editForm).forEach(([key, value]) => {
      if( String(editForm?.[key as keyof typeof profile] ?? "").trim() !== String(profile?.[key as keyof typeof profile]).trim()){
        if (value instanceof File) {
          formData.append("profile_pic", value);
        } else {
            if(String(value ?? "").trim() !== ""){
              formData.append(key, String(value));
            }
        }
      }
      
  });

    try{
      const response = await callAPI('/user/updateuserprofile', {
          method: 'POST',
          body: formData,
        });
      
      if (! response.success) {
        throw new Error('Authentication failed');
      }
       
      const profile: UserProfileState = response.data.user;

      setTimeout(() => {
        setProfile({ ...profile });
        setIsEditingProfile(false);
        setIsSaving(false);
      }, 800);
      
    }catch (err) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('An unexpected error occurred.');
      }
    }finally {
      setLoading(false);
    }   
  };

  // Remove a bookmark from the saved feed list state array
  const handleUnsaveBlog = async (id: number) => {
    try{
      const response = await callAPI('/post/updatesavedpost', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json'},
        body: JSON.stringify({
            postId: id,
            isSaved: false
        })
      });
      
      
      if(response.success){
        setSavedBlogs((prev) => prev.filter((blog) => blog.id !== id));
      }else{
        throw new Error('Failed to update save post.');
      }
    }catch(err){
      console.log(err);
    }
    
  };

  // Sever connection following with a creator
  const handleUnfollowAuthor = (id: string) => {
    setFollowedAuthors((prev) => prev?.filter((author) => author.id !== id));
  };

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 py-10 px-4 sm:px-6 lg:px-8">
      {isConfirmModalOpen && <ConfirmationModal task={confirmModalTask} post={postForConfirmation} onClose={setIsConfirmModalOpen}/>}
      <div className="max-w-5xl mx-auto">
        
        {/* Profile Card Header Top Box Grid */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 md:p-8 mb-8">
          <div className="flex flex-col md:flex-row items-center md:items-start justify-between gap-6">
            
            {/* Left: Avatar Upload, Username, Email Display Block */}
            <div className="flex flex-col sm:flex-row items-center gap-5 text-center sm:text-left w-full">
              <div className="relative group self-start">
                <img 
                  src={profile?.profile_pic || undefined} 
                  crossOrigin="use-credentials"
                  alt="User Avatar Profile Banner" 
                  className="w-24 h-24 rounded-full object-cover border-2 border-gray-200 shadow-sm"
                />
                {isEditingProfile ? (
                  <label className="absolute inset-0 flex items-center justify-center bg-black/50 rounded-full text-white text-[11px] font-medium opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer">
                    Change Photo
                    <input type="file" name="profile_pic" accept="image/*" className="sr-only" onChange={handleAvatarChange} />
                  </label>
                ):(<></>)}
                
              </div>
              
              <div className="flex-1">
                {isEditingProfile ? (
                  <form onSubmit={handleSaveProfile} className="space-y-3 max-w-md mt-2">
                    <div>
                      <label htmlFor="username" className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Username</label>
                      <input
                        type="text"
                        id="username"
                        name="username"
                        value={editForm.username}
                        placeholder={profile?.username}
                        onChange={handleProfileInputChange}
                        className="w-full rounded-md border border-gray-300 px-3 py-1.5 text-gray-900 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 text-sm"
                      />
                    </div>
                    <div>
                      <label htmlFor="email" className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Email Address</label>
                      <input
                        type="email"
                        id="email"
                        name="email"
                        value={editForm.email}
                        placeholder={profile?.email}
                        onChange={handleProfileInputChange}
                        className="w-full rounded-md border border-gray-300 px-3 py-1.5 text-gray-900 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 text-sm"
                      />
                    </div>
                    <div>
                      <label htmlFor="about" className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">About</label>
                      <textarea
                        id="about"
                        name="about"
                        rows={3}
                        maxLength={30}
                        minLength={10}
                        value={editForm.about}
                        placeholder={profile?.about}
                        onChange={handleProfileInputChange}
                        className="w-full resize-none rounded-md border border-gray-300 px-3 py-1.5 text-gray-900 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 text-sm"
                      ></textarea>
                    </div>
                    <div className="flex gap-2 pt-1">
                      <button
                        type="submit"
                        disabled={isSaving || !hasChanges}
                        className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded text-xs font-medium disabled:opacity-50 transition-colors"
                      >
                        {isSaving ? 'Saving...' : 'Save Changes'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditForm({ ...profile });
                          setIsEditingProfile(false);
                        }}
                        className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded text-xs font-medium transition-colors"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                ) : (
                  <div>
                    <div>
                      <h1 className="font-bold text-gray-900">@{profile?.username}</h1>
                      <p className="text-gray-500 text-sm mt-0.5">{profile?.email}</p>
                    </div>
                    <p>{profile.about}</p>
                    
                  </div>
                )}
              </div>  
            </div>
            
            {/* Right: Quick Action Buttons (Edit Profile & Change Password Anchor) */}
            {!isEditingProfile && permissions.canEditProfile && (
              <div className="flex sm:flex-row md:flex-col gap-2 w-full md:w-auto shrink-0 pt-2">
                <button
                  type="button"
                  onClick={() => setIsEditingProfile(true)}
                  className="flex-1 md:flex-initial text-center px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors"
                >
                  Edit Profile
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/change_password')}
                  className="flex-1 md:flex-initial text-center px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-md shadow-sm hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors"
                >
                  Change Password
                </button>
              </div>
            )}

          </div>
          <div className="flex flex-row gap-4 mt-4 justify-center sm:justify-start text-xs">
            <div className='h-16 w-64 px-2 flex flex-col  items-start justify-center bg-gray-100 rounded-sm'>
              <span className='text-2xl font-bold'>{savedBlogs?.length}</span>
              <span className='text-lg font-normal text-gray-500'>Saved Articles</span>
            </div>
            <div className='h-16 w-64 px-2 flex flex-col  items-start justify-center bg-gray-100 rounded-sm'>
              <span className='text-2xl font-bold'>{followedAuthors?.length}</span>
              <span className='text-lg font-normal text-gray-500'>Following</span>
            </div>
            <div className='h-16 w-64 px-2 flex flex-col  items-start justify-center bg-gray-100 rounded-sm'>
              <span className='text-2xl font-bold'>{authorBlogs?.length}</span>
              <span className='text-lg font-normal text-gray-500'>Published Blogs</span>
            </div>
            
          </div>
        </div>

        {/* Tab Interface Navigation Strip Container */}
        <div className="border-b border-gray-200 mb-6 flex gap-6">
          { permissions.canViewSavedPosts && (<button
            onClick={() => setActiveTab('savedBlogs')}
            className={`pb-3 text-sm font-medium border-b-2 transition-all ${
              activeTab === 'savedBlogs' 
                ? 'border-blue-600 text-blue-600' 
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            Saved Blogs ({savedBlogs.length})
          </button>) }
          { permissions.canViewFollowedAuthors && (<button
            onClick={() => setActiveTab('followedAuthors')}
            className={`pb-3 text-sm font-medium border-b-2 transition-all ${
              activeTab === 'followedAuthors' 
                ? 'border-blue-600 text-blue-600' 
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            Followed Authors ({followedAuthors?.length})
          </button>)}
          { permissions.canViewPersonalBlogs && (<button
            onClick={() => setActiveTab('authorBlogs')}
            className={`pb-3 text-sm font-medium border-b-2 transition-all ${
              activeTab === 'authorBlogs' 
                ? 'border-blue-600 text-blue-600' 
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            {permissions.isSamePersonRequesting ? 'My Blogs' : 'Author Blogs'} ({authorBlogs?.length})
          </button>)}
          { permissions.canViewPersonalBlogs && (<button
            onClick={() => setActiveTab('authorDrafts')}
            className={`pb-3 text-sm font-medium border-b-2 transition-all ${
              activeTab === 'authorDrafts' 
                ? 'border-blue-600 text-blue-600' 
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            Author Drafts ({authorDrafts?.length})
          </button>)}
          { permissions.canViewPersonalBlogs && (<button
            onClick={() => setActiveTab('authorArchives')}
            className={`pb-3 text-sm font-medium border-b-2 transition-all ${
              activeTab === 'authorArchives' 
                ? 'border-blue-600 text-blue-600' 
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            Author Archives ({authorArchives?.length})
          </button>)}
        </div>

        {/* Tab Feed Content View Window Block */}
        <div>
          {ACTIVE_TAB_RESPONSE[activeTab]?.()}
        </div>

      </div>
    </div>
  );
};
