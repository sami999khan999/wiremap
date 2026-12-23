import { createFileRoute } from "@tanstack/react-router";
import { Forbidden } from "~/route/-boundary.js";

// Where `RouteGuard.requirePermission` sends a signed-in user who lacks the capability.
// The copy is a shell key, so this page renders correctly on any route that reached it.
export const Route = createFileRoute("/(shell)/forbidden")({ component: Forbidden });
