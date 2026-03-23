import { Timestamp } from 'firebase/firestore';

export interface Comment {
  id: string;
  text: string;
  userId?: string;
  userName?: string;
  userEmail?: string;
  createdAt: Timestamp;
  threadId: string;
}

export interface UseCommentsReturn {
  comments: Comment[];
  commentCount: number;
  loading: boolean;
  error: string | null;
  addComment: (text: string, threadId: string) => Promise<void>;
  deleteComment: (commentId: string) => Promise<void>;
}
