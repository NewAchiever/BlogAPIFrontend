import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/app/context/AuthContext";
import { PATHS } from "@/routes/routes.config";
import { Bell } from "lucide-react";
import { useState, useRef } from "react";
import { useClickOutside } from '@/utils/useClickOutside';
import NotificationContainer from "./NotificationContainer";

function Navbar() {
  const { unreadNotifications, isLoggedIn, isAuthLoading, setUser, callAPI } = useAuth();
  const navigate = useNavigate();
  const [showNotificationContainer, setShowNotificationContainer] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<SVGSVGElement>(null);
  const handleLogout = async () => {
    try {
      const response = await callAPI('/auth/logout',
        {
          method: "POST",
          credentials: "include",
        }
      );

      if (!response.isSessionActive) {
        setUser(null);
        navigate(PATHS.LOGIN, {replace: true});
      }
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

    const toggleNotificationContainer = () => {
      setShowNotificationContainer(!showNotificationContainer);
    }

    const closeNotificationContainer = () => {
      setShowNotificationContainer(false);
    }

    useClickOutside(containerRef,triggerRef, showNotificationContainer, toggleNotificationContainer, closeNotificationContainer);

    return (
      <>
      {
        isAuthLoading ? (
          <nav className="w-full h-[50px] bg-stone-700 text-gray-300"></nav>  
        ):
        (
        <nav className="w-full h-[50px] bg-stone-700 text-gray-300">
          <div className="flex flex-row items-center h-full justify-between mx-5">
            <div>
                <Link to="/">My Website</Link>
            </div>
            <div className="flex flex-row gap-4">
                {isLoggedIn ? (
                    <>
                        <div>
                            <Link to="/create_post">Create Post</Link>
                        </div>

                        <div>
                            <Link to="/drafts">Drafts</Link>
                        </div>
                        <div>
                            <Link to="/profile">Profile</Link>
                        </div>
                        <div className="relative inline-block">
                          <div className="flex justify-center items-center absolute top-0 min-h-[15px] min-w-[15px] right-0 translate-x-1/2 -translate-y-1/2 border-[0.1px] border-white bg-red-900 font-bold-100 rounded-full">
                            {unreadNotifications !== 0 ? (<div className="text-[12px] leading-none px-1">{unreadNotifications}</div>  ) : (<></>) } 
                          </div>
                          <Bell ref={triggerRef} onClick={toggleNotificationContainer}/>
                          {showNotificationContainer && <NotificationContainer ref={containerRef}/>}
                        </div>
                        <div>
                            <Link to="/posts">My Posts</Link>
                        </div>

                        <button onClick={() => navigate('/logout')}>
                            Logout
                        </button>
                    </>
                ) : (
                    <>
                        <div>
                            <Link to="/login">Login</Link>
                        </div>
                        <div>
                            <Link to="/signup">Sign Up</Link>
                        </div>
                        
                    </>
                )}
            </div>
          </div>
        </nav>
        )
    }
    </>
  )
    
     
}

export default Navbar;