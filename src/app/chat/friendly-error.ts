// Plain-language messages for members; technical details are shown to admins only.
export const friendlyError = (status?: number, code?: string): string => {
  if (status === 429 || code === "MISTRAL_RATE_LIMIT") {
    return "L'assistant reçoit trop de questions en ce moment. Attendez une minute, puis réessayez.";
  }
  if (status === 504 || code === "TIMEOUT") {
    return "La réponse met trop de temps à arriver. Réessayez, ou posez une question plus courte.";
  }
  if (code === "VALIDATION_ERROR") {
    return "Ce message n'a pas pu être envoyé. Essayez une question plus courte ou une nouvelle conversation.";
  }
  return "L'assistant n'a pas pu répondre. Réessayez dans un instant. Si le problème continue, prévenez un référent du LOV.";
};
