import { serveBoard } from "./board.js";
import { serveDemo } from "./demo.js";
import { serveDownloads } from "./get.js";
import { serveMotion } from "./motion.js";
import { setPageBar } from "./scrollbar.js";

for (const button of document.querySelectorAll<HTMLButtonElement>(".ask button"))
  button.addEventListener("click", () => {
    const open = button.getAttribute("aria-expanded") !== "true";
    button.setAttribute("aria-expanded", String(open));
    document
      .getElementById(button.getAttribute("aria-controls") ?? "")
      ?.classList.toggle("open", open);
  });
setPageBar(true);
serveBoard();
serveMotion();
serveDemo();
serveDownloads();
