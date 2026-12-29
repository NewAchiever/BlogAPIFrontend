import { useAuth } from '@/app/context/AuthContext';
import type { Post } from '@/features/posts'
import React, { useState } from 'react'

export type ModalTask = "delete" | "publish" | "unpublish" | "archive" | "unarchive" | "unsave";


interface ConfirmationModalProps{
    task: ModalTask;
    post: Post | null;
    onClose: (isOpen: boolean) => void;
}

interface TaskPreset {
  title: string;
  getMessage: (itemName?: string) => string;
  confirmText: string;
  buttonClass: string;
  confirmMessage: string;
}

const TASK_PRESETS: Record<ModalTask, TaskPreset> = {
  delete: {
    title: "Delete Post",
    getMessage: (name) =>
      `Are you sure you want to delete ${name ? `"${name}"` : "this post"}? This action cannot be undone.`,
    confirmText: "Delete",
    buttonClass: "bg-red-600 hover:bg-red-700",
    confirmMessage: "Post is successfully deleted!"
  },
  publish: {
    title: "Publish Post",
    getMessage: (name) =>
      `Are you sure you want to publish ${name ? `"${name}"` : "this post"}? It will be visible to everyone.`,
    confirmText: "Publish",
    buttonClass: "bg-emerald-600 hover:bg-emerald-700",
    confirmMessage: "Post is successfully published"
  },
  unpublish: {
    title: "Unpublish Post",
    getMessage: () =>
      'Move this post back to drafts? Readers will no longer see it.',
    confirmText: "Unpublish",
    buttonClass: "bg-amber-600 hover:bg-amber-700",
    confirmMessage: "Post is successfully saved to drafts"
  },
  unarchive: {
    title: "Unarchive Post",
    getMessage: () => "Are you sure you want to publish this post?",
    confirmText: "Unarchive",
    buttonClass: "bg-red-600 hover:bg-red-700",
    confirmMessage: "Post is successfully published"
  },
  archive: {
    title: "Archive Post",
    getMessage: () => "Are you sure you want to archive?",
    confirmText: "Archive",
    buttonClass: "bg-red-600 hover:bg-red-700",
    confirmMessage: "Post is successfully archived"
  },
  unsave: {
    title: "Unsave Post",
    getMessage: () => "Are you sure you have read this post?",
    confirmText: "Unsave",
    buttonClass: "bg-red-600 hover:bg-red-700",
    confirmMessage: "Post is removed from saved list"
  },
  
};



export default function ConfirmationModal({task, post, onClose} : ConfirmationModalProps) {
    const [isDeleteSuccess, setIsDeleteSuccess] = useState(false);
    const {callAPI} = useAuth();
    if(!task) return null;
    const preset = TASK_PRESETS[task];
    
    
    const handleDeletePost = async () => {
        const res = await callAPI('/post/deletepost',{
            method: "POST",
            headers: { 'Content-Type': 'application/json'},
            body: JSON.stringify({"postId" : post?.id})
        })
        if(res.success){
            setIsDeleteSuccess(true);
        }

    }

    const handleArchivePost = async () => {
        const res = await callAPI('/post/archivepost',{
            method: "POST",
            headers: { 'Content-Type': 'application/json'},
            body: JSON.stringify({"postId" : post?.id})
        })
        if(res.success){
            setIsDeleteSuccess(true);
        }

    }

    const handleUnarchivePost = async () => {
        const res = await callAPI('/post/unarchivepost',{
            method: "POST",
            headers: { 'Content-Type': 'application/json'},
            body: JSON.stringify({"postId" : post?.id})
        })
        if(res.success){
            setIsDeleteSuccess(true);
        }

    }

    const handleUnpublishPost = async () => {
        const res = await callAPI('/post/unpublishpost',{
            method: "POST",
            headers: { 'Content-Type': 'application/json'},
            body: JSON.stringify({"postId" : post?.id})
        })
        if(res.success){
            setIsDeleteSuccess(true);
        }
    }

    const handlePublishPost = async () => {
        const res = await callAPI('/post/publishpost',{
            method: "POST",
            headers: { 'Content-Type': 'application/json'},
            body: JSON.stringify({"postId" : post?.id})
        })
        if(res.success){
            setIsDeleteSuccess(true);
        }
    }

    const handleUnsavePost = async () => {
        const res = await callAPI('/post/updatesavedpost',{
            method: "POST",
            headers: { 'Content-Type': 'application/json'},
            body: JSON.stringify({
                "postId" : post?.id,
                "isSaved" : false
            })
        })
        if(res.success){
            setIsDeleteSuccess(true);
        }
    }


    const taskHandlers: Record<ModalTask, () => Promise<void> | void> = {
        delete: handleDeletePost,
        publish: handlePublishPost,
        unpublish: handleUnpublishPost,
        unsave: handleUnsavePost,
        archive: handleArchivePost,
        unarchive: handleUnarchivePost
    };
    console.log(taskHandlers[task]);
    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
            <div className="w-full max-w-lg rounded-xl bg-gray-100 px-6 py-3 shadow-2xl">
                { !isDeleteSuccess ? (
                    <div className='flex flex-col items-center w-full gap-2'>
                        <span className='text-xl font-semibold'>{preset.title}</span>
                        <hr/>
                        <span>{preset.getMessage()}</span>
                        <div className='flex flex-row  gap-3 w-full  overflow-hidden p-2  bg-white'>
                            <div className='h-32 w-40 aspect-video'>
                                <img
                                    src={post?.cover_image}
                                    className='h-full w-full object-cover'
                                />
                            </div>
                            <div className='flex flex-col'>
                                <span className='text-xl capitalize'>{post?.title}</span>
                                <span>{post?.excerpt}</span>
                            </div>
                        </div>
                        <div>
                            <div className='flex flex-row gap-3'>
                                <button
                                    className='rounded-lg px-4 py-2 text-sm text-gray-600 bg-gray-300 hover:bg-gray-200'
                                    onClick={() => onClose(false)}
                                >
                                    Cancel
                                </button>
                                <button
                                    className='rounded-lg bg-red-600 px-5 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50'
                                    onClick={taskHandlers[task]}
                                >
                                    {preset.confirmText}
                                    </button>
                            </div>
                        </div>
                    </div>
                ) : (
                    <div>
                        {preset.confirmMessage}
                    </div>
                )}
                
            </div>
        </div>
  )
}
