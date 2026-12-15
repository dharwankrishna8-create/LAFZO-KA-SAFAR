import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  increment,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  ADMIN_EMAIL,
  ALL_CATEGORIES,
  APP_VERSION,
  OFFICIAL_LOGO_PATH,
  type AppAnnouncement,
  type AppConfig,
  type AppNotification,
  type Comment,
  type NoticeMeta,
  type Post,
  type PostCategory,
  type ReportItem,
  type SocialLinks,
  type UserPrivateInfo,
  type UserProfile,
  VALIDATION_LIMITS,
} from '../types/app';
import { sanitizeExternalUrl } from './media';

function cleanUsernameBase(raw: string): string {
  const normalized = raw
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_+|_+$/g, '');
  if (normalized.length >= 3) {
    return normalized.slice(0, 24);
  }
  return 'lekhak';
}

export async function claimAvailableUsername(uid: string, preferred: string): Promise<string> {
  const base = cleanUsernameBase(preferred);
  for (let attempt = 0; attempt < 12; attempt++) {
    const suffix = attempt === 0 ? '' : `_${Math.floor(100 + Math.random() * 900)}`;
    const candidate = `${base.slice(0, 27)}${suffix}`;
    const ref = doc(db, 'usernames', candidate);
    const existing = await getDoc(ref);
    if (!existing.exists()) {
      await setDoc(ref, { uid, createdAt: serverTimestamp() });
      return candidate;
    }
    if (existing.data().uid === uid) {
      return candidate;
    }
  }
  const fallback = `lekhak_${uid.slice(0, 8).toLowerCase()}`;
  await setDoc(doc(db, 'usernames', fallback), { uid, createdAt: serverTimestamp() });
  return fallback;
}

export async function checkIsAdminUser(uid: string, email: string | null, emailVerified: boolean): Promise<boolean> {
  if (!emailVerified) return false;
  if (email === ADMIN_EMAIL) return true;
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function ensureUserProfile(
  firebaseUser: User
): Promise<{ profile: UserProfile; privateInfo: UserPrivateInfo; isAdmin: boolean }> {
  const uid = firebaseUser.uid;
  const userRef = doc(db, 'users', uid);
  const privateRef = doc(db, 'users', uid, 'private', 'info');
  const isAdmin = await checkIsAdminUser(uid, firebaseUser.email, firebaseUser.emailVerified);

  try {
    const snap = await getDoc(userRef);
    let profile: UserProfile;

    if (!snap.exists()) {
      const preferredName =
        firebaseUser.displayName?.trim() ||
        firebaseUser.email?.split('@')[0] ||
        'Lekhak';
      const username = await claimAvailableUsername(uid, preferredName);
      const fullName = preferredName.slice(0, VALIDATION_LIMITS.FULLNAME_MAX);
      const avatarUrl = sanitizeExternalUrl(firebaseUser.photoURL || '').slice(0, VALIDATION_LIMITS.URL_MAX);

      await setDoc(userRef, {
        uid,
        fullName,
        username,
        bio: '',
        avatarUrl,
        coverUrl: '',
        socialLinks: {},
        isVerified: isAdmin,
        status: 'active',
        followersCount: 0,
        followingCount: 0,
        postsCount: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      if (isAdmin) {
        const adminRef = doc(db, 'admins', uid);
        const adminSnap = await getDoc(adminRef);
        if (!adminSnap.exists()) {
          await setDoc(adminRef, {
            uid,
            email: firebaseUser.email || ADMIN_EMAIL,
            grantedAt: serverTimestamp(),
          });
        }
      }

      const freshSnap = await getDoc(userRef);
      profile = freshSnap.data() as UserProfile;
    } else {
      profile = snap.data() as UserProfile;
      if (isAdmin) {
        const adminRef = doc(db, 'admins', uid);
        const adminSnap = await getDoc(adminRef);
        if (!adminSnap.exists()) {
          await setDoc(adminRef, {
            uid,
            email: firebaseUser.email || ADMIN_EMAIL,
            grantedAt: serverTimestamp(),
          });
        }
        if (!profile.isVerified) {
          await updateDoc(userRef, {
            isVerified: true,
            updatedAt: serverTimestamp(),
          });
          profile = { ...profile, isVerified: true };
        }
      }
    }

    const privSnap = await getDoc(privateRef);
    let privateInfo: UserPrivateInfo;
    if (!privSnap.exists()) {
      const initialPrivate: UserPrivateInfo = {
        email: (firebaseUser.email || 'user@lafzonkasafar.app').slice(0, 200),
        blockedUserIds: [],
        mutedUserIds: [],
        profileVisibility: 'public',
        allowCommentsFrom: 'everyone',
        showFollowersList: true,
      };
      await setDoc(privateRef, {
        ...initialPrivate,
        updatedAt: serverTimestamp(),
      });
      privateInfo = initialPrivate;
    } else {
      privateInfo = privSnap.data() as UserPrivateInfo;
    }

    return { profile, privateInfo, isAdmin };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
  }
}

export async function fetchUserProfile(uid: string): Promise<UserProfile | null> {
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    return snap.exists() ? (snap.data() as UserProfile) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `users/${uid}`);
  }
}

export async function fetchAllActiveUsers(maxUsers = 80): Promise<UserProfile[]> {
  try {
    const q = query(collection(db, 'users'), where('status', '==', 'active'), limit(maxUsers));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as UserProfile);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'users');
  }
}

