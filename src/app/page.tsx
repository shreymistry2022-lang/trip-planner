import { redirect } from "next/navigation";
import { IS_DEMO_MODE } from "@/lib/demo-mode";

export default function HomePage() {
  if (IS_DEMO_MODE) {
    redirect("/demo");
  }
  redirect("/dashboard");
}
