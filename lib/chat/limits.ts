/**
 * Longest user message, in characters. The composer stops typing there and
 * the chat route refuses longer ones (413): a refused message is never saved,
 * so the next one would point to a missing parent (D48).
 */
export const MAX_MESSAGE_LENGTH = 2000;