export async function updateMyProfile(
  uid: string,
  currentUsername: string,
  updates: {
    fullName: string;
    username: string;
    bio: string;
    avatarUrl: string;
    coverUrl: string;
    socialLinks: SocialLinks;
  }
): Promise<UserProfile> {
  const cleanFullName = updates.fullName.trim().slice(0, VALIDATION_LIMITS.FULLNAME_MAX);
  if (!cleanFullName) throw new Error('Full name is required.');

  const cleanUsername = updates.username.trim().toLowerCase();
  if (!VALIDATION_LIMITS.USERNAME_REGEX.test(cleanUsername) || cleanUsername.length < 3 || cleanUsername.length > 32) {
    throw new Error('Username must be 3–32 characters using lowercase letters, numbers, or underscores.');
  }

  try {
    if (cleanUsername !== currentUsername) {
      const newClaimRef = doc(db, 'usernames', cleanUsername);
      const claimSnap = await getDoc(newClaimRef);
      if (claimSnap.exists() && claimSnap.data().uid !== uid) {
        throw new Error('This username is already taken.');
      }
      await setDoc(newClaimRef, { uid, createdAt: serverTimestamp() });
      await deleteDoc(doc(db, 'usernames', currentUsername)).catch(() => {});
    }

    const sanitizedLinks: SocialLinks = {};
    const keys: (keyof SocialLinks)[] = ['instagram', 'facebook', 'x', 'youtube', 'website', 'other'];
    for (const k of keys) {
      const val = updates.socialLinks[k];
      if (val && val.trim()) {
        const safe = sanitizeExternalUrl(val);
        if (safe) sanitizedLinks[k] = safe.slice(0, VALIDATION_LIMITS.SOCIAL_LINK_MAX);
      }
    }

    await updateDoc(doc(db, 'users', uid), {
      fullName: cleanFullName,
      username: cleanUsername,
      bio: updates.bio.slice(0, VALIDATION_LIMITS.BIO_MAX),
      avatarUrl: updates.avatarUrl.slice(0, VALIDATION_LIMITS.URL_MAX),
      coverUrl: updates.coverUrl.slice(0, VALIDATION_LIMITS.URL_MAX),
      socialLinks: sanitizedLinks,
      updatedAt: serverTimestamp(),
    });

    const refreshed = await getDoc(doc(db, 'users', uid));
    return refreshed.data() as UserProfile;
  } catch (error) {
    if (error instanceof Error && (error.message.includes('Username') || error.message.includes('username') || error.message.includes('Full name'))) {
      throw error;
    }
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }
}

