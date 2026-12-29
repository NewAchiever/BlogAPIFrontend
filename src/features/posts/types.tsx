


export interface Post{
  id: number;
  cover_image: string;
  title: string;
  author: string;
  excerpt: string;
  comments: string;
  likes: number;
  isLiked?: boolean;
  last_updated_at: string;
  category: string;
  avatar: string;
}