export type SignedInUser = {
  id: string;
  email: string;
  emailVerified: boolean;
};
export type AccountStatus = {
  user: SignedInUser | null;
  enabled: boolean;
  googleAvailable: boolean;
};
const errors: Record<string, string> = {
  INVALID_CREDENTIALS: "Email hoặc mật khẩu chưa đúng.",
  PASSWORD_TOO_SHORT: "Mật khẩu mới cần ít nhất 15 ký tự.",
  TRY_LATER: "Bạn đã thử nhiều lần. Vui lòng chờ 15 phút rồi thử lại.",
  AUTH_UNAVAILABLE:
    "Tính năng tài khoản chưa mở. Bạn vẫn có thể chơi như khách.",
  GOOGLE_UNAVAILABLE: "Hiện chưa thể đăng nhập bằng Google.",
  GOOGLE_SIGNIN_FAILED:
    "Chưa đăng nhập được bằng Google. Bạn có thể thử lại hoặc dùng email.",
};
export const googleFailure = errors.GOOGLE_SIGNIN_FAILED;
export async function authRequest<T>(
  path: "session" | "register" | "login" | "logout" | "google/start",
  payload?: { email: string; password: string },
) {
  let response: Response;
  try {
    response = await fetch("/api/v1/auth/" + path, {
      method: path === "session" ? "GET" : "POST",
      credentials: "same-origin",
      cache: "no-store",
      headers: {
        Accept: "application/json",
        ...(payload ? { "Content-Type": "application/json" } : {}),
      },
      ...(payload ? { body: JSON.stringify(payload) } : {}),
      signal: AbortSignal.timeout(12000),
    });
  } catch {
    throw Error(
      "Không kết nối được với máy chủ. Kiểm tra mạng rồi thử lại nhé.",
    );
  }
  if (response.status === 204 && response.ok) return undefined as T;
  const body = (await response.json().catch(() => null)) as {
    error?: { code?: string };
    data?: T;
  } | null;
  if (!response.ok || !body || !Object.hasOwn(body, "data"))
    throw Error(
      errors[body?.error?.code ?? ""] ??
        "Tài khoản tạm thời không khả dụng. Vui lòng thử lại sau.",
    );
  return body.data as T;
}
export function googleDestination(raw: string) {
  const url = new URL(raw);
  if (
    url.protocol !== "https:" ||
    url.host !== "accounts.google.com" ||
    url.username ||
    url.password ||
    url.pathname !== "/o/oauth2/v2/auth"
  )
    throw Error(googleFailure);
  return url.href;
}
