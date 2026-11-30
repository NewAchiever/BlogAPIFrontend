import { Heart, MessageCircle } from 'lucide-react';

interface NotificationProps {
  notification: Notification;
}

interface Notification {
    category: string,
    created_at: string,
    id: number,
    sender_username: string,
    title: string
}

export function NotificationItem( {notification} : NotificationProps) {
     
  if(notification.category === "post_like" || notification.category === "comment_like"){
        return (
            <div className="h-16 relative rounded m-[2px] flex flex-row bg-red-100/70 items-center gap-3 p-2">
                <div className="w-11 h-11 rounded-full bg-red-300/40 text-white flex items-center justify-center shrink-0">
                    <Heart/>
                </div>
                <div>
                    <span className='capitalize'>{notification.sender_username}</span> liked your
                    {notification.category === "post_like" ? ' post' : ' comment'} <span className='capitalize'>{notification.title}</span>
                </div>
                <div className='absolute text-[10px] top-0 right-[5px] text-gray-500 italic'>
                    {notification.created_at}
                </div>
            </div>
        )
    }
    else if(notification.category === "comment" || notification.category === "comment_reply"){
        return (
            <div className="h-16 rounded m-[2px] flex flex-row bg-yellow-100/50 items-center relative gap-3 p-2">
                <div className="w-12 h-12 rounded-full bg-yellow-300/40 text-white flex items-center justify-center shrink-0">
                    <MessageCircle/>
                </div>
                <div>
                    <span className='capitalize'>{notification.sender_username}</span> commented on your  
                    {notification.category === "comment" ? ' post' : ' comment'} <span className='capitalize font-semibold italic'>"{notification.title}"</span>
                </div>
                <div className='absolute text-[10px] top-0 right-[5px] text-gray-500 italic'>
                    {notification.created_at}
                </div>
            </div>
        )
    }
    else if(notification.category === "author_follow"){
        return (
        <div className="h-16 relative rounded m-[2px] flex flex-row bg-yellow-100/50 items-center gap-3 p-2">
            <div className="w-12 h-12 rounded-full bg-yellow-300/40 text-white flex items-center justify-center shrink-0">
                <MessageCircle/>
            </div>
            <div>
                <span className='capitalize'>{notification.sender_username}</span> follows you.
                    
            </div>
            <div className='absolute text-[10px] top-0 right-[5px] text-gray-500 italic'>
                {notification.created_at}
            </div>
        </div>
        )
    }
    else {
    return (
        <div className="h-16 rounded relative m-[2px] flex flex-row bg-yellow-100/50 items-center gap-3 p-2">
            <div className="w-12 h-12 rounded-full bg-yellow-300/40 text-white flex items-center justify-center shrink-0">
                <MessageCircle/>
            </div>
            <div>
                Info
            </div>
            <div className='absolute text-[10px] top-0 right-[5px] text-gray-500 italic'>
                {notification.created_at}
            </div>
        </div>
        )
    }

}
