import type { Timestamp, FirestoreDataConverter } from 'firebase/firestore';

export type Conversation = {
  id: string;
  participantIds: string[];
  updatedAt: Timestamp;
  createdAt: Timestamp;
};

export type Message = {
  id: string;
  conversationId: string;
  senderId: string;
  text: string;
  read: boolean;
  createdAt: Timestamp;
};

export const conversationConverter: FirestoreDataConverter<Conversation> = {
  toFirestore(conversation) {
    return { ...conversation };
  },
  fromFirestore(snapshot, options) {
    const { id } = snapshot;
    const data = snapshot.data(options);

    return { id, ...data } as Conversation;
  }
};

export const messageConverter: FirestoreDataConverter<Message> = {
  toFirestore(message) {
    return { ...message };
  },
  fromFirestore(snapshot, options) {
    const { id } = snapshot;
    const data = snapshot.data(options);

    return { id, ...data } as Message;
  }
};
