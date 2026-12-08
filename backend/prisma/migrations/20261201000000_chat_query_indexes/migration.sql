CREATE INDEX "ConversationMember_conversationId_idx"
ON "ConversationMember" ("conversationId");

CREATE INDEX "Message_conversationId_createdAt_id_idx"
ON "Message" ("conversationId", "createdAt", "id");
