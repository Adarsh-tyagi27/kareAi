import { createBrowserRouter } from "react-router";
import { Shell } from "./components/Shell";
import { Dashboard } from "./pages/Dashboard";
import { Doctors } from "./pages/Doctors";
import { Intake } from "./pages/Intake";
import { Profile } from "./pages/Profile";
import { Chatbot } from "./pages/Chatbot";

export const router = createBrowserRouter([
  {
    path: "/",
    Component: Shell,
    children: [
      { index: true, Component: Dashboard },
      { path: "doctors", Component: Doctors },
      { path: "intake", Component: Intake },
      { path: "profile", Component: Profile },
      { path: "chat", Component: Chatbot },
    ],
  },
]);