export async function updateUserPrivacySettings(
  uid: string,
  privateInfo: UserPrivateInfo
): Promise<void> {
  try {
    await updateDoc(doc(db, 'users', uid, 'private', 'info'), {
      email: privateInfo.email,
      blockedUserIds: privateInfo.blockedUserIds.slice(0, 200),
      mutedUserIds: privateInfo.mutedUserIds.slice(0, 200),
      profileVisibility: privateInfo.profileVisibility,
      allowCommentsFrom: privateInfo.allowCommentsFrom,
      showFollowersList: privateInfo.showFollowersList,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}/private/info`);
  }
}

export async function createOrUpdatePost(
  author: UserProfile,
  payload: {
    postId?: string;
    category: PostCategory;
    title: string;
    content: string;
    language: 'hi' | 'en' | 'mixed';
    mediaIds: string[];
    isDraft: boolean;
    isNotice: boolean;
    noticeMeta?: NoticeMeta;
    wasDraftBefore?: boolean;
  }
): Promise<string> {
  const title = payload.title.trim().slice(0, VALIDATION_LIMITS.POST_TITLE_MAX);
  const content = payload.content.slice(0, VALIDATION_LIMITS.POST_CONTENT_MAX);
  const mediaIds = payload.mediaIds.slice(0, VALIDATION_LIMITS.MAX_POST_MEDIA);

  if (!title && !content.trim() && mediaIds.length === 0) {
    throw new Error('Please write something or attach an image before saving.');
  }

  try {
    if (payload.postId) {
      const postRef = doc(db, 'posts', payload.postId);
      const updateData: Record<string, unknown> = {
        title,
        content,
        category: payload.category,
        language: payload.language,
        mediaIds,
        isDraft: payload.isDraft,
        isNotice: payload.isNotice,
        updatedAt: serverTimestamp(),
      };
      if (payload.noticeMeta) {
        updateData.noticeMeta = payload.noticeMeta;
      }
      await updateDoc(postRef, updateData);

      if (payload.wasDraftBefore && !payload.isDraft) {
        await updateDoc(doc(db, 'users', author.uid), {
          postsCount: increment(1),
          updatedAt: serverTimestamp(),
        });
      } else if (!payload.wasDraftBefore && payload.isDraft) {
        await updateDoc(doc(db, 'users', author.uid), {
          postsCount: increment(-1),
          updatedAt: serverTimestamp(),
        });
      }
      return payload.postId;
    }

    const postId = `post_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const newPost: Record<string, unknown> = {
      authorId: author.uid,
      authorName: author.fullName,
      authorUsername: author.username,
      authorAvatar: author.avatarUrl || '',
      authorVerified: Boolean(author.isVerified),
      category: payload.category,
      title,
      content,
      language: payload.language,
      mediaIds,
      isDraft: payload.isDraft,
      isNotice: payload.isNotice,
      likesCount: 0,
      commentsCount: 0,
      sharesCount: 0,
      savesCount: 0,
      isModeratedHidden: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (payload.noticeMeta) {
      newPost.noticeMeta = payload.noticeMeta;
    }

    const batch = writeBatch(db);
    batch.set(doc(db, 'posts', postId), newPost);
    if (!payload.isDraft) {
      batch.update(doc(db, 'users', author.uid), {
        postsCount: increment(1),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
    return postId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'posts');
  }
}

export async function deletePostById(post: Post): Promise<void> {
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'posts', post.id));
    if (!post.isDraft) {
      batch.update(doc(db, 'users', post.authorId), {
        postsCount: increment(-1),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `posts/${post.id}`);
  }
}

export async function fetchPublishedPosts(maxPosts = 80): Promise<Post[]> {
  try {
    const q = query(
      collection(db, 'posts'),
      where('isDraft', '==', false),
      where('isModeratedHidden', '==', false),
      limit(maxPosts)
    );
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => ({ id: d.id, ...d.data() } as Post));
    return items.sort((a, b) => {
      const ta = a.createdAt?.toMillis?.() ?? 0;
      const tb = b.createdAt?.toMillis?.() ?? 0;
      return tb - ta;
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'posts');
  }
}

export async function fetchUserPosts(uid: string, includeDrafts = false): Promise<Post[]> {
  try {
    const q = includeDrafts
      ? query(collection(db, 'posts'), where('authorId', '==', uid), limit(60))
      : query(
          collection(db, 'posts'),
          where('authorId', '==', uid),
          where('isDraft', '==', false),
          where('isModeratedHidden', '==', false),
          limit(60)
        );
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => ({ id: d.id, ...d.data() } as Post));
    return items.sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `posts?authorId=${uid}`);
  }
}

export async function fetchSavedPostIds(uid: string): Promise<string[]> {
  try {
    const snap = await getDocs(query(collection(db, 'users', uid, 'saved'), limit(100)));
    return snap.docs.map((d) => d.id);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `users/${uid}/saved`);
  }
}

