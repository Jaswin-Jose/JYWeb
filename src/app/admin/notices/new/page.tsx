import { redirect } from "next/navigation";

/** The notice form lives inline on the list page. */
export default function NewNoticeRedirect() {
  redirect("/admin/notices");
}
