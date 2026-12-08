import { createMessage } from "./message.service.js";

export function createMessageSender(publishMessage) {
    return async (userId, input) => {
        const message = await createMessage(userId, input);
        try {
            await publishMessage(message);
        } catch (error) {
            console.error("El mensaje se guardó, pero falló la emisión", error);
        }
        return message;
    };
}