export async function fetchPostsByIds(ids: string[]): Promise<Post[]> {
  const results: Post[] = [];
  for (const id of ids.slice(0, 40)) {
    try {
      const snap = await getDoc(doc(db, 'posts', id));
      if (snap.exists()) {
        const data = snap.data() as Omit<Post, 'id'>;
        if (!data.isModeratedHidden && !data.isDraft) {
          results.push({ id: snap.id, ...data });
        }
      }
    } catch {
      // Skip deleted or unreadable post
    }
  }
  return results.sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
}

export async function toggleLikePost(
  post: Post,
  actor: UserProfile,
  currentlyLiked: boolean
): Promise<boolean> {
  const likeRef = doc(db, 'posts', post.id, 'likes', actor.uid);
  const postRef = doc(db, 'posts', post.id);
  try {
    const batch = writeBatch(db);
    if (currentlyLiked) {
      batch.delete(likeRef);
      batch.update(postRef, {
        likesCount: increment(-1),
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(likeRef, { userId: actor.uid, createdAt: serverTimestamp() });
      batch.update(postRef, {
        likesCount: increment(1),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();

    if (!currentlyLiked && post.authorId !== actor.uid) {
      await sendUserNotification(post.authorId, actor, {
        type: 'like',
        title: 'Liked your writing',
        message: `${actor.fullName} liked "${post.title || post.content.slice(0, 40)}"`,
        postId: post.id,
      });
    }
    return !currentlyLiked;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `posts/${post.id}`);
  }
}

export async function checkPostLiked(postId: string, uid: string): Promise<boolean> {
  try {
    const snap = await getDoc(doc(db, 'posts', postId, 'likes', uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function toggleSavePost(
  post: Post,
  uid: string,
  currentlySaved: boolean
): Promise<boolean> {
  const saveRef = doc(db, 'users', uid, 'saved', post.id);
  const postRef = doc(db, 'posts', post.id);
  try {
    const batch = writeBatch(db);
    if (currentlySaved) {
      batch.delete(saveRef);
      batch.update(postRef, {
        savesCount: increment(-1),
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(saveRef, { postId: post.id, savedAt: serverTimestamp() });
      batch.update(postRef, {
        savesCount: increment(1),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
    return !currentlySaved;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}/saved/${post.id}`);
  }
}

export async function incrementPostShare(postId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'posts', postId), {
      sharesCount: increment(1),
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Non-blocking telemetry update
  }
}

export async function fetchCommentsForPost(postId: string): Promise<Comment[]> {
  try {
    const q = query(collection(db, 'posts', postId, 'comments'), where('postId', '==', postId), limit(150));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...d.data() } as Comment))
      .sort((a, b) => (a.createdAt?.toMillis?.() ?? 0) - (b.createdAt?.toMillis?.() ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `posts/${postId}/comments`);
  }
}

export async function addCommentToPost(
  post: Post,
  author: UserProfile,
  content: string,
  parentCommentId = '',
  replyToAuthorId?: string
): Promise<Comment> {
  const clean = content.trim().slice(0, VALIDATION_LIMITS.COMMENT_MAX);
  if (!clean) throw new Error('Comment cannot be empty.');
  const commentId = `cmt_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

  try {
    const batch = writeBatch(db);
    const commentData = {
      postId: post.id,
      authorId: author.uid,
      authorName: author.fullName,
      authorUsername: author.username,
      authorAvatar: author.avatarUrl || '',
      authorVerified: Boolean(author.isVerified),
      content: clean,
      parentCommentId,
      likesCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    batch.set(doc(db, 'posts', post.id, 'comments', commentId), commentData);
    batch.update(doc(db, 'posts', post.id), {
      commentsCount: increment(1),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();

    if (parentCommentId && replyToAuthorId && replyToAuthorId !== author.uid) {
      await sendUserNotification(replyToAuthorId, author, {
        type: 'reply',
        title: 'Replied to your comment',
        message: `${author.fullName}: "${clean.slice(0, 80)}"`,
        postId: post.id,
      });
    } else if (post.authorId !== author.uid) {
      await sendUserNotification(post.authorId, author, {
        type: 'comment',
        title: 'Commented on your post',
        message: `${author.fullName}: "${clean.slice(0, 80)}"`,
        postId: post.id,
      });
    }

    const snap = await getDoc(doc(db, 'posts', post.id, 'comments', commentId));
    return { id: commentId, ...snap.data() } as Comment;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `posts/${post.id}/comments/${commentId}`);
  }
}

export async function deleteCommentFromPost(postId: string, commentId: string): Promise<void> {
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'posts', postId, 'comments', commentId));
    batch.update(doc(db, 'posts', postId), {
      commentsCount: increment(-1),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `posts/${postId}/comments/${commentId}`);
  }
}

export async function toggleLikeComment(
  postId: string,
  commentId: string,
  uid: string,
  currentlyLiked: boolean
): Promise<boolean> {
  const likeRef = doc(db, 'posts', postId, 'comments', commentId, 'likes', uid);
  const cmtRef = doc(db, 'posts', postId, 'comments', commentId);
  try {
    const batch = writeBatch(db);
    if (currentlyLiked) {
      batch.delete(likeRef);
      batch.update(cmtRef, { likesCount: increment(-1), updatedAt: serverTimestamp() });
    } else {
      batch.set(likeRef, { userId: uid, createdAt: serverTimestamp() });
      batch.update(cmtRef, { likesCount: increment(1), updatedAt: serverTimestamp() });
    }
    await batch.commit();
    return !currentlyLiked;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `posts/${postId}/comments/${commentId}`);
  }
}

export async function fetchFollowingIds(uid: string): Promise<string[]> {
  try {
    const snap = await getDocs(query(collection(db, 'users', uid, 'following'), limit(200)));
    return snap.docs.map((d) => d.id);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `users/${uid}/following`);
  }
}

export async function fetchFollowLists(uid: string): Promise<{
  followers: Array<{ id: string; name: string; username: string; avatar: string }>;
  following: Array<{ id: string; name: string; username: string; avatar: string }>;
}> {
  try {
    const [fSnap, fgSnap] = await Promise.all([
      getDocs(
        query(
          collection(db, 'users', uid, 'followers'),
          where('followerId', '>=', ''),
          where('followerId', '<=', '\uf8ff'),
          limit(100)
        )
      ),
      getDocs(
        query(
          collection(db, 'users', uid, 'following'),
          where('targetId', '>=', ''),
          where('targetId', '<=', '\uf8ff'),
          limit(100)
        )
      ),
    ]);
    return {
      followers: fSnap.docs.map((d) => ({
        id: d.data().followerId,
        name: d.data().followerName,
        username: d.data().followerUsername,
        avatar: d.data().followerAvatar,
      })),
      following: fgSnap.docs.map((d) => ({
        id: d.data().targetId,
        name: d.data().targetName,
        username: d.data().targetUsername,
        avatar: d.data().targetAvatar,
      })),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `users/${uid}/followers`);
  }
}

export async function toggleFollowUser(
  actor: UserProfile,
  target: UserProfile,
  currentlyFollowing: boolean
): Promise<boolean> {
  if (actor.uid === target.uid) return false;
  const followerRef = doc(db, 'users', target.uid, 'followers', actor.uid);
  const followingRef = doc(db, 'users', actor.uid, 'following', target.uid);
  const targetUserRef = doc(db, 'users', target.uid);
  const actorUserRef = doc(db, 'users', actor.uid);

  try {
    const batch = writeBatch(db);
    if (currentlyFollowing) {
      batch.delete(followerRef);
      batch.delete(followingRef);
      batch.update(targetUserRef, { followersCount: increment(-1), updatedAt: serverTimestamp() });
      batch.update(actorUserRef, { followingCount: increment(-1), updatedAt: serverTimestamp() });
    } else {
      batch.set(followerRef, {
        followerId: actor.uid,
        followerName: actor.fullName,
        followerUsername: actor.username,
        followerAvatar: actor.avatarUrl || '',
        createdAt: serverTimestamp(),
      });
      batch.set(followingRef, {
        targetId: target.uid,
        targetName: target.fullName,
        targetUsername: target.username,
        targetAvatar: target.avatarUrl || '',
        createdAt: serverTimestamp(),
      });
      batch.update(targetUserRef, { followersCount: increment(1), updatedAt: serverTimestamp() });
      batch.update(actorUserRef, { followingCount: increment(1), updatedAt: serverTimestamp() });
    }
    await batch.commit();

    if (!currentlyFollowing) {
      await sendUserNotification(target.uid, actor, {
        type: 'follow',
        title: 'New follower',
        message: `${actor.fullName} (@${actor.username}) started following you.`,
        postId: '',
      });
    }
    return !currentlyFollowing;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${target.uid}/followers/${actor.uid}`);
  }
}

export async function sendUserNotification(
  recipientId: string,
  actor: UserProfile,
  payload: {
    type: AppNotification['type'];
    title: string;
    message: string;
    postId: string;
  }
): Promise<void> {
  const notifId = `ntf_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  try {
    await setDoc(doc(db, 'users', recipientId, 'notifications', notifId), {
      recipientId,
      actorId: actor.uid,
      actorName: actor.fullName.slice(0, 80),
      actorUsername: actor.username.slice(0, 32),
      actorAvatar: (actor.avatarUrl || '').slice(0, 512),
      type: payload.type,
      title: payload.title.slice(0, 160),
      message: payload.message.slice(0, 600),
      postId: payload.postId.slice(0, 128),
      isRead: false,
      createdAt: serverTimestamp(),
    });
  } catch {
    // Notifications must not break primary social actions
  }
}

export async function fetchMyNotifications(uid: string): Promise<AppNotification[]> {
  try {
    const q = query(
      collection(db, 'users', uid, 'notifications'),
      orderBy('createdAt', 'desc'),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() } as AppNotification));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `users/${uid}/notifications`);
  }
}

export async function markNotificationRead(uid: string, notificationId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'users', uid, 'notifications', notificationId), {
      isRead: true,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}/notifications/${notificationId}`);
  }
}

export async function markAllNotificationsRead(uid: string, unreadIds: string[]): Promise<void> {
  if (unreadIds.length === 0) return;
  try {
    const batch = writeBatch(db);
    for (const id of unreadIds.slice(0, 50)) {
      batch.update(doc(db, 'users', uid, 'notifications', id), { isRead: true });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}/notifications`);
  }
}

export async function submitReport(
  reporterId: string,
  payload: {
    targetType: ReportItem['targetType'];
    targetId: string;
    postId?: string;
    reason: string;
    details: string;
  }
): Promise<void> {
  const reportId = `rpt_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  try {
    await setDoc(doc(db, 'reports', reportId), {
      reporterId,
      targetType: payload.targetType,
      targetId: payload.targetId.slice(0, 128),
      postId: (payload.postId || '').slice(0, 128),
      reason: payload.reason.trim().slice(0, VALIDATION_LIMITS.REPORT_REASON_MAX),
      details: payload.details.trim().slice(0, VALIDATION_LIMITS.REPORT_DETAILS_MAX),
      status: 'open',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `reports/${reportId}`);
  }
}

export const DEFAULT_APP_CONFIG: AppConfig = {
  appName: 'लफ़्ज़ों का सफ़र',
  tagline: 'हर लफ़्ज़ की अपनी एक कहानी।',
  logoUrl: OFFICIAL_LOGO_PATH,
  primaryColor: '#0A3EC2',
  categories: [...ALL_CATEGORIES],
  currentVersion: APP_VERSION,
  releaseNotes: 'Initial literary social platform release with Shayari cards, Notice Board studio, and PWA offline support.',
  updateRequired: false,
};

export async function fetchAppConfig(): Promise<AppConfig> {
  try {
    const snap = await getDoc(doc(db, 'app_config', 'main'));
    if (snap.exists()) {
      return snap.data() as AppConfig;
    }
  } catch {
    // Fall back to default branding config if not yet seeded by admin
  }
  return DEFAULT_APP_CONFIG;
}

export async function fetchActiveAnnouncements(): Promise<AppAnnouncement[]> {
  try {
    const q = query(collection(db, 'announcements'), where('active', '==', true), limit(20));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...d.data() } as AppAnnouncement))
      .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'announcements');
  }
}

// --- Admin-Only Operations (Protected server-side by firestore.rules isAdmin()) ---

export async function adminFetchAllUsers(): Promise<UserProfile[]> {
  try {
    const snap = await getDocs(query(collection(db, 'users'), limit(200)));
    return snap.docs.map((d) => d.data() as UserProfile);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'users');
  }
}

export async function adminFetchAllPosts(): Promise<Post[]> {
  try {
    const snap = await getDocs(query(collection(db, 'posts'), limit(200)));
    return snap.docs
      .map((d) => ({ id: d.id, ...d.data() } as Post))
      .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'posts');
  }
}

export async function adminFetchAllReports(): Promise<ReportItem[]> {
  try {
    const snap = await getDocs(query(collection(db, 'reports'), limit(150)));
    return snap.docs
      .map((d) => ({ id: d.id, ...d.data() } as ReportItem))
      .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'reports');
  }
}

export async function adminSetUserVerification(targetUid: string, isVerified: boolean): Promise<void> {
  try {
    await updateDoc(doc(db, 'users', targetUid), {
      isVerified,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${targetUid}`);
  }
}

export async function adminSetUserStatus(targetUid: string, status: 'active' | 'suspended'): Promise<void> {
  try {
    await updateDoc(doc(db, 'users', targetUid), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${targetUid}`);
  }
}

export async function adminSetPostVisibility(postId: string, hidden: boolean): Promise<void> {
  try {
    await updateDoc(doc(db, 'posts', postId), {
      isModeratedHidden: hidden,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `posts/${postId}`);
  }
}

export async function adminDeletePost(post: Post): Promise<void> {
  try {
    await deleteDoc(doc(db, 'posts', post.id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `posts/${post.id}`);
  }
}

export async function adminResolveReport(reportId: string, status: 'resolved' | 'dismissed'): Promise<void> {
  try {
    await updateDoc(doc(db, 'reports', reportId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `reports/${reportId}`);
  }
}

export async function adminSaveAppConfig(config: Omit<AppConfig, 'updatedAt'>): Promise<void> {
  try {
    await setDoc(doc(db, 'app_config', 'main'), {
      ...config,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'app_config/main');
  }
}

export async function adminPublishAnnouncement(
  adminProfile: UserProfile,
  payload: { title: string; body: string; kind: 'announcement' | 'update'; version: string }
): Promise<void> {
  const annId = `ann_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  try {
    await setDoc(doc(db, 'announcements', annId), {
      title: payload.title.trim().slice(0, 160),
      body: payload.body.trim().slice(0, 2000),
      kind: payload.kind,
      version: payload.version.trim().slice(0, 32),
      active: true,
      publishedBy: adminProfile.uid,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `announcements/${annId}`);
  }
}

export async function adminDeactivateAnnouncement(announcementId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'announcements', announcementId), { active: false });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `announcements/${announcementId}`);
  }
}

export async function adminBroadcastNotification(
  adminProfile: UserProfile,
  userIds: string[],
  payload: { type: 'announcement' | 'app_update' | 'admin_notice'; title: string; message: string }
): Promise<void> {
  for (const recipientId of userIds.slice(0, 100)) {
    await sendUserNotification(recipientId, adminProfile, {
      type: payload.type,
      title: payload.title,
      message: payload.message,
      postId: '',
    });
  }
}
