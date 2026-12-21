
const TOKEN_COOKIE = "auth_token";

export const saveAuthToken = (
  token: string,
  expiresIn: number
): void => {
    
  document.cookie = `${TOKEN_COOKIE}=${encodeURIComponent(token)}; ` +
    `Path=/; Max-Age=${expiresIn};` + ( window.location.protocol === "https:" ? "secure;" : "") +  ` SameSite=Lax`;
  
};

export const getAuthToken = (): string | null => {
  const cookies = document.cookie.split("; ");

  const cookie = cookies.find((item) =>
    item.startsWith(`${TOKEN_COOKIE}=`)
  );

  return cookie
    ? decodeURIComponent(
        cookie.substring(TOKEN_COOKIE.length + 1)
      )
    : null;
};

export const clearAuthToken = (): void => {
  document.cookie =
    `${TOKEN_COOKIE}=; Path=/; Max-Age=0; Secure; SameSite=Lax`;
};
