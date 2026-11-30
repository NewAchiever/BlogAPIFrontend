import { useAuth } from '@/app/context/AuthContext';
import { Heart, Loader2, MessageCircleHeart, MessageCircle } from 'lucide-react';
import { useEffect, useState, type RefObject } from 'react';
import { NotificationItem } from './NotificationItem';
import { useNavigate } from 'react-router-dom';

interface Notification {
    category: string,
    created_at: string,
    id: number,
    sender_username: string,
    title: string
}

interface NotificationContainerProps {
      ref?: React.Ref<HTMLDivElement>;
}

export default function NotificationContainer({ref} : NotificationContainerProps){
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [notifications, setNotifications] = useState<Notification[]>([]);
    const { callAPI, setUser }  = useAuth();
    const navigate = useNavigate();
    useEffect( () => {
        const fetchNotification = async () => {
            try{
                const response = await callAPI('/notification/getallnotification');
                console.log(response.data);

                if(! response.isSessionActive){
                    setUser(null);
                    navigate('/login');
                }

                if (!response.success) {
                    
                    throw new Error('Authentication failed');
                }

                setNotifications(response.data);


                 
            }
           catch(err){
                if (err instanceof Error) {
                    setError(err.message);
                } else {
                    setError('An unexpected error occurred.');
                }
            }
            finally{
                setLoading(false);
            }     
        }
        
        fetchNotification();
    }, []);

    if(error){
        <div ref={ref} className="flex flex-col absolute right-0 top-full mt-5 p-2 bg-white text-gray-900 w-[350px] min-h-[80px] max-h-[500px] rounded text-left shadow-xl">
            <span className='px-2'>Notifications</span>
                
                <div className="min-h-0 flex-1 overflow-y-auto rounded-xl bg-white my-2 [scrollbar-width:thin] [scrollbar-color:#d1d5db_transparent] ">
                    <div className="flex items-center justify-center">
                   
                        <span className="ml-2 text-slate-600 font-medium">{error}</span>
                    </div>
                </div>
        </div>
    }
    return(
        <div ref={ref} className="flex flex-col absolute right-0 top-full mt-5 p-2 bg-white text-gray-900 w-[350px] min-h-[80px] max-h-[500px] rounded text-left shadow-xl">
            <span className='px-2'>Notifications</span>
                
                <div className="min-h-0 flex-1 overflow-y-auto rounded-xl bg-white my-2 [scrollbar-width:thin] [scrollbar-color:#d1d5db_transparent] ">
                    
                    {loading ? (
                        <div className="flex items-center justify-center">
                            <Loader2 className="w-8 h-8 text-indigo-600 animate-spin" />
                            <span className="ml-2 text-slate-600 font-medium">Loading notifications...</span>
                        </div>  
                    ) : (
                        <>
                        {
                            notifications.map((notification) => (
                                <NotificationItem notification={notification}/>      
                            ))
                        }
                        
                    </>
                    )}
            </div>

            
            
            
        </div>
    )
}