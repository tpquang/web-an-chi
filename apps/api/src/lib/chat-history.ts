import { MessageSender, type Prisma } from "../generated/prisma/client.js";
import { prisma } from "./prisma.js";

// Lịch sử chat giữ 1 năm: API chỉ trả tin trong khoảng này, việc nền xoá tin cũ hơn
export const CHAT_HISTORY_DAYS = 365;
// Khách gửi tối đa 10 tin liên tiếp, phải đợi shop trả lời mới gửi tiếp. Tin hệ thống không tính là shop trả lời
export const CHAT_UNANSWERED_MAX = 10;

export const historyCutoff = (now = Date.now()) => new Date(now - CHAT_HISTORY_DAYS * 24 * 60 * 60 * 1000);

// Số tin khách gửi kể từ lần cuối nhân viên trả lời
export async function unansweredCount(conversationId: string, db: Prisma.TransactionClient | typeof prisma = prisma) {
  const lastReply = await db.chatMessage.findFirst({
    where: { conversationId, sender: MessageSender.STAFF },
    orderBy: { createdAt: "desc" },
    select: { createdAt: true },
  });
  return db.chatMessage.count({
    where: { conversationId, sender: MessageSender.CUSTOMER, ...(lastReply ? { createdAt: { gt: lastReply.createdAt } } : {}) },
  });
}

// Xoá tin quá 1 năm, rồi xoá hội thoại không còn tin nào và đã im quá 1 năm
export async function pruneChatHistory() {
  const cutoff = historyCutoff();
  const messages = await prisma.chatMessage.deleteMany({ where: { createdAt: { lt: cutoff } } });
  const conversations = await prisma.conversation.deleteMany({ where: { lastMessageAt: { lt: cutoff }, messages: { none: {} } } });
  return { messages: messages.count, conversations: conversations.count };
}
