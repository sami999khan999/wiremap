import { find } from "./find.js";

declare const __VERSION__: string;

interface Choice {
  // What the window says it is for.
  readonly title: string;
  readonly about: string;
  readonly send: string;
  // What to do with the file. None for a system there is no file for.
  readonly next?: string;
  readonly command?: string;
}

const IN_FOLDER = "When it’s done, run this in the folder it was saved to:";
const CHOICES: Readonly<Record<string, Choice>> = {
  deb: {
    title: "Download for Debian and Ubuntu",
    about: "Tell us your email, and the download starts.",
    send: "Download",
    next: IN_FOLDER,
    command: `sudo apt install ./Wiremap_${__VERSION__}_amd64.deb`,
  },
  tar: {
    title: "Download for any Linux",
    about: "Tell us your email, and the download starts.",
    send: "Download",
    next: IN_FOLDER,
    command: `tar xzf Wiremap-${__VERSION__}-linux-x64.tar.gz && ./Wiremap-${__VERSION__}-linux-x64/install.sh`,
  },
  windows: {
    title: "Download for Windows",
    about: "Tell us your email, and the download starts.",
    send: "Download",
    next: "When it’s done, open it. Windows may say it doesn’t know the app, because it isn’t signed yet: choose “More info”, then “Run anyway”.",
  },
  macos: {
    title: "Wiremap for macOS",
    about: "It isn’t ready yet. We’ll write to you once, when it is.",
    send: "Tell me",
  },
};
const WRONG: Readonly<Record<number, string>> = {
  422: "That doesn’t look like an email address.",
  429: "Too many tries. Wait a minute, then try again.",
};
// This browser has left an email. The Worker's own cookie decides; this only saves a question.
const KNOWN = "wiremap.email";

const known = (): boolean => {
  try {
    return localStorage.getItem(KNOWN) === "1";
  } catch {
    return false;
  }
};
const remember = (on: boolean): void => {
  try {
    if (on) localStorage.setItem(KNOWN, "1");
    else localStorage.removeItem(KNOWN);
  } catch {
    // A browser that keeps nothing is asked again.
  }
};

// The email window: what every download button opens.
export function serveDownloads(): void {
  const dialog = find<HTMLDialogElement>("#get");
  const form = find<HTMLFormElement>(".get-form", dialog);
  const done = find(".get-done", dialog);
  const error = find(".get-error", dialog);
  const email = find<HTMLInputElement>("[name=email]", form);
  const tick = find(".tick", form);
  const send = find<HTMLButtonElement>("[type=submit]", form);
  const again = find<HTMLAnchorElement>(".get-again", done);
  const command = find(".command", done);
  const copy = find<HTMLButtonElement>("[data-copy]", done);
  let what = "deb";

  const finish = (choice: Choice): void => {
    form.hidden = true;
    done.hidden = false;
    find("h2", done).textContent = choice.next ? "Your download has started" : "You’re on the list";
    find(".get-next", done).textContent = choice.next ?? "We’ll write to you when it’s ready.";
    command.hidden = !choice.command;
    find("code", command).textContent = choice.command ?? "";
    copy.textContent = "Copy";
    again.hidden = !choice.next;
    again.href = `/download/${what}`;
    if (choice.next) location.assign(again.href);
  };
  const open = (next: string): void => {
    const choice = CHOICES[next];
    if (!choice) return;
    what = next;
    find("h2", form).textContent = choice.title;
    find(".get-what", form).textContent = choice.about;
    send.textContent = choice.send;
    tick.hidden = !choice.next;
    error.textContent = "";
    form.hidden = false;
    done.hidden = true;
    if (!dialog.open) dialog.showModal();
    if (known() && choice.next) finish(choice);
    else email.focus();
  };

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const choice = CHOICES[what];
    if (!choice || send.disabled) return;
    const fields = new FormData(form);
    send.disabled = true;
    fetch("/api/email", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        email: fields.get("email"),
        company: fields.get("company"),
        updates: fields.has("updates"),
        what,
      }),
    })
      .then((response) => {
        if (response.ok) {
          remember(true);
          finish(choice);
          return;
        }
        error.textContent = WRONG[response.status] ?? "That didn’t work on our side. Try again.";
        email.focus();
      })
      .catch(() => {
        error.textContent = "You seem to be offline. Try again.";
      })
      .finally(() => {
        send.disabled = false;
      });
  });
  email.addEventListener("input", () => {
    error.textContent = "";
  });
  copy.addEventListener("click", () => {
    navigator.clipboard.writeText(find("code", command).textContent ?? "").then(
      () => {
        copy.textContent = "Copied";
      },
      () => {
        copy.textContent = "Select it";
      },
    );
  });
  // Only a press that began on the backdrop closes it: a text selection can end there.
  dialog.addEventListener("pointerdown", (event) => {
    if (event.target === dialog) dialog.close();
  });
  for (const button of dialog.querySelectorAll("[data-close]"))
    button.addEventListener("click", () => dialog.close());
  // The first button offers the file for the computer it is read on.
  const first = find<HTMLAnchorElement>(".hero [data-get]");
  const system = /Windows|Macintosh/.exec(navigator.userAgent)?.[0];
  if (system === "Windows") {
    first.textContent = "Download for Windows";
    first.dataset.get = "windows";
    first.href = "/download/windows";
  } else if (system === "Macintosh") {
    first.textContent = "Tell me when it’s on macOS";
    first.dataset.get = "macos";
    first.href = "#download";
  }
  for (const button of document.querySelectorAll<HTMLElement>("[data-get]"))
    button.addEventListener("click", (event) => {
      event.preventDefault();
      open(button.dataset.get ?? "");
    });

  // The Worker sent someone back here to be asked: this browser's memory of it was wrong.
  const asked = new URLSearchParams(location.search).get("get");
  if (asked) {
    remember(false);
    history.replaceState(null, "", "/#download");
    open(asked);
  }
}
