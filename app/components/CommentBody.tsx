'use client';
export default function CommentBody({ content, vulnerable }: {content:string; vulnerable:boolean}) {
 return vulnerable ? <div className="comment-body" dangerouslySetInnerHTML={{__html:content}} /> : <div className="comment-body">{content}</div>;
}
