import  DOMPurify  from "dompurify";
interface BlogContentProps {
    content: string;
}

const BlogContent = ({ content }: BlogContentProps) => {
    return (
        <div dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(content) }} className="prose prose-slate max-w-none text-slate-700 leading-relaxed space-y-4 mb-8"/>
          
        
    );
};

export default BlogContent;