import { DiagramWorker, type DiagramWorkerScope } from "@loadbearing/diagram";

// Imported directly, not through `~/import.js`: that surface is the whole page's code, and a
// worker that pulls it in loads all of it a second time.
DiagramWorker.serve(self as unknown as DiagramWorkerScope);
