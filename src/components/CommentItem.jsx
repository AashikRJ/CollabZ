// // src/components/CommentItem.jsx
// import React, { useState } from "react";
// import CommentForm from "./CommentForm";
// import { toImg, onImgError } from "../lib/img";

// export default function CommentItem({
//   c,
//   currentUserId,
//   onReply,        // (content, parentId) => Promise<void>
//   depth = 0,
// }) {
//   const [replying, setReplying] = useState(false);

//   return (
//     <li className="mt-3">
//       <div className="flex items-start gap-3">
//         <img
//           src={toImg(c.authorAvatarUrl)|| "/avatar.png"}
//           onError={onImgError}
//           alt={c.authorName}
//           className="w-8 h-8 rounded-full object-cover"
//         />
//         <div className="flex-1">
//           <div className="flex items-center gap-2">
//             <span className="text-sm font-medium text-slate-800">{c.authorName}</span>
//             <span className="text-xs text-slate-500">
//               {new Date(c.createdAt).toLocaleString()}
//             </span>
//           </div>
//           <p className="text-sm text-slate-700 whitespace-pre-wrap mt-1">{c.content}</p>

//           <div className="mt-1">
//             <button
//               onClick={() => setReplying((v) => !v)}
//               className="text-xs text-blue-600 hover:underline"
//             >
//               {replying ? "Cancel" : "Reply"}
//             </button>
//           </div>

//           {replying && (
//             <div className="mt-2">
//               <CommentForm
//                 onSubmit={(content) => onReply(content, c.id)}
//                 placeholder={`Reply to ${c.authorName}…`}
//                 autoFocus
//               />
//             </div>
//           )}

//           {/* Replies */}
//           {c.replies && c.replies.length > 0 && (
//             <ul className="mt-2 border-l pl-4 border-slate-200">
//               {c.replies.map((child) => (
//                 <CommentItem
//                   key={child.id}
//                   c={child}
//                   currentUserId={currentUserId}
//                   onReply={onReply}
//                   depth={depth + 1}
//                 />
//               ))}
//             </ul>
//           )}
//         </div>
//       </div>
//     </li>
//   );
// }