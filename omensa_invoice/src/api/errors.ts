import { isAxiosError } from "axios"

/** The server's own message (NestJS: `message` is a string or a list of them), or a plain fallback. */
export function errorMessage(error: unknown, fallback = "Something went wrong. Please try again.") {
  if (isAxiosError(error)) {
    if (!error.response) return "Can't reach the Omensa server. Check the connection and try again."
    const message = (error.response.data as { message?: unknown } | undefined)?.message
    if (Array.isArray(message) && message.length) return message.map(String).join(". ")
    if (typeof message === "string" && message) return message
    if (error.response.status === 403) return "Your account isn't allowed to do that."
  }
  return fallback
}

export function errorStatus(error: unknown) {
  return isAxiosError(error) ? error.response?.status : undefined
}
