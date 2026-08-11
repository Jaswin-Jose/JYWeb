import { redirect } from "next/navigation";

/** The prayer form lives inline on the list page. */
export default function NewPrayerRedirect() {
  redirect("/admin/prayers");
}
