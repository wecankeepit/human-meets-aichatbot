import * as functions from 'firebase-functions';
import * as admin from 'firebase-admin';
import axios from 'axios';
import * as dotenv from 'dotenv';

// Load environment variables
dotenv.config();

// Initialize Firebase Admin SDK
admin.initializeApp();

// Interface for the comment document data
interface CommentData {
  id: string;
  text: string;
  userId?: string;
  userName?: string;
  userEmail?: string;
  createdAt: admin.firestore.Timestamp;
  threadId: string;
}

// Firestore trigger function that activates when a new comment is created
export const onCommentCreated = functions.firestore
  .document('comments/{commentId}')
  .onCreate(async (snap, context) => {
    const commentData = snap.data() as CommentData;
    const commentId = context.params.commentId;

    // Log that the function was triggered
    functions.logger.info('Comment created trigger activated', {
      commentId,
      threadId: commentData.threadId,
      userId: commentData.userId || 'anonymous',
      textLength: commentData.text.length
    });

    try {
      // Get the IFTTT webhook URL from environment variables
      const iftttWebhookUrl = process.env.IFTTT_WEBHOOK_URL;

      if (!iftttWebhookUrl) {
        functions.logger.error('IFTTT webhook URL not configured in environment variables');
        return;
      }

      // Determine comment type (page-level or card-level)
      const isPageLevel = commentData.threadId === 'main-page';
      const isCardLevel = commentData.threadId.startsWith('card-');

      let commentType = 'unknown';
      let cardId = '';

      if (isPageLevel) {
        commentType = 'page-level';
      } else if (isCardLevel) {
        commentType = 'card-level';
        cardId = commentData.threadId.replace('card-', '');
      }

      // Prepare the payload for IFTTT webhook
      const payload = {
        commentId,
        threadId: commentData.threadId,
        commentType,
        cardId: cardId || null,
        text: commentData.text,
        userId: commentData.userId || null,
        userName: commentData.userName || null,
        userEmail: commentData.userEmail || null,
        createdAt: commentData.createdAt.toDate().toISOString(),
        timestamp: new Date().toISOString()
      };

      // Make HTTP POST request to IFTTT webhook
      const response = await axios.post(iftttWebhookUrl, payload, {
        headers: {
          'Content-Type': 'application/json'
        },
        timeout: 10000 // 10 second timeout
      });

      // Log successful webhook call
      functions.logger.info('IFTTT webhook called successfully', {
        commentId,
        threadId: commentData.threadId,
        commentType,
        status: response.status,
        responseTime: response.headers['x-response-time'] || 'unknown'
      });

    } catch (error) {
      // Log any errors that occur during webhook call
      functions.logger.error('Error calling IFTTT webhook', {
        commentId,
        threadId: commentData.threadId,
        error: error instanceof Error ? error.message : 'Unknown error',
        stack: error instanceof Error ? error.stack : undefined
      });

      // Re-throw the error to ensure proper error handling in Firebase
      throw error;
    }
  });
