import { useAuth } from '@/app/context/AuthContext';
import { useState, type SubmitEvent, type ChangeEvent } from 'react';

interface ProfileModalProps {
  isOpen: boolean;
  onClose: (x: boolean) => void;
  onComplete: (x: boolean) => void;
}
interface Interest {
  id: number;
  interest: string
}

const AVAILABLE_INTERESTS = [
  {
    'id': 1,
    'interest': 'Web Development' 
  },
  {
    'id': 2,
    'interest': 'Tech News' 
  },
  {
    'id': 3,
    'interest': 'Photography' 
  },
  {
    'id': 4,
    'interest': 'Design' 
  },
  {
    'id': 5,
    'interest': 'Travel' 
  },
  {
    'id': 6,
    'interest': 'Productivity' 
  },
  {
    'id': 7,
    'interest': 'React & Typescript' 
  }
];

export default function OnboardingModal({ isOpen, onClose, onComplete }: ProfileModalProps) {
  const {callAPI} = useAuth();
  const [selectedInterests, setSelectedInterests] = useState<Interest[]>([]);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [profileStage, setProfileStage] = useState<'avatar' | 'interest'>('avatar');
  if (!isOpen) return null;

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
  };

  const toggleInterest = (interest: Interest) => {
    setSelectedInterests((prev) =>
      prev.includes(interest) ? prev.filter((item) => item !== interest) : [...prev, interest]
    );
  };

  const handleSubmit = async (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const formData = new FormData();
      
      formData.append('interests', JSON.stringify(selectedInterests));
      if (avatarFile) {
        formData.append('profile_pic', avatarFile);
      }
      
      const res = await callAPI('/user/completeProfile', {
        method: 'POST',
        // Sends session cookie so PHP knows which user is logged in
        body: formData,
      });

      const data = await res.data;
      if (res.success) {
        onClose(false); // closes the modal box
        onComplete(true); // reloads the page with new data
      }
    } catch (err) {
      console.error('Onboarding failed:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-2xl">
        <h2 className="text-2xl font-bold text-gray-900">Complete Your Profile</h2>
        <p className="mt-1 text-sm text-gray-600">
          Tell us a bit about yourself to personalize your feed.
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {/* Profile Picture Upload */}
          {profileStage === 'avatar' && 
          <>
          <div className='w-full'>
            <label className="block text-sm font-medium text-gray-700">Profile Picture</label>
            <div className="mt-2 flex flex-col items-center justify-center gap-4">
              {avatarPreview ? (
                <img
                  src={avatarPreview}
                  alt="Preview"
                  className="h-32 w-32 rounded-full object-cover border"
                />
              ) : (
                <div className="flex h-32 w-32 items-center justify-center rounded-full bg-gray-200 text-xs text-gray-500">
                  No photo
                </div>
              )}
              <label
                  htmlFor="photo-upload"
                  className="px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-md cursor-pointer hover:bg-blue-700 transition"
                >
                  Choose Photo
                </label>
              <input id="photo-upload" className='hidden' name="Choose file" type="file" accept="image/*" onChange={handleFileChange} />
            </div>
          </div>
          {/* Actions */}
          <div className="flex justify-end gap-3 pt-4 border-t">
            
            <button
              type="button"
              onClick={() => onClose(false)}
              className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
            >
              Skip for now

            </button>
            <button
              //type="submit"
              //disabled={isSubmitting}
              onClick={() => setProfileStage('interest')}
              className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
            >
              Next

            </button>
          </div>
          </>
          }

          
          {/* Interests */}
          {profileStage === 'interest' && 
          <>
          <div>
            <label className="block text-sm font-medium text-gray-700">Pick Your Interests</label>
            <div className="mt-2 flex flex-wrap gap-2">
              {AVAILABLE_INTERESTS.map((interest) => {
                const active = selectedInterests.includes(interest);
                return (
                  <button
                    type="button"
                    key={interest.id}
                    onClick={() => toggleInterest(interest)}
                    className={`rounded-full px-3 py-1 text-sm border transition ${
                      active
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-gray-100 text-gray-700 border-gray-300'
                    }`}
                  >
                    {interest.interest}
                  </button>
                );
              })}
            </div>
          </div>
          {/* Actions */}
          <div className="flex justify-end gap-3 pt-4 border-t">
            <button
              type="button"
              onClick={()=>setProfileStage('avatar')}
              className="rounded-lg px-4 py-2 text-sm text-gray-600 hover:bg-gray-100"
            >
              Back
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {isSubmitting ? 'Saving...' : 'Save & Continue'}
            </button>
          </div>
          </>
          }
        </form>
      </div>
    </div>
  );
}
