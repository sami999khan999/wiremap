const NAME = "wm_email";

// The cookie that says this browser has left an email. Not a secret: it stops the casual
// skip, and the address itself is never put in it.
export class EmailMark {
  private constructor() {}

  public static readonly SET =
    `${NAME}=1; Max-Age=31536000; Path=/; Secure; HttpOnly; SameSite=Lax`;

  public static isOn(request: Request): boolean {
    const cookies = (request.headers.get("cookie") ?? "").split(/;\s*/);
    return cookies.includes(`${NAME}=1`);
  }
}
